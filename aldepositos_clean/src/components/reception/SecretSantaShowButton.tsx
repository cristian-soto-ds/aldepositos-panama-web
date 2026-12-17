"use client";

import React from "react";
import { Gift, Loader2 } from "lucide-react";
import { SECRET_SANTA_COPY } from "@/lib/receptionLogistics/secretSanta";

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function SecretSantaShowButton({
  active,
  busy,
  remainingMs,
  onToggle,
}: {
  active: boolean;
  busy: boolean;
  remainingMs: number;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={busy}
      aria-pressed={active}
      title={
        active
          ? `${SECRET_SANTA_COPY.hideHint} · quedan ${formatRemaining(remainingMs)}`
          : SECRET_SANTA_COPY.buttonHint
      }
      className={`inline-flex shrink-0 items-center gap-1.5 self-center rounded-lg border px-2.5 text-[11px] font-bold leading-none transition active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 ${
        active
          ? "h-9 border-[#c7a268] bg-[#17483e] text-[#fff4d8] shadow-sm"
          : "h-9 border-slate-200 bg-white text-slate-700 hover:border-[#e7c890] hover:bg-[#fffdf7] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-[#c7a268]"
      }`}
    >
      {busy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
      ) : (
        <Gift className={`h-3.5 w-3.5 ${active ? "text-[#f5cf90]" : "text-[#8f3243]"}`} aria-hidden />
      )}
      <span className="whitespace-nowrap">
        {active ? formatRemaining(remainingMs) : "Amigo secreto"}
      </span>
    </button>
  );
}
