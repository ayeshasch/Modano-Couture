"use client";

import Button from "@/components/ui/Button";
import { ErrorNote } from "@/components/ui/States";
import Upload, { useFilePicker } from "@/components/ui/Upload";
import type { PhotoResponse } from "@/lib/photoApi";

interface FaceScanCardProps {
  photo: PhotoResponse | null;
  uploading: boolean;
  error: string | null;
  onUpload: (file: File) => void;
  onDelete: () => void;
}

/** The photo itself once there is one, and the place to add it before that. */
export default function FaceScanCard({ photo, uploading, error, onUpload, onDelete }: FaceScanCardProps) {
  const picker = useFilePicker(onUpload, uploading);

  return (
    <section aria-label="Your photo">
      <h2 className="text-[17px] font-medium text-ink">Your photo</h2>
      <p className="mb-4 mt-1 text-[14.5px] leading-relaxed text-ink-2">
        A clear photo from head to shoes works best. The whole photo is used. Location details are removed and it stays private to you.
      </p>

      {photo ? (
        <div {...picker.drop}>
          <div className={`reveal relative overflow-hidden rounded-2xl bg-sunken transition-opacity ${uploading || picker.over ? "opacity-60" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="Uploaded profile photo" className="mx-auto max-h-[320px] w-full object-contain" />
          </div>
          <p className="mt-3 text-[14px] text-ink-2">
            {uploading ? "Checking the image and removing its details…" : `${photo.width} x ${photo.height} photo uploaded`}
          </p>
          <div className="-ml-3 mt-1 flex">
            <Button look="quiet" size="sm" onClick={picker.open} busy={uploading} disabled={uploading}>
              Replace
            </Button>
            <Button look="remove" size="sm" onClick={onDelete} disabled={uploading}>
              Delete photo
            </Button>
          </div>
          {picker.input("Upload your photo")}
        </div>
      ) : (
        <Upload
          label="Upload your photo"
          title={uploading ? "Uploading photo…" : "Upload your photo"}
          hint={uploading ? "Checking the image and removing its details…" : "JPEG or PNG, up to 5 MB"}
          busy={uploading}
          onFile={onUpload}
          className="min-h-[210px]"
        />
      )}

      {error && <ErrorNote className="mt-3">{error}</ErrorNote>}
    </section>
  );
}
