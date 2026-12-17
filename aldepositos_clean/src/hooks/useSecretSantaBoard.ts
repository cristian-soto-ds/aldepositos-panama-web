"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeReceptionLive } from "@/lib/receptionLogistics/receptionLiveSync";
import { subscribeRampOccupancy } from "@/lib/receptionLogistics/rampOccupancyRepository";
import {
  fetchSecretSantaBoard,
  toggleSecretSantaBoard,
} from "@/lib/receptionLogistics/secretSantaRepository";
import {
  emptySecretSantaBoard,
  isSecretSantaBoardState,
  secretSantaIsActive,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";
import type { RampOccupancyState } from "@/lib/receptionLogistics/rampOccupancy";

const RELOAD_DEBOUNCE_MS = 400;
const POLL_MS = 2_000;

function boardFromRamp(
  state: RampOccupancyState | null | undefined,
): SecretSantaBoardState | null {
  const board = state?.secretSanta;
  return board && isSecretSantaBoardState(board) ? board : null;
}

export function useSecretSantaBoard(enabled = true) {
  const [board, setBoard] = useState<SecretSantaBoardState | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const reloadBusyRef = useRef(false);
  const pendingReloadRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const applyBoard = useCallback((next: SecretSantaBoardState) => {
    setBoard((prev) =>
      JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
    );
  }, []);

  const reload = useCallback(async () => {
    if (!enabled) return;
    if (reloadBusyRef.current) {
      pendingReloadRef.current = true;
      return;
    }
    reloadBusyRef.current = true;
    try {
      applyBoard(await fetchSecretSantaBoard());
    } catch (e) {
      console.error(e);
    } finally {
      reloadBusyRef.current = false;
      if (pendingReloadRef.current) {
        pendingReloadRef.current = false;
        void reload();
      }
    }
  }, [applyBoard, enabled]);

  useEffect(() => {
    if (!enabled) return;
    void reload();
  }, [enabled, reload]);

  useEffect(() => {
    if (!enabled) return;

    const unsubLive = subscribeReceptionLive((change) => {
      if (change.kind === "secret-santa") {
        applyBoard(change.board);
        return;
      }
      if (change.kind === "ramp") {
        const nested = boardFromRamp(change.occupancy);
        if (nested) applyBoard(nested);
      }
    });

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    const scheduleReload = () => {
      if (debounceTimer != null) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        void reload();
      }, RELOAD_DEBOUNCE_MS);
    };

    const unsubscribe = subscribeRampOccupancy(scheduleReload);
    const poll = window.setInterval(() => {
      void reload();
    }, POLL_MS);

    return () => {
      if (debounceTimer != null) clearTimeout(debounceTimer);
      window.clearInterval(poll);
      unsubLive();
      unsubscribe();
    };
  }, [applyBoard, enabled, reload]);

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
