/**
 * MYHRCRAFT wordmark. The Y is a shirt collar: two collar flaps are the arms, the tie is the stem.
 * The same glyph is the favicon (public/icon.svg). Drawn on a 80x100 box whose height is the cap height.
 */
export function CollarY({ className = "", tie = "currentColor" }: { className?: string; tie?: string }) {
  return (
    <svg viewBox="0 0 80 100" className={className} aria-hidden focusable="false">
      <path fill="var(--pop)" d="M2 0H25L40 37L31 47L12 55Z" />
      <path fill="var(--pop)" d="M78 0H55L40 37L49 47L68 55Z" />
      <path fill={tie} d="M31 50H49L46.5 61H33.5Z" />
      <path fill={tie} d="M32.5 64H47.5L53 87L40 100L27 87Z" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="MYHRCRAFT"
      dir="ltr"
      lang="en"
      className={`inline-flex items-baseline text-[1.4375rem] font-extrabold leading-none tracking-[-0.02em] ${className}`}
    >
      <span aria-hidden>M</span>
      <CollarY className="mx-[0.06em] h-[0.72em] w-[0.576em] self-baseline" />
      <span aria-hidden>HRCRAFT</span>
    </span>
  );
}
