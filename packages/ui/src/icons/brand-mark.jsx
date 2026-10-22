/**
 * Placeholder brand mark: two overlapping rounded squares. The back square
 * takes the brand color and the front square the current text color, so the
 * mark follows the palette and the theme. Replace it with the product's mark.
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
      <rect x="2" y="2" width="28" height="28" rx="8" fill="var(--brand)" />
      <rect x="18" y="18" width="28" height="28" rx="8" fill="currentColor" />
    </svg>
  );
}

export { BrandMark };
