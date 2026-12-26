// app/color-season/page.tsx
"use client";

import { useState } from "react";
import ColorSeasonHeader from "@/components/colorPalleteCompoenets/ColorSeasonHeader";
import ColorsToAvoid from "@/components/colorPalleteCompoenets/ColorsToAvoid";
import PersonalUndertonePanel from "@/components/colorPalleteCompoenets/PersonalUndertonePanel";
import SeasonHarmonisationSet from "@/components/colorPalleteCompoenets/SeasonHarmonisationSet";
import { SEASON_DATA } from "@/components/colorPalleteCompoenets/seasonData";

export default function ColorSeasonPage() {
  const [season, setSeason] = useState("Warm Autumn");
  const data = SEASON_DATA[season];

  return (
    <main className="bg-[#9CAF8820] rounded-md min-h-screen px-4 py-7 pb-16 md:px-8">
      <ColorSeasonHeader season={season} setSeason={setSeason} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[280px_1fr_280px]">
        <PersonalUndertonePanel data={data} />
        <SeasonHarmonisationSet data={data} />
        <ColorsToAvoid data={data} />
      </div>
    </main>
  );
}