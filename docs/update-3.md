# Update 3 — Boss fragments, realm travel and multiplayer boss rewards

No database change is needed for this update.

## Boss fragments and the Garganta Key
- Menos Grande, Kyoru and Grand Fischer each drop their own fragment when they fall (Menos Mask Fragment, Kyoru Blade Fragment, Grand Fischer Fragment). Nothing else drops or makes them.
- The fourth Living World boss is still unfinished in the story data, so it has a fragment reserved (`frag_living4`) but is not required yet. When that boss is designed, give it `fragment: "frag_living4"` and it becomes part of the key recipe automatically.
- Build a **Rift Altar** at the Zanpakuto Shrine (Garganta Sigil, sekki, crystal, masks), place it, and fuse one fragment from each boss into the **Garganta Key**. The fragments are spent; the key stays forever.
- Hold the key on the hotbar and click: you travel between the Living World and Hueco Mundo, from anywhere. Old Garganta portals into Hueco Mundo also need the key now.

## Soul Society
- Three Senkaimon gates now stand around the Living World (each with a stone that explains it), and one in Soul Society. They are the only way in, once the Vasto Lorde has fallen. The key does not work for Soul Society, and a Senkaimon a player builds never opens.
- A Hell Butterfly, held and clicked, points to the nearest gate.
- Existing worlds keep every older place where it was; the gates are added in untouched ground.

## Multiplayer boss rewards
- When a boss falls, everyone within 200 blocks of it gets the fragment, the drops and the story progress. Players further away get nothing.
- Experience is split by the damage each player did over the whole fight (all phases). A player who did no damage gets no experience.
- The host decides all of this. A hit sent twice is counted once, and damage past the boss's remaining life is not counted.

## Boss health bar
- Name, portrait, title (or the phase, once it changes), a bar that drains smoothly with a trailing band, current / max life, and the damage of each hit in the middle of the bar. Hits close together add up into one number; at most three show at once. Critical hits are gold, bigger, and shake the bar. Every player sees every hit.
