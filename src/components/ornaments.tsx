/**
 * Ornamen geometri Islami (SVG murni, tanpa gambar eksternal).
 */

type SvgProps = {className?: string; title?: string};

/** Bintang khatam / rub el hizb: dua persegi bertumpuk 45°. */
export function KhatamStar({className, title, filled = false}: SvgProps & {filled?: boolean}) {
  return (
    <svg
      aria-hidden={title ? undefined : true}
      className={className}
      role={title ? "img" : undefined}
      viewBox="0 0 24 24"
    >
      {title && <title>{title}</title>}
      <g
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth={filled ? 0 : 1.4}
      >
        <rect height="14" width="14" x="5" y="5" />
        <rect height="14" transform="rotate(45 12 12)" width="14" x="5" y="5" />
      </g>
      <circle cx="12" cy="12" fill={filled ? "var(--falak-malam, #13223a)" : "none"} r="3" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/** Bulan sabit hilal dengan sebutir bintang. */
export function Crescent({className}: SvgProps) {
  return (
    <svg aria-hidden className={className} viewBox="0 0 120 120">
      <defs>
        <mask id="falak-crescent-mask">
          <rect fill="white" height="120" width="120" />
          <circle cx="74" cy="48" fill="black" r="40" />
        </mask>
      </defs>
      <circle cx="56" cy="62" fill="currentColor" mask="url(#falak-crescent-mask)" r="44" />
      <path
        d="M96 22l2.2 5.8 6.2.3-4.8 3.9 1.6 6-5.2-3.4-5.2 3.4 1.6-6-4.8-3.9 6.2-.3z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Garis pembatas dengan bintang khatam di tengah. */
export function OrnamentRule({className = ""}: {className?: string}) {
  return (
    <div aria-hidden className={`flex items-center gap-2 text-kuningan ${className}`}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-current opacity-60" />
      <KhatamStar className="size-3.5" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-current opacity-60" />
    </div>
  );
}
