import { cn } from "@workspace/ui/lib/utils";

function runCaretEndOnFocusHeuristic(e, onFocus) {
  onFocus?.(e);
  const el = e.currentTarget;
  requestAnimationFrame(() => {
    const len = el.value.length;
    if (len > 0 && el.selectionStart === 0 && el.selectionEnd === 0) {
      el.setSelectionRange(len, len);
    }
  });
}

function Textarea({ className, onFocus, ...props }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "placeholder:text-muted-foreground bg-input-bg rounded-field text-control w-full min-w-0 border-2 border-transparent px-5 py-3 transition-colors outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:focus-ring",
        "aria-invalid:border-danger",
        className,
      )}
      onFocus={(e) => runCaretEndOnFocusHeuristic(e, onFocus)}
      {...props}
    />
  );
}

export { Textarea };
