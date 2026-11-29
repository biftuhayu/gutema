import type { InputHTMLAttributes } from "react";

type CurrencyInputProps = InputHTMLAttributes<HTMLInputElement> & {
  inputClassName?: string;
  wrapperClassName?: string;
};

export function CurrencyInput({
  inputClassName,
  wrapperClassName,
  className,
  ...inputProps
}: CurrencyInputProps) {
  return (
    <span
      className={`flex min-h-11 items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 ${wrapperClassName ?? ""}`}
    >
      <span className="mr-2 text-[var(--muted)]" aria-hidden="true">
        ETB
      </span>
      <input
        {...inputProps}
        className={
          inputClassName ??
          className ??
          "min-w-0 flex-1 bg-transparent text-[var(--ink)] outline-none"
        }
      />
    </span>
  );
}
