import { useState } from "react";

/**
 * Which of a list's rows are open: one set per list, so opening a row leaves the others as they
 * are. The rows themselves are a title that is the button (.row-toggle in subpages.css) over a
 * Fold (components/home/parts.tsx).
 */
export function useOpenRows() {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const toggle = (index: number) =>
    setOpen(current => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  return [open, toggle] as const;
}
