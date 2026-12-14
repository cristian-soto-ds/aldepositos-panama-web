import {
  applyInventariadoresRoster,
  mergeInventariadorRoster,
  SEED_INVENTARIADORES,
  userIdFromProfileRow,
  type InventariadorProfileSource,
} from "@/lib/inventariadoresRoster";
import {
  normalizarFilaPerfil,
  PERFILES_TABLE,
  PROFILES_TABLE_EN,
} from "@/lib/perfiles";
import { supabase } from "@/lib/supabase";

const TABLES = [PERFILES_TABLE, PROFILES_TABLE_EN] as const;
const POLL_MS = 20_000;

let started = false;
let refreshTimer: number | null = null;
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let refreshChain: Promise<void> = Promise.resolve();

function sourceFromRow(row: Record<string, unknown>): InventariadorProfileSource | null {
  const perfil = normalizarFilaPerfil(row);
  if (perfil.rol !== "inventariador") return null;
  const name =
    perfil.nombreCompleto.trim() ||
    perfil.nombreUsuario.trim() ||
    perfil.correoPerfil.trim();
  if (!name) return null;
  return {
    userId: userIdFromProfileRow(row),
    name,
    email: perfil.correoPerfil.trim().toLowerCase(),
    username: perfil.nombreUsuario.trim(),
  };
}

/** Lee perfiles con rol inventariador y los suma al roster (teclado + ranking). */
export async function refreshInventariadoresFromSupabase(): Promise<void> {
  const rows: Record<string, unknown>[] = [];
  let anyTableOk = false;

  for (const table of TABLES) {
    const { data, error } = await supabase.from(table).select("*");
    if (error) {
      console.warn(`[inventariadores] ${table}:`, error.message);
      continue;
    }
    anyTableOk = true;
    if (!Array.isArray(data)) continue;
    for (const row of data) {
      if (row && typeof row === "object") rows.push(row as Record<string, unknown>);
    }
  }

  if (!anyTableOk) return;

  const sources: InventariadorProfileSource[] = [];
  for (const row of rows) {
    const source = sourceFromRow(row);
    if (source) sources.push(source);
  }

  applyInventariadoresRoster(mergeInventariadorRoster(SEED_INVENTARIADORES, sources));
}

function scheduleRefresh() {
  refreshChain = refreshChain
    .catch(() => undefined)
    .then(() => refreshInventariadoresFromSupabase())
    .catch((error) => {
      console.warn("[inventariadores] no se pudo actualizar el roster", error);
    });
}

/** Carga inicial, sondeo y realtime mientras el panel está abierto. */
export function startInventariadoresRosterSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  scheduleRefresh();

  try {
    realtimeChannel = supabase
      .channel("inventariadores-roster")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: PERFILES_TABLE },
        () => scheduleRefresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: PROFILES_TABLE_EN },
        () => scheduleRefresh(),
      )
      .subscribe();
  } catch (error) {
    console.warn("[inventariadores] sin realtime de perfiles", error);
    realtimeChannel = null;
  }

  refreshTimer = window.setInterval(() => scheduleRefresh(), POLL_MS);
}

export function stopInventariadoresRosterSyncForTests(): void {
  started = false;
  if (refreshTimer != null) {
    window.clearInterval(refreshTimer);
    refreshTimer = null;
  }
  if (realtimeChannel) {
    void supabase.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}
