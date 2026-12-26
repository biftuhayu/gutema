import type { MouseEvent } from "react";

export function shouldCloseDialogOnBackdropClick(
  event: MouseEvent<HTMLDialogElement>,
): boolean {
  return (
    event.target === event.currentTarget &&
    !(document.activeElement instanceof HTMLSelectElement)
  );
}
