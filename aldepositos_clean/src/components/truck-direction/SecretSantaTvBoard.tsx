"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  formatSecretSantaSize,
  SECRET_SANTA_COPY,
  SECRET_SANTA_SHOW_MS,
  secretSantaIsActive,
  secretSantaPageIndex,
  secretSantaPages,
  type SecretSantaBoardState,
  type SecretSantaPerson,
} from "@/lib/receptionLogistics/secretSanta";

const PAGES = secretSantaPages();

const BAUBLES = [
  {
    left: "0.2rem",
    size: "4.6rem",
    string: "1.35rem",
    duration: "4.6s",
    delay: "0s",
    fill: "radial-gradient(circle at 32% 28%, #ffd0d4 0%, #e24b58 38%, #8d1c2c 78%)",
    cap: "#f0d48a",
  },
  {
    left: "5.1rem",
    size: "3.15rem",
    string: "0.55rem",
    duration: "5.6s",
    delay: "-2.4s",
    fill: "radial-gradient(circle at 32% 28%, #fff6d4 0%, #e7c56a 40%, #9a6d22 78%)",
    cap: "#fff1c2",
  },
  {
    left: "8.6rem",
    size: "2.35rem",
    string: "2.15rem",
    duration: "4.1s",
    delay: "-1.2s",
    fill: "radial-gradient(circle at 32% 28%, #e7f6d8 0%, #3f9a68 42%, #17483e 80%)",
    cap: "#e7c56a",
  },
] as const;

function Bauble({
  left,
  size,
  string,
  duration,
  delay,
  fill,
  cap,
}: (typeof BAUBLES)[number]) {
  return (
    <div
      className="absolute top-0 origin-top motion-reduce:animate-none"
      style={{
        left,
        width: size,
        animation: `santa-sway ${duration} ease-in-out ${delay} infinite alternate`,
      }}
    >
      <div
        className="mx-auto w-px bg-gradient-to-b from-[#8e8a64] to-[#e4c88c]"
        style={{ height: string }}
      />
      <div
        className="relative mx-auto rounded-full shadow-[0_10px_18px_rgba(0,0,0,0.28)]"
        style={{ width: size, height: size, background: fill }}
      >
        <span
          className="absolute left-1/2 top-0 h-[0.42rem] w-[38%] -translate-x-1/2 -translate-y-1/2 rounded-sm"
          style={{ background: cap }}
        />
        <span className="absolute left-[22%] top-[18%] h-[28%] w-[16%] rounded-full bg-white/55 blur-[0.5px] [transform:rotate(-18deg)]" />
      </div>
    </div>
  );
}

function PersonCard({ person }: { person: SecretSantaPerson }) {
  const sizes = [
    ["Zapatos", person.shoes],
    ["Suéter", person.sweater],
    ["Pantalón", person.pants],
  ] as const;

  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col justify-center overflow-hidden rounded-xl bg-[#fffdf7] px-2.5 py-1.5 text-[#173a32] shadow-md shadow-black/20">
      <h2 className="shrink-0 font-serif text-[0.95rem] font-bold leading-tight text-[#832c3b] xl:text-lg">
        {person.name}
      </h2>
      <p className="mt-0.5 line-clamp-2 shrink-0 text-[0.68rem] font-medium leading-snug text-[#2c403b] xl:text-xs">
        {person.wish}
      </p>
      <dl className="mt-1 grid shrink-0 grid-cols-3 gap-1">
        {sizes.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-md bg-[#e9eee4] px-1 py-0.5 text-center">
            <dt className="text-[0.62rem] font-semibold leading-none text-[#5c6b64]">
              {label}
            </dt>
            <dd className="truncate text-[0.78rem] font-black tabular-nums leading-tight text-[#17483e] xl:text-sm">
              {formatSecretSantaSize(value)}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

export function SecretSantaTvBoard({
  board,
}: {
  board: SecretSantaBoardState | null;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [host, setHost] = useState<Element | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const syncHost = () => {
      const fullscreen = document.fullscreenElement;
      setHost(
        !fullscreen || fullscreen === document.documentElement
          ? document.body
          : fullscreen,
      );
    };
    syncHost();
    document.addEventListener("fullscreenchange", syncHost);
    return () => document.removeEventListener("fullscreenchange", syncHost);
  }, []);

  if (!board || !secretSantaIsActive(board, now) || !host) return null;

  const page = secretSantaPageIndex(board, now);
  const people = PAGES[page];
  const started = Date.parse(board.startedAt ?? "");
  const progress = Number.isFinite(started)
    ? Math.min(1, Math.max(0, (now - started) / SECRET_SANTA_SHOW_MS))
    : 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[2000] flex flex-col overflow-hidden px-4 py-3 text-[#fff8e9] md:px-6 md:py-4"
      style={{
        background:
          "radial-gradient(ellipse at 47% 18%, #1e5345, transparent 58%), linear-gradient(117deg, #092c27, #113d34 48%, #062a26)",
      }}
      role="dialog"
      aria-label="Lista de deseos del amigo secreto"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => (
          <i
            key={i}
            className="absolute top-[-0.6rem] block rounded-full bg-[#f4f1dc]"
            style={{
              left: `${(i * 4.7 + (i % 5) * 3) % 100}%`,
              width: `${3 + (i % 4) * 2}px`,
              height: `${3 + (i % 4) * 2}px`,
              opacity: 0.28 + (i % 5) * 0.08,
              animation: `secret-santa-snow ${12 + (i % 7) * 2.4}s linear ${-i * 1.15}s infinite`,
            }}
          />
        ))}
      </div>

      <header className="relative z-[1] flex min-h-[7.6rem] shrink-0 items-end justify-between gap-4 pb-1">
        <div className="min-w-0">
          <p className="text-[0.7rem] font-bold uppercase tracking-[0.28em] text-[#ffda9c] md:text-xs">
            {SECRET_SANTA_COPY.overline}
          </p>
          <h1 className="font-serif text-4xl leading-none tracking-tight text-[#fff8e9] drop-shadow-[0_6px_16px_rgba(4,30,26,0.45)] md:text-5xl xl:text-6xl">
            {SECRET_SANTA_COPY.title}{" "}
            <em className="font-normal text-[#f5cf90]">{SECRET_SANTA_COPY.titleEm}</em>
          </h1>
        </div>
        <div className="pointer-events-none absolute left-1/2 top-0 hidden h-[7.2rem] w-[12rem] -translate-x-1/2 sm:block" aria-hidden>
          {BAUBLES.map((bauble) => (
            <Bauble key={bauble.left} {...bauble} />
          ))}
          <i
            className="absolute left-[-0.4rem] top-[2.2rem] block h-3 w-2.5 bg-[#e5c68c] [clip-path:polygon(50%_0,62%_38%,100%_50%,62%_62%,50%_100%,38%_62%,0_50%,38%_38%)]"
            style={{ animation: "santa-glow 3.2s ease-in-out infinite alternate" }}
          />
          <i
            className="absolute right-[0.2rem] top-[4.6rem] block h-2 w-1.5 bg-[#f3ddb0] [clip-path:polygon(50%_0,62%_38%,100%_50%,62%_62%,50%_100%,38%_62%,0_50%,38%_38%)]"
            style={{ animation: "santa-glow 3.2s ease-in-out -1.6s infinite alternate" }}
          />
        </div>
        <p className="shrink-0 text-sm font-bold text-[#ffda98] md:text-base">
          {page + 1} de 2
        </p>
      </header>

      <div
        className="relative z-[1] mt-3 grid min-h-0 flex-1 grid-cols-3 gap-2 overflow-hidden"
        style={{
          gridTemplateRows: `repeat(${Math.ceil(people.length / 3)}, minmax(0, 1fr))`,
        }}
      >
        {people.map((person) => (
          <PersonCard key={person.name} person={person} />
        ))}
      </div>

      <div className="relative z-[1] mt-3 h-1 w-full overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full origin-left bg-[#d9b779]"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <style>{`
        @keyframes secret-santa-snow {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(1.2rem, 110vh, 0); }
        }
        @keyframes santa-sway {
          from { transform: rotate(-6deg); }
          to { transform: rotate(6deg); }
        }
        @keyframes santa-glow {
          to { opacity: 0.35; transform: scale(0.72); }
        }
      `}</style>
    </div>,
    host,
  );
}
