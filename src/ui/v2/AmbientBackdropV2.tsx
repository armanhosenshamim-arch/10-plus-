interface AmbientBackdropV2Props {
  accentHex?: string;
}

/**
 * UI_VERSION_2 — Living Twilight Gem Backdrop
 * Slow, peaceful ambient light orbs & faceted diamond crystal reflections
 * tinted dynamically by the active player's color.
 */
export function AmbientBackdropV2({ accentHex = '#3B82F6' }: AmbientBackdropV2Props) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{
        background:
          'linear-gradient(155deg, #13113A 0%, #201C58 48%, #122347 100%)',
      }}
    >
      {/* Primary dynamic player color aura */}
      <div
        className="absolute -top-32 left-1/2 w-[560px] h-[440px] rounded-full blur-3xl opacity-40 transition-colors duration-500 animate-v2-orb"
        style={{ backgroundColor: accentHex }}
      />

      {/* Secondary soft counter-glow */}
      <div
        className="absolute -bottom-36 -right-20 w-[440px] h-[440px] rounded-full blur-3xl opacity-25 transition-colors duration-500"
        style={{ backgroundColor: accentHex }}
      />
      <div className="absolute top-[42%] -left-28 w-[300px] h-[300px] rounded-full bg-indigo-400/20 blur-3xl" />

      {/* Subtle floating faceted diamond reflections */}
      <div
        className="absolute top-[11%] left-[9%] w-10 h-10 rounded-lg border border-white/25 bg-white/10 backdrop-blur-xs animate-v2-diamond transition-colors duration-500"
        style={{ boxShadow: `0 0 24px -4px ${accentHex}66` }}
      />
      <div
        className="hidden sm:block absolute top-[20%] right-[10%] w-14 h-14 rounded-xl border border-white/20 bg-white/8 animate-v2-diamond transition-colors duration-500"
        style={{
          animationDelay: '1.6s',
          boxShadow: `0 0 28px -6px ${accentHex}55`,
        }}
      />
      <div
        className="absolute bottom-[13%] left-[11%] w-7 h-7 rounded-md border border-white/20 bg-white/10 animate-v2-diamond"
        style={{ animationDelay: '2.8s' }}
      />
      <div
        className="hidden sm:block absolute bottom-[16%] right-[13%] w-9 h-9 rounded-lg border border-white/25 bg-white/10 animate-v2-diamond transition-colors duration-500"
        style={{
          animationDelay: '0.9s',
          boxShadow: `0 0 22px -4px ${accentHex}55`,
        }}
      />

      {/* Gentle luminous particles */}
      <span className="absolute top-[28%] left-[22%] w-1.5 h-1.5 rounded-full bg-white/40" />
      <span className="absolute top-[64%] right-[20%] w-2 h-2 rounded-full bg-white/30" />
      <span className="absolute bottom-[30%] left-[28%] w-1.5 h-1.5 rounded-full bg-white/35" />
    </div>
  );
}
