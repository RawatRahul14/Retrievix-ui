interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 24 : 28}
        height={compact ? 24 : 28}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="7" fill="#14171c" />
        <rect
          x="0.5"
          y="0.5"
          width="31"
          height="31"
          rx="6.5"
          stroke="rgba(255,255,255,0.12)"
        />
        <path
          d="M9.5 22V10H15.5C18.2614 10 20.5 12.0147 20.5 14.5C20.5 16.9853 18.2614 19 15.5 19H9.5"
          stroke="#edeef0"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.5 19L22 22"
          stroke="#d4b483"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="22.5" cy="10.5" r="2" fill="#d4b483" />
      </svg>
      <span
        className={`font-serif tracking-[-0.02em] text-[#edeef0] font-medium ${
          compact ? 'text-lg' : 'text-xl'
        }`}
      >
        Retrievix
      </span>
    </span>
  );
}
