"use client";

import { useCallback, useEffect, useState } from "react";
import { subscribeReceptionLive } from "@/lib/receptionLogistics/receptionLiveSync";
import {
  fetchSecretSantaBoard,
  toggleSecretSantaBoard,
} from "@/lib/receptionLogistics/secretSantaRepository";
import {
  emptySecretSantaBoard,
  secretSantaIsActive,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";

const POLL_MS = 5_000;

export function useSecretSantaBoard(enabled = true) {
  const [board, setBoard] = useState<SecretSantaBoardState | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const reload = useCallback(async () => {
    if (!enabled) return;
    try {
      const next = await fetchSecretSantaBoard();
      setBoard((prev) =>
        JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
      );
    } catch (e) {
      console.error(e);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void reload();
  }, [enabled, reload]);

  useEffect(() => {
    if (!enabled) return;
    const unsub = subscribeReceptionLive((change) => {
      if (change.kind !== "secret-santa") return;
      setBoard(change.board);
    });
    const poll = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void reload();
    }, POLL_MS);
    return () => {
      unsub();
      window.clearInterval(poll);
    };
  }, [enabled, reload]);

  const active = secretSantaIsActive(board, now);
  const remainingMs =
    active && board?.until ? Math.max(0, Date.parse(board.until) - now) : 0;

  const toggle = useCallback(async () => {
    setBusy(true);
    const previous = board;
    try {
      const next = await toggleSecretSantaBoard(
        secretSantaIsActive(board ?? emptySecretSantaBoard()),
      );
      setBoard(next);
    } catch (e) {
      console.error(e);
      setBoard(previous);
      alert(
        e instanceof Error
          ? e.message
          : "No se pudo mostrar el amigo secreto en la pantalla.",
      );
    } finally {
      setBusy(false);
    }
  }, [board]);

  return { board, active, busy, remainingMs, toggle };
}
