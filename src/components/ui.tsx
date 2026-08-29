"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "ink" | "hot" | "push" | "shield" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
};

const TONES: Record<NonNullable<ButtonProps["tone"]>, string> = {
  ink: "border-ink text-ink",
  hot: "border-hot text-hot",
  push: "border-push text-push",
  shield: "border-shield text-shield",
  danger: "border-danger text-danger",
  ghost: "border-transparent text-ink/60",
};

const SIZES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "px-2.5 py-1 text-xs",
  md: "px-3.5 py-2 text-sm",
  lg: "px-5 py-3 text-lg",
};

export function SketchButton({
  tone = "ink",
  size = "md",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`sketch sketch-press bg-transparent font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${TONES[tone]} ${SIZES[size]} ${className}`}
    />
  );
}

export function SketchInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`sketch w-full bg-transparent px-3 py-2 text-base outline-none placeholder:text-ink/35 focus:border-hot ${className}`}
    />
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex h-[100dvh] w-full max-w-md flex-col gap-3 overflow-hidden px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
      {children}
    </main>
  );
}

export function Tag({
  children,
  color,
  active = false,
  onClick,
  title,
}: {
  children: ReactNode;
  color?: string;
  active?: boolean;
  onClick?: () => void;
  title?: string;
}) {
  const Element = onClick ? "button" : "div";
  return (
    <Element
      title={title}
      onClick={onClick}
      style={
        active && color
          ? { borderColor: color, backgroundColor: `${color}22`, color }
          : color
            ? { borderColor: color, color }
            : undefined
      }
      className="sketch sketch-press w-full truncate px-2 py-1 text-center text-sm font-semibold"
    >
      {children}
    </Element>
  );
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 px-3 pb-3"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="sketch w-full max-w-md bg-paper p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="truncate text-lg font-bold marker-underline">{title}</h2>
          <SketchButton size="sm" tone="ghost" onClick={onClose}>
            close
          </SketchButton>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Spinner({ label = "loading…" }: { label?: string }) {
  return (
    <div className="flex h-full items-center justify-center text-ink/50">{label}</div>
  );
}
