import Link from "next/link";
import { garmentName, type GarmentImage } from "@/lib/garmentApi";
import { linkClass } from "./buttonStyles";
import { Field, Select } from "./Field";

/** Chooses one of the member's own wardrobe pictures and shows it, so nobody has to guess from a number. */
export default function GarmentChoice({
  id,
  images,
  value,
  onChange,
}: {
  id: string;
  images: GarmentImage[];
  value: string;
  onChange: (id: string) => void;
}) {
  const chosen = images.find((image) => image.id === value);
  return (
    <div className="flex items-start gap-4">
      {chosen && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={chosen.url} alt="Chosen garment" className="h-[104px] w-[84px] shrink-0 rounded-xl bg-paper object-cover" />
      )}
      <Field
        label="Garment image"
        htmlFor={id}
        className="min-w-0 flex-1"
        hint={
          <>
            Pictures come from your{" "}
            <Link href="/wardrobe" className={linkClass}>
              Wardrobe
            </Link>
            .
          </>
        }
      >
        <Select
          id={id}
          name="garment_image_id"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={images.length === 0}
        >
          <option value="">Choose a picture</option>
          {images.map((image, index) => (
            <option key={image.id} value={image.id}>
              {garmentName(images, index)}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

/** Shown when there is no picture to sell with yet. */
export function NeedsPicture() {
  return (
    <p className="mb-5 rounded-xl bg-wash px-4 py-3 text-[15px] leading-relaxed text-ink">
      Add a photo of the garment first.{" "}
      <Link href="/wardrobe" className={linkClass}>
        Go to Wardrobe
      </Link>
    </p>
  );
}
