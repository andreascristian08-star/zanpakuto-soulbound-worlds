"""Cut boss animation frames out of the owner's reference sheets.

For each animation row: split the row into its frame cells, flood-fill the dark panel background away from each
cell's edges (the sprites have dark outlines, so the fill stops at them), drop specks, trim, and record where the
feet are. Frames are packed into one atlas per boss: <boss>.png + <boss>.json.
"""
import json, sys
import numpy as np
from PIL import Image
from collections import deque

def flood_bg(cell, thr, bg=None):
    h, w, _ = cell.shape
    if bg is None:
        border = np.concatenate([cell[0], cell[-1], cell[:, 0], cell[:, -1]]).astype(np.float32)
        bg = np.median(border, axis=0)
    d = np.sqrt(((cell.astype(np.float32) - bg) ** 2).sum(axis=2))
    near = d < thr
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and near[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    alpha = (~seen).astype(np.uint8) * 255
    # soften: background-coloured pixels left at the very edge of the sprite fade a little (JPEG halos)
    return alpha, d

def drop_specks(alpha, keep_min):
    h, w = alpha.shape
    lab = np.zeros((h, w), np.int32); n = 0; sizes = {}
    for y in range(h):
        for x in range(w):
            if alpha[y, x] and not lab[y, x]:
                n += 1; q = deque([(y, x)]); lab[y, x] = n; c = 0
                while q:
                    cy, cx = q.popleft(); c += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and alpha[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n; q.append((ny, nx))
                sizes[n] = c
    out = alpha.copy()
    biggest = max(sizes.values()) if sizes else 0
    for i, c in sizes.items():
        if c >= biggest: continue
        if c < keep_min: out[lab == i] = 0; continue
        ys, xs = np.nonzero(lab == i)
        bh, bw = ys.max() - ys.min() + 1, xs.max() - xs.min() + 1
        if min(bh, bw) <= 4 and max(bh, bw) >= 12: out[lab == i] = 0  # a panel border line, not part of the sprite
        if (xs.min() == 0 or xs.max() == w - 1) and c < biggest * 0.25: out[lab == i] = 0  # a sliver of the next frame
    return out

def body_x(rgba):
    """Where the body is across the frame: the middle of the non-glowing pixels in the lower half."""
    a = rgba[:, :, 3] > 0
    rgb = rgba[:, :, :3].astype(int)
    glow = (rgb[:, :, 2] > 150) & (rgb[:, :, 0] > 120) & (rgb[:, :, 1] < 120)  # bright violet effects
    body = a & ~glow
    h = body.shape[0]
    low = body[h // 2:]
    cols = np.where(low.any(axis=0))[0]
    if len(cols) == 0: cols = np.where(a.any(axis=0))[0]
    xs = np.nonzero(low)[1] if low.any() else np.nonzero(a)[1]
    return float(np.median(xs))

def row_bg(im, x0, y0, x1, y1):
    """The panel's own colour: the most common colour along the top of the row (under the title)."""
    strip = im[y0:y0 + 3, x0:x1].reshape(-1, 3).astype(np.float32)
    return np.median(strip, axis=0)

def auto_cells(im, x0, y0, x1, y1, n, thr):
    """Split a row where the columns are empty between sprites; None if that does not give n frames."""
    alpha, _ = flood_bg(im[y0:y1, x0:x1], thr, row_bg(im, x0, y0, x1, y1))
    alpha = drop_specks(alpha, 12)
    col = (alpha > 0).sum(axis=0) > 0
    segs = []; start = None
    for i, v in enumerate(col):
        if v and start is None: start = i
        if not v and start is not None: segs.append([start, i]); start = None
    if start is not None: segs.append([start, len(col)])
    segs = [s for s in segs if s[1] - s[0] >= 4]
    while len(segs) > n:  # join the closest neighbours (a sword tip or spark split off)
        gaps = [segs[i + 1][0] - segs[i][1] for i in range(len(segs) - 1)]
        k = gaps.index(min(gaps)); segs[k] = [segs[k][0], segs[k + 1][1]]; del segs[k + 1]
    if len(segs) != n: return None
    out = []
    for i, (a, b) in enumerate(segs):
        lo = (segs[i - 1][1] + a) / 2 if i else 0
        hi = (b + segs[i + 1][0]) / 2 if i + 1 < len(segs) else x1 - x0
        out.append((x0 + lo, x0 + hi))
    return out

def label(mask):
    """Connected shapes (8-neighbour) of a mask: label array and sizes."""
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32); sizes = [0]; n = 0
    for y in range(h):
        for x in range(w):
            if mask[y, x] and not lab[y, x]:
                n += 1; q = deque([(y, x)]); lab[y, x] = n; c = 0
                while q:
                    cy, cx = q.popleft(); c += 1
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            ny, nx = cy + dy, cx + dx
                            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not lab[ny, nx]:
                                lab[ny, nx] = n; q.append((ny, nx))
                sizes.append(c)
    return lab, sizes

def cut_shapes(im, x0, y0, x1, y1, n, thr):
    """A tight row: each sprite is the shape it makes on its own. The n biggest shapes are the frames; smaller bits
    (sparks, orbs, strands of hair) join the frame whose middle they are over; border lines are dropped."""
    row = im[y0:y1, x0:x1]
    alpha, _ = flood_bg(row, thr, row_bg(im, x0, y0, x1, y1))
    lab, sizes = label(alpha > 0)
    shapes = []
    for i in range(1, len(sizes)):
        ys, xs = np.nonzero(lab == i)
        bh, bw = ys.max() - ys.min() + 1, xs.max() - xs.min() + 1
        if sizes[i] < 6 or (min(bh, bw) <= 4 and max(bh, bw) >= 12): continue
        shapes.append((sizes[i], i, xs.min(), xs.max(), (xs.min() + xs.max()) / 2))
    shapes.sort(reverse=True)
    main = sorted(shapes[:n], key=lambda t: t[4])
    groups = {m[1]: [m[1]] for m in main}
    for sz, i, a, b, mid in shapes[n:]:
        best = min(main, key=lambda m: 0 if m[2] <= mid <= m[3] else min(abs(mid - m[2]), abs(mid - m[3])))
        if best[2] - 6 <= mid <= best[3] + 6: groups[best[1]].append(i)
    frames = []
    for m in main:
        mask = np.isin(lab, groups[m[1]])
        ys, xs = np.nonzero(mask)
        t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        a = (mask[t:b, l:r] * 255).astype(np.uint8)
        rgba = np.dstack([row[t:b, l:r], a])
        frames.append({"img": rgba, "ax": body_x(rgba), "ay": float(b - t)})
    return frames

def cut_cell(im, cx0, cx1, y0, y1, bg, thr, margin=12, x_lo=0, x_hi=10**9):
    """One frame from its cell, widened by a margin so nothing is clipped flat: keep the shapes whose middle is in the
    cell itself; a shape that runs into the next frame (touching sprites) is cut at the cell's edge."""
    ex0, ex1 = max(x_lo, cx0 - margin), min(x_hi, cx1 + margin)
    win = im[y0:y1, ex0:ex1]
    alpha, _ = flood_bg(win, thr, bg)
    lab, sizes = label(alpha > 0)
    keep = np.zeros(alpha.shape, bool)
    core0, core1 = cx0 - ex0, cx1 - ex0
    for i in range(1, len(sizes)):
        if sizes[i] < 6: continue
        m = lab == i
        ys, xs = np.nonzero(m)
        bh, bw = ys.max() - ys.min() + 1, xs.max() - xs.min() + 1
        if min(bh, bw) <= 4 and max(bh, bw) >= 12: continue  # border line
        mid = (xs.min() + xs.max()) / 2
        if core0 <= mid < core1:
            if xs.min() <= 0 or xs.max() >= win.shape[1] - 1:  # runs on into the next frame: stop at the cell edge
                cut_m = m.copy(); cut_m[:, :max(0, core0 - 2)] = False; cut_m[:, core1 + 2:] = False; keep |= cut_m
            else: keep |= m
    # slivers: small kept pieces standing apart at the window's sides (the edge of the next frame)
    lab2, sizes2 = label(keep)
    big = max(sizes2[1:]) if len(sizes2) > 1 else 0
    for i in range(1, len(sizes2)):
        if sizes2[i] < big * 0.25:
            ys, xs = np.nonzero(lab2 == i)
            if xs.min() <= core0 + 3 or xs.max() >= core1 - 3:
                if (lab2 == i)[:, :].any() and (xs.max() - xs.min()) < 14: keep[lab2 == i] = False
    ys, xs = np.nonzero(keep)
    if len(xs) == 0: return None
    t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([win[t:b, l:r], (keep[t:b, l:r] * 255).astype(np.uint8)])
    return {"img": rgba, "ax": body_x(rgba), "ay": float(b - t)}

def cut(sheet, rows, thr, keep_min=12):
    im = np.array(Image.open(sheet).convert("RGB"))
    out = {}
    for name, (x0, y0, x1, y1, n, cells) in rows.items():
        if cells == "shapes": out[name] = cut_shapes(im, x0, y0, x1, y1, n, thr); continue
        if isinstance(cells, dict):  # measured cells, widened: {"cells": [...], "margin": m}
            bg = row_bg(im, x0, y0, x1, y1)
            out[name] = [f for f in (cut_cell(im, int(a), int(b), y0, y1, bg, thr, cells.get("margin", 12), x0, x1) for a, b in cells["cells"]) if f]
            continue
        frames = []
        bounds = cells or auto_cells(im, x0, y0, x1, y1, n, thr) or [(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n) for i in range(n)]
        for (cx0, cx1) in bounds:
            cx0, cx1 = int(round(cx0)), int(round(cx1))
            cell = im[y0:y1, cx0:cx1]
            alpha, _ = flood_bg(cell, thr, row_bg(im, x0, y0, x1, y1))
            alpha = drop_specks(alpha, keep_min)
            ys, xs = np.nonzero(alpha)
            if len(xs) == 0: continue
            t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            rgba = np.dstack([cell, alpha])[t:b, l:r]
            frames.append({"img": rgba, "ax": body_x(rgba), "ay": float(b - t)})
        out[name] = frames
    return out

def pack(boss, anims, path):
    pad = 2
    items = [(a, i, f) for a, fs in anims.items() for i, f in enumerate(fs)]
    W = 2048; x = y = rowh = 0; place = []
    for a, i, f in items:
        h, w = f["img"].shape[:2]
        if x + w + pad > W: x = 0; y += rowh + pad; rowh = 0
        place.append((a, i, x, y)); x += w + pad; rowh = max(rowh, h)
    H = y + rowh
    atlas = np.zeros((H, W, 4), np.uint8)
    meta = {}
    for (a, i, px, py), (_, _, f) in zip(place, items):
        h, w = f["img"].shape[:2]
        atlas[py:py + h, px:px + w] = f["img"]
        meta.setdefault(a, []).append({"x": px, "y": py, "w": w, "h": h, "ax": round(f["ax"], 1), "ay": round(f["ay"], 1)})
    Image.fromarray(atlas).save(f"{path}/{boss}.png", optimize=False)
    json.dump(meta, open(f"{path}/{boss}.json", "w"))
    return meta
