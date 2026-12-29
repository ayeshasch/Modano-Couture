// StorefrontHeading.tsx — tighter heading matching dashboard scale

interface StorefrontHeadingProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
}

export default function StorefrontHeading({ eyebrow, title, subtitle }: StorefrontHeadingProps) {
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-semibold text-[#6C6D68]">
        {eyebrow}
      </p>
      <h1 className="font-serif text-[34px] font-medium text-[#181917] tracking-[-0.02em] leading-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-[12px] text-[#6C6D68] leading-relaxed max-w-lg">
          {subtitle}
        </p>
      )}
    </div>
  );
}