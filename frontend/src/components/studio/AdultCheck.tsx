import { Checkbox } from "@/components/ui/Field";

export default function AdultCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Checkbox checked={checked} onChange={onChange}>
      The person in this photo is an adult who agreed to this.
    </Checkbox>
  );
}
