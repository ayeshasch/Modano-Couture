"use client";

import { useState } from "react";
import { Loader2, PencilLine } from "lucide-react";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { sketchDesign, type DesignSketch } from "@/lib/aiApi";
import { createDesign, type DesignRecord } from "@/lib/designApi";

/** Turns a sentence into a simple sketch and saves its details as a design. */
export default function DesignSketcher({ onSaved }: { onSaved: (design: DesignRecord) => void }) {
  const [prompt, setPrompt] = useState("");
  const [sketch, setSketch] = useState<DesignSketch | null>(null);
  const [busy, setBusy] = useState<"" | "sketch" | "save">("");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function draw(event: React.FormEvent) {
    event.preventDefault();
    if (prompt.trim().length < 3) {
      setError("Describe your idea first.");
      return;
    }
    setBusy("sketch");
    setError("");
    setSaved(false);
    try {
      setSketch(await sketchDesign(prompt.trim()));
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not draw that idea."));
    } finally {
      setBusy("");
    }
  }

  async function save() {
    if (!sketch) return;
    setBusy("save");
    setError("");
    try {
      onSaved(
        await createDesign({
          title: sketch.title,
          category: sketch.category,
          colours: sketch.colours.map((colour) => colour.hex),
          fabric: sketch.fabric,
          fit: sketch.fit,
          notes: sketch.notes,
          garment_image_id: null,
        }),
      );
      setSaved(true);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not save the design."));
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="rounded-2xl border border-[#E2DED4] bg-white p-5">
      <h2 className="font-serif text-[19px] font-medium">Sketch an idea</h2>
      <p className="mb-3 mt-0.5 text-[12px] text-[#5F605B]">Name a garment, colour, fabric and fit. The sketch is drawn from templates, not AI.</p>
      <form
        onSubmit={(event) => {
          void draw(event);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          aria-label="Describe your design"
          placeholder="Relaxed olive linen kurta"
          maxLength={400}
          className="flex-1 rounded-xl border border-[#E2DED4] px-3.5 py-2.5 text-[13px] outline-none focus:border-[#5C6B52]"
        />
        <button
          type="submit"
          disabled={busy !== ""}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#181917] px-5 py-2.5 text-[12.5px] font-semibold text-white hover:bg-[#2F312C] disabled:opacity-60"
        >
          {busy === "sketch" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PencilLine className="h-3.5 w-3.5" />}
          Sketch it
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-[12px] text-red-600">
          {error}
        </p>
      )}
      {sketch && (
        <div className="mt-4 flex flex-col gap-4 sm:flex-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sketch.image_data_url} alt={`Sketch of ${sketch.title}`} className="h-64 w-full rounded-xl bg-[#F1EEE6] object-contain sm:w-52" />
          <div className="flex-1 text-[12.5px] text-[#4a4a42]">
            <p className="text-[15px] font-semibold text-[#181917]">{sketch.title}</p>
            <p className="mt-1">{[sketch.category, sketch.fabric, sketch.fit].filter(Boolean).join(" · ")}</p>
            <p className="mt-2 flex flex-wrap gap-2">
              {sketch.colours.map((colour) => (
                <span key={colour.hex} className="inline-flex items-center gap-1.5">
                  <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: colour.hex }} />
                  {colour.name}
                </span>
              ))}
            </p>
            <button
              type="button"
              onClick={() => {
                void save();
              }}
              disabled={busy !== "" || saved}
              className="mt-4 rounded-xl border border-[#8E9E7F] px-4 py-2 text-[12.5px] font-semibold text-[#181917] hover:bg-[#ECEDE4] disabled:opacity-60"
            >
              {saved ? "Saved to your designs" : busy === "save" ? "Saving…" : "Save this design"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
