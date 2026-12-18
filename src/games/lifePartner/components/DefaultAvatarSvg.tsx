import { GenderChoice } from '../types';

interface DefaultAvatarSvgProps {
  gender: GenderChoice | null;
  className?: string;
}

export function DefaultAvatarSvg({ gender, className = 'w-full h-full' }: DefaultAvatarSvgProps) {
  const bg = gender === 'FEMALE' ? '#FCE7F3' : gender === 'MALE' ? '#DBEAFE' : '#E2E8F0';
  const accent = gender === 'FEMALE' ? '#DB2777' : gender === 'MALE' ? '#2563EB' : '#475569';

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Default player avatar"
    >
      <rect width="96" height="96" rx="24" fill={bg} />
      <circle cx="48" cy="36" r="15" fill={accent} fillOpacity="0.88" />
      <path
        d="M22 80C22 65.6406 33.6406 54 48 54C62.3594 54 74 65.6406 74 80"
        fill={accent}
        fillOpacity="0.88"
      />
    </svg>
  );
}
