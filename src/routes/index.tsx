import { createFileRoute } from "@tanstack/react-router";
import { BleachGame } from "../game/BleachGame";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Soul Reaper — 2D Zanpakuto Sandbox" },
      { name: "description", content: "Dig, build and fight Hollows while forging new powers for your randomly granted zanpakuto." },
      { property: "og:title", content: "Soul Reaper — 2D Zanpakuto Sandbox" },
      { property: "og:description", content: "Dig, build and fight Hollows while forging new powers for your zanpakuto." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BleachGame,
});
