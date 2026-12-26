// StorefrontHeading.tsx — tighter heading matching dashboard scale

interface StorefrontHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export default function StorefrontHeading({ eyebrow, title, subtitle }: StorefrontHeadingProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#9B9690]">
        {eyebrow}
      </p>
      <h1 className="text-[22px] font-bold text-[#1a1a18] tracking-[-0.02em] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[12px] text-[#9B9690] leading-relaxed max-w-lg">
          {subtitle}
        </p>
      )}
    </div>
  );
}