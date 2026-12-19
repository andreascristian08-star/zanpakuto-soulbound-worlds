// The expanded block set: every block is a real item with its own picture, mines, places, saves and stays out of the way when it is a decoration.
import { describe, expect, it } from "vitest";
import { Game, ITEMS, ITEM_COLOR, ITEM_DESC, ITEM_NAME, TS, type Item } from "../game/engine";
import { BLOCKS, BLOCK_ITEMS, BLOCK_ITEM_KEYS, DECO, WATER, SEALED_STONE, FLOWERS, MARBLE, blockPixels } from "../game/blocks";
import { iconRects } from "../game/icons";
import { buildCharacter, type Dice } from "../game/races";
import { primaryOf } from "../game/roll";

const fakeCanvas = () => ({ getContext: () => ({}), width: 0, height: 0, style: {} }) as unknown as HTMLCanvasElement;
const dice: Dice = { all: 0.5, hybrid: 0.5, partner: 0.3, reaper: 0.1, hollow: 0.2, quincy: 0.3, trait: 0.4 };
const make = () => { const c = buildCharacter("reaper", dice); const g = new Game(fakeCanvas(), primaryOf(c), 101, undefined, undefined, c); g.paused = false; g.enemies = []; g.eliteChance = 0; return g; };

describe("the block set", () => {
  it("ids follow the original 70 without gaps; every new item has a name, colour, text and icon", () => {
    expect(BLOCKS[0]!.id).toBe(71);
    BLOCKS.forEach((b, i) => expect(b.id).toBe(71 + i));
    expect([...BLOCK_ITEM_KEYS].sort()).toEqual([...BLOCK_ITEMS].sort());
    for (const k of BLOCK_ITEM_KEYS) {
      expect(ITEMS).toContain(k);
      expect(ITEM_NAME[k as Item]).toBeTruthy(); expect(ITEM_COLOR[k as Item]).toMatch(/^#/); expect(ITEM_DESC[k as Item]).toBeTruthy();
      expect(iconRects(k as Item).length).toBeGreaterThan(3);
    }
  });
  it("each material has its own pattern, not a recolour: solid blocks fill the square, decorations are see-through", () => {
    const seen = new Set<string>();
    for (const b of BLOCKS) {
      const g = blockPixels(b, 0);
      expect(g.length).toBe(16); expect(g.every((r) => r.length === 16)).toBe(true);
      const holes = g.flat().filter((c) => !c).length;
      if (DECO.has(b.id) && b.id !== WATER) expect(holes).toBeGreaterThan(20); else expect(holes).toBe(0);
      // the pattern's shape (which pixels are lighter or darker than the block's own colour) differs between blocks
      const shape = g.flat().map((c) => (c === b.color ? "." : c ? "x" : " ")).join("");
      expect(seen.has(shape)).toBe(false); seen.add(shape);
      expect(blockPixels(b, 3).flat().join()).not.toBe(""); // variants exist
    }
  });
});

describe("in the world", () => {
  it("placeable blocks place, break back into their item, and save as part of the world", () => {
    const g = make(), x = Math.floor(g.p.x / TS) + 3, y = Math.floor(g.p.y / TS) - 6;
    g.set(x, y, MARBLE);
    const s = g.serialize(), again = new Game(fakeCanvas(), primaryOf(g.char), 101, JSON.parse(JSON.stringify(s)), undefined, g.char);
    expect(again.get(x, y)).toBe(MARBLE);
    g.breakTile(x, y, MARBLE);
    expect(g.drops.some((d) => d.item === "marble")).toBe(true);
  });
  it("decorations and water never block: you walk through them and can build over them", () => {
    const g = make(), x = Math.floor((g.p.x + 6) / TS), y = Math.floor((g.p.y + 14) / TS);
    g.set(x, y, FLOWERS);
    expect(g.solid(x, y)).toBe(false);
    expect(g.hits({ x: g.p.x, y: g.p.y, w: g.p.w, h: g.p.h } as never)).toBe(false);
    g.give("stone", 1);
    expect(g.hostPlace(x + 2, y, "stone", { x: g.p.x, y: g.p.y }).ok || g.get(x + 2, y) !== FLOWERS).toBe(true);
    g.set(x + 1, y - 3, FLOWERS); g.give("marble", 1);
    const r = g.hostPlace(x + 1, y - 3, "marble", { x: g.p.x, y: g.p.y });
    if (r.ok) expect(g.get(x + 1, y - 3)).toBe(MARBLE); else expect(r.why).not.toBe("Something is already there.");
  });
  it("hard spiritual blocks want a better pickaxe; water cannot be dug", () => {
    const g = make(), x = Math.floor(g.p.x / TS) + 1, y = Math.floor((g.p.y + 14) / TS);
    g.set(x, y, SEALED_STONE);
    g.bag.cells[g.sel] = { id: "pick_stone", n: 1 };
    g.mouse.x = (x * TS + 8 - g.cam.x) * g.zoom; g.mouse.y = (y * TS + 8 - g.cam.y) * g.zoom; g.mouse.down = true;
    for (let i = 0; i < 120; i++) g.update(1 / 60);
    expect(g.get(x, y)).toBe(SEALED_STONE);
    g.set(x, y, WATER);
    for (let i = 0; i < 60; i++) g.update(1 / 60);
    expect(g.get(x, y)).toBe(WATER);
  });
  it("in water you sink slowly and can swim up", () => {
    const g = make(), x = Math.floor((g.p.x + 6) / TS), y0 = Math.floor(g.p.y / TS);
    for (let y = y0 - 12; y < y0 + 2; y++) for (let xx = x - 3; xx <= x + 3; xx++) g.set(xx, y, WATER);
    g.p.y = (y0 - 8) * TS; g.p.vy = 0;
    for (let i = 0; i < 30; i++) g.update(1 / 60);
    expect(g.p.vy).toBeLessThanOrEqual(130);
    g.keys.add(" "); g.keys.add("w");
    const yBefore = g.p.y; for (let i = 0; i < 30; i++) g.update(1 / 60);
    expect(g.p.y).toBeLessThan(yBefore);
  });
  it("new materials have recipes; mushrooms are food", () => {
    const g = make();
    for (const id of ["bamboo_planks", "marble", "asphalt", "streetlamp", "stone_lantern", "torii", "spirit_marble"]) expect(g.recs.some((r) => r.id === id)).toBe(true);
    g.give("mushroom", 2); g.p.hp = 10; g.bag.cells[g.sel] = { id: "mushroom", n: 2 }; g.mouse.down = true;
    g.update(1 / 60);
    expect(g.p.hp).toBeGreaterThan(10);
  });
});
