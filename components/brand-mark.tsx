type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M11 50 27 14H38L22 50H11ZM30 50 46 14H57L41 50H30Z"
        fill="currentColor"
      />
    </svg>
  );
}
