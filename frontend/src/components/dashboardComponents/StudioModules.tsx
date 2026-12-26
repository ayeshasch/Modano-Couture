import { type StatusVariant } from "./StatusBadge";
import ModuleCard from "./ModuleCard";

const MODULES = [
  {
    iconBg: "#E9F3F9",
    iconColor: "#5BA3C9",
    icon: "user",
    title: "Virtual Avatar Studio",
    description: "3D mannequin at 165cm calibrated. Drape and preview any garment in real time against your actual frame.",
    tags: ["165cm frame", "Warm Autumn"] as const,
    status: { label: "Ready", variant: "active" as StatusVariant },
    ctaLabel: "Launch studio",
  },
  {
    iconBg: "#F4EEE2",
    iconColor: "#C87941",
    icon: "palette",
    title: "Colour Harmony Engine",
    description: "AI colour science matched to your skin tone. Validate any garment against your Warm Autumn palette instantly.",
    tags: ["Warm Autumn", "Skin tone mapped"] as const,
    status: { label: "Calibrated", variant: "active" as StatusVariant },
    ctaLabel: "Launch studio",
  },
  {
    iconBg: "#F3EEFF",
    iconColor: "#9B6FD4",
    icon: "chat",
    title: "AI Personal Stylist",
    description: "Fine-tuned on haute couture. Ask about silhouette, fabric, occasion dressing — or describe a mood.",
    tags: ["Gemini AI", "Context-aware"] as const,
    status: { label: "Standby", variant: "pending" as StatusVariant },
    ctaLabel: "Launch studio",
  },
];

export default function StudioModules() {
  return (
    <section className="mb-7">
      <div className="flex items-center justify-between mb-3.5">
        <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#B0ACA5]">AI Modules</span>
        <button className="text-[10px] font-bold tracking-[0.13em] uppercase text-[#9CAF88] hover:text-[#6A8A5A] transition-colors">
          View all
        </button>
      </div>
      <div className="grid grid-cols-3 gap-4">
        {MODULES.map((m) => <ModuleCard key={m.title} {...m} />)}
      </div>
    </section>
  );
}
