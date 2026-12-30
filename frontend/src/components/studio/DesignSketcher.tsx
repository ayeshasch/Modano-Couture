"use client";

import { useState } from "react";
import { PencilLine } from "lucide-react";
import Button from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { ErrorNote } from "@/components/ui/States";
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
    <section aria-label="Sketch an idea" className="grid gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <h2 className="font-serif text-[32px] italic leading-tight tracking-[-0.01em] text-ink">Sketch an idea</h2>
        <p className="mb-6 mt-2 max-w-[52ch] text-[15px] leading-relaxed text-ink-2">
          Name a garment, colour, fabric and fit. The sketch is drawn from templates, not AI.
        </p>
        <form
          onSubmit={(event) => {
            void draw(event);
          }}
        >
          <Textarea
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            aria-label="Describe your design"
            placeholder="Relaxed olive linen kurta"
            maxLength={400}
            rows={3}
          />
          {error && <ErrorNote className="mt-3">{error}</ErrorNote>}
          <Button
            type="submit"
            look="key"
            className="mt-4"
            disabled={busy !== ""}
            busy={busy === "sketch"}
            icon={<PencilLine className="h-4 w-4" strokeWidth={1.6} aria-hidden />}
          >
            Sketch it
          </Button>
        </form>
      </div>

      {sketch ? (
        <div key={sketch.image_data_url} className="reveal grid gap-6 sm:grid-cols-[220px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sketch.image_data_url} alt={`Sketch of ${sketch.title}`} className="aspect-[3/4] w-full rounded-2xl bg-paper object-contain dark:brightness-[0.93]" />
          <div className="text-[15px] text-ink-2">
            <p className="font-serif text-[26px] italic leading-tight text-ink">{sketch.title}</p>
            <p className="mt-2">{[sketch.category, sketch.fabric, sketch.fit].filter(Boolean).join(" · ")}</p>
            <ul className="mt-4 space-y-2">
              {sketch.colours.map((colour) => (
                <li key={colour.hex} className="flex items-center gap-2.5 text-ink">
                  <span className="h-6 w-6 rounded-md ring-1 ring-inset ring-black/10" style={{ background: colour.hex }} />
                  {colour.name}
                </li>
              ))}
            </ul>
            <Button
              look="outline"
              className="mt-6"
              onClick={() => {
                void save();
              }}
              busy={busy === "save"}
              disabled={busy !== "" || saved}
            >
              {saved ? "Saved to your designs" : busy === "save" ? "Saving…" : "Save this design"}
            </Button>
          </div>
        </div>
      ) : (
        <p className="flex min-h-[220px] items-center justify-center rounded-2xl bg-sunken px-8 text-center font-serif text-[22px] italic text-ink-2">
          {busy === "sketch" ? "Drawing…" : "Your sketch will appear here."}
        </p>
      )}
    </section>
  );
}
