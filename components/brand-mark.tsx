/** Fixed geometry for the masthead and statically generated PNGs. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="10" fill="#164FA5" />
      <path d="M8 50 24 14H36L20 50Z" fill="#FFFFFF" />
      <path d="M28 50 44 14H56L40 50Z" fill="#BBD8FF" />
    </svg>
  );
}
