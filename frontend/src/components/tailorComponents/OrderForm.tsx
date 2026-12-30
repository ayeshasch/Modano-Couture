import { Field, Range, Select, Textarea } from "@/components/ui/Field";

const FABRICS = ["Premium Silk Satin", "Chiffon Georgette", "Raw Silk", "Organza", "Lawn Cotton", "Velvet", "Linen Blend", "Brocade"];
const OCCASIONS = ["Wedding Festivity", "Formal Office Wear", "Casual Everyday", "Eid & Festive", "Party & Evening", "Engagement Ceremony", "Casual Brunch"];
const MAX_DETAILS = 330;
const MAX_BUDGET = 50000;

interface OrderFormProps {
  fabric: string;
  onFabricChange: (v: string) => void;
  occasion: string;
  onOccasionChange: (v: string) => void;
  details: string;
  onDetailsChange: (v: string) => void;
  budget: number;
  onBudgetChange: (v: number) => void;
  /** Saved measurements, or the way to add them. */
  children: React.ReactNode;
}

export default function OrderForm({
  fabric,
  onFabricChange,
  occasion,
  onOccasionChange,
  details,
  onDetailsChange,
  budget,
  onBudgetChange,
  children,
}: OrderFormProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Fabric">
          <Select value={fabric} onChange={(e) => onFabricChange(e.target.value)}>
            {FABRICS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </Select>
        </Field>
        <Field label="Occasion">
          <Select value={occasion} onChange={(e) => onOccasionChange(e.target.value)}>
            {OCCASIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Describe the piece" htmlFor="tailor-details" hint={`${details.length} of ${MAX_DETAILS} characters`}>
        <Textarea
          id="tailor-details"
          value={details}
          onChange={(e) => onDetailsChange(e.target.value)}
          placeholder="Shape, colour, neckline, embroidery"
          maxLength={MAX_DETAILS}
          rows={5}
        />
      </Field>
      {children}
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <span className="text-[14px] text-ink-2">Budget</span>
          <span className="text-[17px] tabular-nums text-ink">PKR {budget.toLocaleString("en-US")}</span>
        </div>
        <Range
          aria-label="Budget in rupees"
          min={1000}
          max={MAX_BUDGET}
          step={500}
          value={budget}
          onChange={(e) => onBudgetChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
