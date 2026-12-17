"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeReceptionLive } from "@/lib/receptionLogistics/receptionLiveSync";
import {
  fetchRampOccupancy,
  subscribeRampOccupancy,
} from "@/lib/receptionLogistics/rampOccupancyRepository";
import { toggleSecretSantaBoard } from "@/lib/receptionLogistics/secretSantaRepository";
import {
  emptySecretSantaBoard,
  isSecretSantaBoardState,
  secretSantaIsActive,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";
import type { RampOccupancyState } from "@/lib/receptionLogistics/rampOccupancy";

const RELOAD_DEBOUNCE_MS = 900;

function boardFromRamp(state: RampOccupancyState | null | undefined): SecretSantaBoardState {
  const board = state?.secretSanta;
  return board && isSecretSantaBoardState(board) ? board : emptySecretSantaBoard();
}

export function useSecretSantaBoard(enabled = true) {
  const [board, setBoard] = useState<SecretSantaBoardState | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const reloadBusyRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const applyRamp = useCallback((state: RampOccupancyState | null | undefined) => {
    const next = boardFromRamp(state);
    setBoard((prev) =>
      JSON.stringify(prev) === JSON.stringify(next) ? prev : next,
    );
  }, []);

  const reload = useCallback(async () => {
    if (!enabled || reloadBusyRef.current) return;
    reloadBusyRef.current = true;
    try {
      applyRamp(await fetchRampOccupancy());
    } catch (e) {
      console.error(e);
    } finally {
      reloadBusyRef.current = false;
    }
  }, [applyRamp, enabled]);

  useEffect(() => {
    if (!enabled) return;
    void reload();
  }, [enabled, reload]);

  useEffect(() => {
    if (!enabled) return;

    const unsubLive = subscribeReceptionLive((change) => {
      if (change.kind === "ramp") applyRamp(change.occupancy);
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
    return () => {
      if (debounceTimer != null) clearTimeout(debounceTimer);
      unsubLive();
      unsubscribe();
    };
  }, [applyRamp, enabled, reload]);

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
