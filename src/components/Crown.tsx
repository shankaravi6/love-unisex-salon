export function Crown({ className = "", color }: { className?: string; color?: string }) {
  const fill = color ?? "url(#crownG)";
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="crownG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dcc7a8" />
          <stop offset="0.5" stopColor="#c2a583" />
          <stop offset="1" stopColor="#8a6b49" />
        </linearGradient>
      </defs>
      <path d="M6 36L3 14l10 9 11-15 11 15 10-9-3 22z" fill={fill} />
      <rect x="6" y="38" width="36" height="4" rx="1.5" fill={fill} />
      <circle cx="3" cy="13" r="2" fill={color ?? "#dcc7a8"} />
      <circle cx="24" cy="7" r="2.2" fill={color ?? "#dcc7a8"} />
      <circle cx="45" cy="13" r="2" fill={color ?? "#dcc7a8"} />
    </svg>
  );
}
