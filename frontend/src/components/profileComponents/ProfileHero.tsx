// ProfileHero.tsx — left identity card

interface ProfileHeroProps {
  name: string;
  handle?: string;
  memberSince?: string;
  avatarUrl?: string;
}

export default function ProfileHero({
  name = "Member",
  handle = "",
  memberSince = "—",
  avatarUrl,
}: ProfileHeroProps) {
  return (
    <div
      className="relative flex flex-col justify-between rounded-2xl overflow-hidden"
      style={{
        background: avatarUrl
          ? `linear-gradient(160deg, rgba(26,36,23,0.88) 0%, rgba(61,82,51,0.75) 100%), url(${avatarUrl}) center/cover no-repeat`
          : "linear-gradient(160deg, #1a2417 0%, #3D5233 100%)",
        minHeight: "100%",
      }}
    >
      {/* Top badge */}
      <div className="px-6 pt-6">
        <span className="inline-block text-[9px] font-bold uppercase tracking-[0.2em] px-2.5 py-1 rounded-lg bg-white/10 text-[#9CAF88] border border-[#9CAF88]/25">
          Aesthete AI Member
        </span>
      </div>

      {/* Avatar + name */}
      <div className="px-6 pb-6">
        {/* Avatar circle */}
        <div className="w-14 h-14 rounded-full bg-[#9CAF88]/20 border-2 border-[#9CAF88]/40 flex items-center justify-center mb-4">
          {avatarUrl ? (
            <img src={avatarUrl} alt={name} className="w-full h-full object-cover rounded-full" />
          ) : (
            <span className="text-[20px] font-bold text-[#9CAF88]">{name[0]}</span>
          )}
        </div>

        <h2 className="text-[28px] font-bold text-white tracking-[-0.02em] leading-tight">{name}</h2>
        <p className="text-[12px] text-white/50 mt-0.5 tracking-wide">{handle}</p>

        <div className="my-4 h-px bg-white/10" />

        {/* Stats */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Season</span>
            <span className="text-[11.5px] font-semibold text-[#9CAF88]">Not analysed</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Wardrobe</span>
            <span className="text-[11.5px] font-semibold text-white/70">0 items</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">Member since</span>
            <span className="text-[11.5px] font-semibold text-white/70">{memberSince}</span>
          </div>
        </div>

        <div className="mt-4 h-px bg-white/10" />

        <p className="mt-4 text-[9px] uppercase tracking-[0.18em] text-white/20">Styling the future</p>
      </div>
    </div>
  );
} 