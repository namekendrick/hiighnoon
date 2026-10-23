/**
 * The hub's mark: two "i" figures in the current text colour, with heads in
 * the sun and pop tokens, so the sun head becomes the moon in dark.
 */
function BrandMark({ className, ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      {...props}
    >
      <rect x="6" y="20" width="14" height="25" rx="7" fill="currentColor" />
      <circle cx="13" cy="10.5" r="6.5" fill="var(--sun)" />
      <rect x="27" y="15" width="14" height="30" rx="7" fill="currentColor" />
      <circle cx="34" cy="6.5" r="6.5" fill="var(--pop)" />
    </svg>
  );
}

export { BrandMark };
