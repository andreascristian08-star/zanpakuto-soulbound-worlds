import { createFileRoute } from "@tanstack/react-router";
import { BleachGame } from "../game/BleachGame";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Soulbound Worlds — 2D Spirit Sandbox" },
      { name: "description", content: "Dig, build and fight Mukuro while forging new powers for your randomly granted reiken." },
      { property: "og:title", content: "Soulbound Worlds — 2D Spirit Sandbox" },
      { property: "og:description", content: "Dig, build and fight Mukuro while forging new powers for your reiken." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BleachGame,
});
