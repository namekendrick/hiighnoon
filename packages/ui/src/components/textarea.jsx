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
        "placeholder:text-fg-3 selection:bg-primary selection:text-primary-foreground border-input bg-input-bg w-full min-w-0 rounded-md border px-3 py-2 text-[13px] shadow-xs transition-[color,box-shadow] outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        "focus-visible:border-border-focus focus-visible:ring-brand-tint focus-visible:ring-[3px]",
        "aria-invalid:ring-danger/20 aria-invalid:border-danger",
        className,
      )}
      onFocus={(e) => runCaretEndOnFocusHeuristic(e, onFocus)}
      {...props}
    />
  );
}

export { Textarea };
