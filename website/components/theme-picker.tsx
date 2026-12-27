"use client";

import Image from "next/image";
import { useState } from "react";

const THEMES = [
  { key: "koala", name: "Koala", panel: "#211B2B", accent: "#F5A9CB" },
  { key: "koala_ember", name: "Ember", panel: "#1B1512", accent: "#E8743B" },
  { key: "koala_oxide_red", name: "Oxide Red", panel: "#1D1312", accent: "#E26F59" },
  { key: "koala_weathered_teal", name: "Weathered Teal", panel: "#101A1A", accent: "#4FB3A5" },
  { key: "koala_charcoal", name: "Charcoal", panel: "#161616", accent: "#B9B1A8" },
  { key: "koala_pale_steel", name: "Pale Steel", panel: "#141920", accent: "#9DB8D2" },
];

export function ThemePicker() {
  const [chosen, setChosen] = useState(0);
  const theme = THEMES[chosen];
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 content-start gap-2 sm:grid-cols-3 lg:grid-cols-1">
        {THEMES.map((t, i) => (
          <label
            key={t.key}
            className="flex h-12 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] text-white/75 transition-colors hover:text-white has-checked:bg-plum-lit has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-sakura"
          >
            <input type="radio" name="theme" checked={i === chosen} onChange={() => setChosen(i)} className="sr-only" />
            <span aria-hidden className="size-6 shrink-0 rounded-full border-[6px]" style={{ borderColor: t.panel, background: t.accent, boxShadow: `0 0 0 1.5px ${t.accent}` }} />
            {t.name}
          </label>
        ))}
      </div>
      <figure>
        <Image
          key={theme.key}
          src={`/media/theme-${theme.key}.png`}
          alt={`The title screen in the ${theme.name} theme`}
          width={1280}
          height={720}
          sizes="(min-width: 1024px) 52rem, 100vw"
          className="h-auto w-full rounded-2xl"
        />
        <figcaption className="mt-3 text-sm text-muted">A mock-up made from the theme&apos;s real artwork, not a screenshot of the game.</figcaption>
      </figure>
    </div>
  );
}
