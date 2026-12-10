"use client";

/**
 * Design system TrueLead® — "Apple dark + Opal".
 * Fundo preto, superfícies de vidro discretas, tipografia do sistema (SF no
 * Mac/iPhone), botões em pílula e um acento iridescente usado com parcimônia.
 * Cores e fontes vêm do tema .portal-theme (globals.css).
 */

import { forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------- botões */

type ButtonVariant = "primary" | "secondary" | "ghost" | "iris";

export function Button({
  variant = "primary",
  busy,
  icon,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; busy?: boolean; icon?: ReactNode }) {
  return (
    <button
      {...props}
      disabled={props.disabled || busy}
      className={cn(
        "relative inline-flex h-12 w-full select-none items-center justify-center gap-2.5 rounded-full px-5 text-[15px] font-medium tracking-[-0.01em] transition-[transform,background-color,opacity,box-shadow] duration-200 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black",
        variant === "primary" && "bg-white text-black hover:bg-white/90",
        variant === "iris" && "btn-glow bg-white text-black hover:bg-white/90",
        variant === "secondary" &&
          "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.12]",
        variant === "ghost" && "h-auto w-auto rounded-lg px-1 py-1 text-[15px] font-medium text-white/60 hover:text-white",
        className,
      )}
    >
      {busy ? (
        <LoaderCircle className="size-5 animate-spin" />
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  );
}

/* ---------------------------------------------------------------- campos */

const inputCls =
  "h-12 w-full rounded-[14px] bg-white/[0.05] px-4 text-[16px] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] outline-none transition-[box-shadow,background-color] duration-200 placeholder:text-white/30 focus:bg-white/[0.08] focus:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28),0_0_0_4px_rgba(255,255,255,0.06)] aria-[invalid=true]:shadow-[inset_0_0_0_1px_rgba(248,113,113,0.7)]";

export const TextField = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: ReactNode; prefix?: ReactNode; aside?: ReactNode }
>(function TextField({ label, hint, prefix, aside, id, className, ...props }, ref) {
  return (
    <div>
      {(label || aside) && (
        <div className="mb-2 flex items-baseline justify-between">
          {label && (
            <label htmlFor={id} className="text-[13px] font-medium text-white/70">
              {label}
            </label>
          )}
          {aside}
        </div>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-4 text-[17px] text-white/45">{prefix}</span>
        )}
        <input ref={ref} id={id} className={cn(inputCls, prefix ? "pl-[60px]" : "", className)} {...props} />
      </div>
      {hint && <div className="mt-2 text-[13px] text-white/45">{hint}</div>}
    </div>
  );
});

export function PasswordInput({
  id,
  name,
  label = "Senha",
  autoComplete,
  value,
  onChange,
  aside,
  autoFocus,
  placeholder,
}: {
  id: string;
  name: string;
  placeholder?: string;
  label?: string;
  autoComplete?: string;
  value?: string;
  onChange?: (v: string) => void;
  aside?: ReactNode;
  autoFocus?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      {(label || aside) && (
        <div className="mb-2 flex items-baseline justify-between">
          <label htmlFor={id} className="text-[13px] font-medium text-white/70">
            {label}
          </label>
          {aside}
        </div>
      )}
      <div className="relative">
        <input
          id={id}
          name={name}
          placeholder={placeholder}
          aria-label={label || placeholder}
          type={show ? "text" : "password"}
          required
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange ? (e) => onChange(e.target.value) : undefined}
          className={cn(inputCls, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Esconder senha" : "Mostrar senha"}
          className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-white/45 transition-colors hover:text-white"
        >
          {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </div>
    </div>
  );
}

/** Força da senha + regras, no estilo dos requisitos de senha do iOS. */
export function PasswordStrength({ value, minLength }: { value: string; minLength: number }) {
  const rules = [
    { ok: value.length >= minLength, label: `${minLength}+ caracteres` },
    { ok: /[A-Za-z]/.test(value) && /\d/.test(value), label: "Letras e números" },
    { ok: /[^A-Za-z0-9]/.test(value), label: "Um símbolo (!@#…)" },
  ];
  const score = rules.filter((r) => r.ok).length + (value.length >= minLength + 4 ? 1 : 0);
  const labels = ["", "Fraca", "Razoável", "Boa", "Forte"];
  return (
    <div className="mt-3">
      <div className="flex gap-1.5" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              i < score ? (score >= 3 ? "bg-emerald-400" : score === 2 ? "bg-amber-300" : "bg-red-400") : "bg-white/10",
            )}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px]">
        {rules.map((r) => (
          <span key={r.label} className={cn("inline-flex items-center gap-1", r.ok ? "text-white/80" : "text-white/35")}>
            <Check className={cn("size-3.5", r.ok ? "text-emerald-400" : "text-white/20")} />
            {r.label}
          </span>
        ))}
        {value && <span className="text-white/50">· {labels[score]}</span>}
      </div>
    </div>
  );
}

/* --------------------------------------------------- escolhas em pílulas */

export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  multiple,
  label,
}: {
  options: readonly { value: T; label: string; emoji?: string }[];
  value: T | T[] | "";
  onChange: (v: any) => void;
  multiple?: boolean;
  label?: string;
}) {
  const selected = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  const toggle = (v: T) => {
    if (!multiple) return onChange(v);
    const arr = Array.isArray(value) ? value : [];
    onChange(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };
  return (
    <div role={multiple ? "group" : "radiogroup"} aria-label={label} className="flex flex-wrap justify-center gap-2">
      {options.map((o) => {
        const on = selected(o.value);
        return (
          <button
            key={o.value}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={on}
            onClick={() => toggle(o.value)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] transition-[background-color,box-shadow,color] duration-200 active:scale-[0.98]",
              on
                ? "bg-white text-black"
                : "bg-white/[0.06] text-white/80 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] hover:bg-white/[0.1]",
            )}
          >
            {o.emoji && <span aria-hidden>{o.emoji}</span>}
            {o.label}
            {multiple && on && <Check className="size-4" />}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- etapas */

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div>
      <div className="flex gap-1.5">
        {steps.map((s, i) => (
          <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
            <span
              className="block h-full rounded-full bg-[image:var(--p-iris)] transition-[width] duration-500 ease-out"
              style={{ width: i < current ? "100%" : i === current ? "50%" : "0%" }}
            />
          </span>
        ))}
      </div>
      <div className="mt-2.5 flex justify-center gap-2 text-[12px] text-white/40">
        <span>
          Etapa {Math.min(current + 1, steps.length)} de {steps.length}
        </span>
        <span>·</span>
        <span className="text-white/70">{steps[Math.min(current, steps.length - 1)]}</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ selos etc. */

export function SoonBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]",
        className,
      )}
    >
      Em breve
    </span>
  );
}

export function Divider({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-[13px] text-white/35">
      <span className="h-px flex-1 bg-white/10" />
      {children}
      {children && <span className="h-px flex-1 bg-white/10" />}
    </div>
  );
}

export function Alert({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "info" }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-[14px] px-4 py-3 text-[14px]",
        tone === "error" ? "bg-red-500/10 text-red-200 shadow-[inset_0_0_0_1px_rgba(248,113,113,0.25)]" : "bg-white/[0.06] text-white/75",
      )}
    >
      {children}
    </p>
  );
}

export function GoogleGlyph({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
