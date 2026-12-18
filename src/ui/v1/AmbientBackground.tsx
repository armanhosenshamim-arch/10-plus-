interface AmbientBackgroundProps {
  accentHex?: string;
}

/**
 * Peaceful open backdrop with soft dynamic player color glow and subtle diamond facets.
 * Keeps the screen calm (60% peaceful canvas) while adapting smoothly on turn changes.
 */
export function AmbientBackground({ accentHex = '#3B82F6' }: AmbientBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-500"
      style={{
        background:
          'linear-gradient(160deg, #F4F5FF 0%, #EFF6FF 48%, #FDF2F8 100%)',
      }}
    >
      {/* Dynamic player color aura */}
      <div
        className="absolute -top-28 left-1/2 -translate-x-1/2 w-[560px] h-[420px] rounded-full blur-3xl opacity-25 transition-colors duration-500"
        style={{ backgroundColor: accentHex }}
      />
      <div
        className="absolute -bottom-32 -right-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-15 transition-colors duration-500"
        style={{ backgroundColor: accentHex }}
      />

      {/* Subtle faceted diamond accents */}
      <div
        className="absolute top-[12%] left-[8%] w-8 h-8 rotate-45 rounded-md border border-white/80 bg-white/35 backdrop-blur-xs transition-colors duration-500"
        style={{ boxShadow: `0 8px 24px -6px ${accentHex}40` }}
      />
      <div
        className="hidden sm:block absolute top-[24%] right-[10%] w-12 h-12 rotate-45 rounded-lg border border-white/75 bg-white/30 transition-colors duration-500"
        style={{ boxShadow: `0 10px 28px -8px ${accentHex}35` }}
      />
      <div
        className="absolute bottom-[14%] left-[12%] w-6 h-6 rotate-45 rounded-sm border border-white/70 bg-white/40 transition-colors duration-500"
      />
      <div
        className="hidden sm:block absolute bottom-[18%] right-[14%] w-9 h-9 rotate-45 rounded-md border border-white/75 bg-white/35 transition-colors duration-500"
      />
    </div>
  );
}
