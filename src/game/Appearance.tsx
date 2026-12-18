import { useEffect, useRef } from "react";
import { HAIR_COLORS, HAIR_STYLES, IDLE, SKINS, spritePix, type Look } from "./look";
import { RACE_NAME, type Race } from "./races";
import { WARDROBE, randomAppearance } from "./wardrobe";

function Preview({ look, race, small = false }: { look: Look; race: Race; small?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const sp = spritePix(look, { races: [race] }, IDLE);
    canvas.width = sp.w;
    canvas.height = sp.h;
    canvas.getContext("2d")?.putImageData(new ImageData(sp.data, sp.w, sp.h), 0, 0);
  }, [look, race]);
  return (
    <canvas
      ref={ref}
      width={40}
      height={46}
      aria-hidden={small}
      role="img"
      aria-label={small ? undefined : "Your character"}
      data-testid={small ? undefined : "character-preview"}
      className={small ? "mx-auto w-16 max-w-full" : "w-40 max-w-full"}
      style={{ imageRendering: "pixelated" }}
    />
  );
}

const choice =
  "rounded-sm border px-2 py-1 text-sm text-muted-foreground hover:border-white/50 aria-pressed:border-primary aria-pressed:bg-primary/20 aria-pressed:text-foreground";

export function Appearance({
  look,
  race,
  onChange,
}: {
  look: Look;
  race: Race;
  onChange: (l: Look) => void;
}) {
  const w = WARDROBE[race],
    gear = look.gear ?? [];
  const palettes = [
    ["hair", "Hair", HAIR_COLORS],
    ["skin", "Skin", SKINS],
    ["robe", race === "quincy" ? "Uniform" : "Robe", w.robes],
    ["sash", "Sash", w.sashes],
  ] as const;
  return (
    <section
      aria-label={RACE_NAME[race] + " appearance"}
      className="mt-4 border-t border-border pt-3 text-left"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-lg">{RACE_NAME[race]} appearance</h2>
        <button type="button" onClick={() => onChange(randomAppearance(race))} className={choice}>
          Randomise
        </button>
      </div>
      <div
        className={
          w.designs.length > 3 ? "grid grid-cols-3 gap-2 sm:grid-cols-6" : "grid grid-cols-3 gap-2"
        }
      >
        {w.designs.map(({ name, look: preset }) => (
          <button
            key={name}
            type="button"
            onClick={() => onChange({ ...preset, skin: look.skin })}
            aria-pressed={
              look.style === preset.style &&
              look.hair === preset.hair &&
              look.robe === preset.robe &&
              look.sash === preset.sash &&
              gear.length === preset.gear?.length &&
              gear.every((g) => preset.gear?.includes(g))
            }
            className="rounded-sm border border-white/15 bg-[#272339] pb-1 text-sm hover:border-white/50 aria-pressed:border-primary aria-pressed:bg-[#432534]"
          >
            <Preview look={preset} race={race} small />
            {name}
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="flex items-center justify-center rounded-sm border border-white/10 bg-[radial-gradient(ellipse_at_center,#484061,#201d30)]">
          <Preview look={look} race={race} />
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Accessories">
            {Object.entries(w.layers).map(([piece, label]) => (
              <button
                key={piece}
                type="button"
                className={choice}
                aria-pressed={gear.includes(piece)}
                onClick={() =>
                  onChange({
                    ...look,
                    gear: gear.includes(piece)
                      ? gear.filter((g) => g !== piece)
                      : race === "hollow"
                        ? [piece]
                        : [...gear, piece],
                  })
                }
              >
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="w-14">Style</span>
            <select
              className="min-w-0 flex-1 rounded-sm border border-border bg-card px-2 py-1"
              value={look.style}
              onChange={(e) => onChange({ ...look, style: Number(e.currentTarget.value) })}
            >
              {HAIR_STYLES.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {palettes.map(([key, label, colors]) => (
            <div key={key} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-2">
              <span className="text-sm">{label}</span>
              <div className="flex max-w-[16rem] flex-wrap gap-1">
                {colors.map((color, i) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={label + " colour " + (i + 1)}
                    aria-pressed={look[key] === color}
                    className="size-6 rounded-sm border border-white/20 aria-pressed:ring-2 aria-pressed:ring-white aria-pressed:ring-offset-1 aria-pressed:ring-offset-black"
                    style={{ backgroundColor: color }}
                    onClick={() => onChange({ ...look, [key]: color })}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
