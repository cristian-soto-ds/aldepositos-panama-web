/**
 * Sync instantánea entre operador / TV / otras pestañas.
 * Broadcast (~50–150 ms) + parches de postgres_changes.
 */

import type { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { RECEPTION_TABLE } from "@/lib/receptionLogistics/config";
import { RAMP_OCCUPANCY_META_ID } from "@/lib/receptionLogistics/rampOccupancy";
import type { ReceptionTruck } from "@/lib/receptionLogistics/types";
import type { RampOccupancyState } from "@/lib/receptionLogistics/rampOccupancy";
import {
  isSecretSantaBoardState,
  SECRET_SANTA_META_ID,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";

export const RECEPTION_LIVE_CHANNEL = "aldepositos-reception-live-v1";

export type ReceptionTruckLiveChange = {
  kind: "truck";
  eventType: "INSERT" | "UPDATE" | "DELETE";
  id: string;
  truck: ReceptionTruck | null;
  at: number;
  /** broadcast = aviso al soltar; postgres = fila ya escrita en la tabla. */
  source?: "broadcast" | "postgres";
};

export type ReceptionRampLiveChange = {
  kind: "ramp";
  occupancy: RampOccupancyState;
  at: number;
};

export type ReceptionSecretSantaLiveChange = {
  kind: "secret-santa";
  board: SecretSantaBoardState;
  at: number;
};

export type ReceptionLiveChange =
  | ReceptionTruckLiveChange
  | ReceptionRampLiveChange
  | ReceptionSecretSantaLiveChange;

type LiveListener = (change: ReceptionLiveChange) => void;

const listeners = new Set<LiveListener>();
let channel: RealtimeChannel | null = null;
let subscribePromise: Promise<void> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

function dropChannel(ch: RealtimeChannel) {
  if (channel !== ch) return;
  channel = null;
  subscribePromise = null;
  void supabase.removeChannel(ch);
}

function scheduleChannelRetry() {
  if (retryTimer != null || listeners.size === 0) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (listeners.size > 0) void ensureChannel();
  }, 1500);
}

function isTruck(value: unknown): value is ReceptionTruck {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "plate" in value &&
    "status" in value
  );
}

function isRampOccupancyState(value: unknown): value is RampOccupancyState {
  if (!value || typeof value !== "object") return false;
  const v = value as RampOccupancyState;
  return (
    typeof v.RAMPA_1 === "object" &&
    typeof v.RAMPA_2 === "object" &&
    typeof v.updatedAt === "string"
  );
}

function rowPayload(row: Record<string, unknown> | null | undefined): unknown {
  if (!row) return null;
  return row.payload ?? null;
}

function rowId(row: Record<string, unknown> | null | undefined): string | null {
  if (!row || typeof row.id !== "string") return null;
  return row.id;
}

export function parseReceptionPostgresChange(
  payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
): ReceptionLiveChange | null {
  const eventType = payload.eventType as "INSERT" | "UPDATE" | "DELETE";
  const newRow = payload.new as Record<string, unknown> | undefined;
  const oldRow = payload.old as Record<string, unknown> | undefined;
  const id = rowId(newRow) ?? rowId(oldRow);
  if (!id) return null;

  if (id === RAMP_OCCUPANCY_META_ID) {
    if (eventType === "DELETE") return null;
    const occ = rowPayload(newRow);
    if (!isRampOccupancyState(occ)) return null;
    return { kind: "ramp", occupancy: occ, at: Date.now() };
  }

  if (id === SECRET_SANTA_META_ID) {
    if (eventType === "DELETE") return null;
    const board = rowPayload(newRow);
    if (!isSecretSantaBoardState(board)) return null;
    return { kind: "secret-santa", board, at: Date.now() };
  }

  if (eventType === "DELETE") {
    return {
      kind: "truck",
      eventType: "DELETE",
      id,
      truck: null,
      at: Date.now(),
      source: "postgres",
    };
  }

  const truckPayload = rowPayload(newRow);
  if (!isTruck(truckPayload)) return null;
  return {
    kind: "truck",
    eventType,
    id,
    truck: truckPayload,
    at: Date.now(),
    source: "postgres",
  };
}

function emit(change: ReceptionLiveChange) {
  for (const fn of listeners) fn(change);
}

function ensureChannel(): Promise<void> {
  if (subscribePromise) return subscribePromise;
  subscribePromise = new Promise((resolve) => {
    const ch = supabase.channel(RECEPTION_LIVE_CHANNEL, {
      config: { broadcast: { self: false } },
    });

    ch.on("broadcast", { event: "reception" }, ({ payload }) => {
      const change = payload as ReceptionLiveChange;
      if (!change?.kind) return;
      emit(change);
    });

    ch.on(
      "postgres_changes",
      { event: "*", schema: "public", table: RECEPTION_TABLE },
      (payload) => {
        const change = parseReceptionPostgresChange(
          payload as RealtimePostgresChangesPayload<Record<string, unknown>>,
        );
        if (change) emit(change);
      },
    );

    ch.subscribe((status) => {
      if (status === "SUBSCRIBED") {
        resolve();
        return;
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        console.warn(`[reception-live] Realtime ${status}`);
        dropChannel(ch);
        scheduleChannelRetry();
        resolve();
      }
    });
    channel = ch;
  });
  return subscribePromise;
}

export function subscribeReceptionLive(listener: LiveListener): () => void {
  listeners.add(listener);
  void ensureChannel();
  return () => {
    listeners.delete(listener);
  };
}

export function publishReceptionTruckLive(
  eventType: "INSERT" | "UPDATE" | "DELETE",
  id: string,
  truck: ReceptionTruck | null,
): void {
  const change: ReceptionTruckLiveChange = {
    kind: "truck",
    eventType,
    id,
    truck,
    at: Date.now(),
    source: "broadcast",
  };
  // Eco local inmediato (otras vistas en la misma pestaña / mismo JS).
  emit(change);
  void ensureChannel().then(() => {
    void channel?.send({
      type: "broadcast",
      event: "reception",
      payload: change,
    });
  });
}

export function publishSecretSantaLive(board: SecretSantaBoardState): void {
  const change: ReceptionSecretSantaLiveChange = {
    kind: "secret-santa",
    board,
    at: Date.now(),
  };
  emit(change);
  void ensureChannel().then(() => {
    void channel?.send({
      type: "broadcast",
      event: "reception",
      payload: change,
    });
  });
}

export function publishRampOccupancyLive(occupancy: RampOccupancyState): void {
  const change: ReceptionRampLiveChange = {
    kind: "ramp",
    occupancy,
    at: Date.now(),
  };
  emit(change);
  void ensureChannel().then(() => {
    void channel?.send({
      type: "broadcast",
      event: "reception",
      payload: change,
    });
  });
}

export function applyTruckLiveChange(
  trucks: ReceptionTruck[],
  change: ReceptionTruckLiveChange,
): ReceptionTruck[] {
  if (change.eventType === "DELETE" || !change.truck) {
    const next = trucks.filter((t) => t.id !== change.id);
    return next.length === trucks.length ? trucks : next;
  }

  const idx = trucks.findIndex((t) => t.id === change.id);
  if (idx < 0) return [...trucks, change.truck];

  const prev = trucks[idx]!;
  // Evitar eco atrasado: no sobrescribir con versión más vieja.
  if (
    prev.updatedAt &&
    change.truck.updatedAt &&
    prev.updatedAt > change.truck.updatedAt
  ) {
    return trucks;
  }
  if (JSON.stringify(prev) === JSON.stringify(change.truck)) return trucks;
  const next = [...trucks];
  next[idx] = change.truck;
  return next;
}

function truckUpdatedMs(truck: ReceptionTruck): number {
  const ms = Date.parse(truck.updatedAt ?? "");
  return Number.isFinite(ms) ? ms : 0;
}

function boardFieldsMatch(a: ReceptionTruck, b: ReceptionTruck): boolean {
  return (
    a.status === b.status &&
    a.sortOrder === b.sortOrder &&
    (a.expectedBultos ?? null) === (b.expectedBultos ?? null) &&
    (a.receivedBultos ?? null) === (b.receivedBultos ?? null) &&
    (a.warehouseReceiptNumber ?? "") === (b.warehouseReceiptNumber ?? "") &&
    (a.provider ?? "") === (b.provider ?? "") &&
    (a.plate ?? "") === (b.plate ?? "") &&
    (a.orderNumeros ?? []).join(",") === (b.orderNumeros ?? []).join(",") &&
    (a.rampAssignedAt ?? "") === (b.rampAssignedAt ?? "") &&
    (a.priority === true) === (b.priority === true)
  );
}

/**
 * Un refetch puede traer la columna anterior mientras las OR todavía no
 * alcanzan el movimiento. La copia en pantalla, si es más nueva, se queda.
 * Si el tablero se ve igual, se conserva la misma referencia para que la TV
 * no se repinte.
 */
export function reconcileReceptionBoard(
  prev: ReceptionTruck[],
  incoming: ReceptionTruck[],
): ReceptionTruck[] {
  if (prev.length === 0) return incoming;
  const prevById = new Map(prev.map((truck) => [truck.id, truck]));
  const incomingIds = new Set<string>();
  const next: ReceptionTruck[] = [];

  for (const truck of incoming) {
    incomingIds.add(truck.id);
    const old = prevById.get(truck.id);
    if (!old) {
      next.push(truck);
      continue;
    }
    if (truckUpdatedMs(old) > truckUpdatedMs(truck) || boardFieldsMatch(old, truck)) {
      next.push(old);
      continue;
    }
    next.push(truck);
  }

  let incomingMax = 0;
  for (const truck of incoming) {
    incomingMax = Math.max(incomingMax, truckUpdatedMs(truck));
  }
  for (const old of prev) {
    if (incomingIds.has(old.id)) continue;
    if (truckUpdatedMs(old) > incomingMax) next.push(old);
  }

  return next;
}
