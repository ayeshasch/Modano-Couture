"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import GarmentPicture, { pictureLabel } from "@/components/ui/Garment";
import { ErrorNote } from "@/components/ui/States";
import { getApiErrorMessage } from "@/config/ApiConfig";
import type { DesignSketch } from "@/lib/aiApi";
import { saveSketch } from "@/lib/designApi";

/** A piece drawn from the conversation, which the member can keep. */
export default function ChatDesign({ design }: { design: DesignSketch }) {
  const [state, setState] = useState<"" | "saving" | "saved">("");
  const [error, setError] = useState("");

  async function save() {
    setState("saving");
    setError("");
    try {
      await saveSketch(design);
      setState("saved");
    } catch (err) {
      setState("");
      setError(getApiErrorMessage(err, "Could not save the design."));
    }
  }

  return (
    <div className="mt-5 max-w-[300px]">
      <GarmentPicture src={design.image_data_url} alt={design.title}>
        <span className={`absolute left-3 top-3 ${pictureLabel}`}>{design.is_sample ? "Drawing, not AI" : "Made with AI"}</span>
      </GarmentPicture>
      <p className="mt-3 text-[15.5px] text-ink">{design.title}</p>
      <Button
        look="outline"
        size="sm"
        className="mt-3"
        busy={state === "saving"}
        disabled={state !== ""}
        onClick={() => {
          void save();
        }}
      >
        {state === "saved" ? "Saved to your designs" : state === "saving" ? "Saving…" : "Save this design"}
      </Button>
      {error && <ErrorNote className="mt-3">{error}</ErrorNote>}
    </div>
  );
}
