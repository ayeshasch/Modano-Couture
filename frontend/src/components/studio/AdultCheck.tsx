export default function AdultCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E7E3DC] bg-[#FAF8F4] px-3.5 py-3 text-[12px] leading-snug text-[#4a4a42]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#3D4A35]"
      />
      The person in this photo is an adult who agreed to this.
    </label>
  );
}
