"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { Checkbox, Field, Input } from "@/components/ui/Field";
import { ErrorNote } from "@/components/ui/States";
import { useFilePicker } from "@/components/ui/Upload";
import { getApiErrorMessage } from "@/config/ApiConfig";
import { getAiStatus } from "@/lib/aiApi";
import { readyPicture, separateGarment, uploadGarmentImage, validateGarmentImageFile, type GarmentImage } from "@/lib/garmentApi";

/**
 * Adds a clothes picture to the wardrobe from any photo, also one of a model wearing it.
 * `onSaved` gets a note when the piece was saved but its clothes could not be separated.
 */
export function useAddGarment({ action, onSaved }: { action: string; onSaved: (piece: GarmentImage, note: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [name, setName] = useState("");
  const [separate, setSeparate] = useState(true);
  const [live, setLive] = useState(false);
  const [step, setStep] = useState<"" | "saving" | "separating">("");
  const [error, setError] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);
  const busy = step !== "";

  useEffect(() => {
    let cancelled = false;
    getAiStatus()
      .then((status) => {
        if (!cancelled) setLive(status.tryon_live);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);
  useEffect(() => {
    if (preview) panelRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [preview]);

  const close = () => {
    setFile(null);
    setPreview("");
    setName("");
  };

  async function choose(picked: File) {
    const ready = await readyPicture(picked);
    const problem = validateGarmentImageFile(ready);
    setError(problem ?? "");
    if (problem) return;
    setFile(ready);
    setPreview(URL.createObjectURL(ready));
  }

  async function save() {
    if (!file || busy) return;
    setError("");
    setStep("saving");
    try {
      let piece = await uploadGarmentImage(file, { title: name.trim() });
      let note = "";
      if (live && separate) {
        setStep("separating");
        try {
          piece = await separateGarment(piece.id);
        } catch (err) {
          note = `Your photo is saved, but the clothes could not be separated. ${getApiErrorMessage(err, "Please try again.")}`;
        }
      }
      close();
      onSaved(piece, note);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not upload the garment image."));
    } finally {
      setStep("");
    }
  }

  const picker = useFilePicker(
    (picked) => {
      void choose(picked);
    },
    busy,
    "image/jpeg,image/png,image/webp,image/avif",
  );

  const panel = (
    <>
      {error && <ErrorNote className="mb-4">{error}</ErrorNote>}
      {file && (
        <div ref={panelRef} role="group" aria-label="New garment" className="reveal mb-7 flex flex-col gap-5 rounded-[20px] bg-wash p-5 sm:flex-row sm:p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="The picture you chose" className="h-28 w-[88px] shrink-0 self-start sm:h-52 sm:w-40 rounded-2xl bg-sunken object-contain" />
          <div className="min-w-0 max-w-[460px] flex-1 space-y-4">
            <Field label="Which piece do you want?" hint="Useful when the person in the photo wears several things.">
              <Input
                value={name}
                maxLength={80}
                placeholder="Burgundy saree"
                disabled={busy}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void save();
                  }
                }}
              />
            </Field>
            {live ? (
              <Checkbox checked={separate} onChange={setSeparate}>
                Separate the clothes from the person in the photo. Google’s AI makes the new picture, and your photo is kept.
              </Checkbox>
            ) : (
              <p className="text-[14px] leading-relaxed text-ink-2">
                Live AI is off, so the photo is saved as it is. You can separate the clothes later.
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <Button
                look="key"
                busy={busy}
                disabled={busy}
                onClick={() => {
                  void save();
                }}
              >
                {step === "saving" ? "Saving…" : step === "separating" ? "Separating the clothes…" : action}
              </Button>
              <Button look="outline" disabled={busy} onClick={close}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
      {picker.input("Upload garment image")}
    </>
  );

  return { panel, busy, live, open: picker.open, over: picker.over, drop: picker.drop };
}
