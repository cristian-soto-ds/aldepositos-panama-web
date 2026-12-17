import { supabase } from "@/lib/supabase";
import { RECEPTION_TABLE } from "@/lib/receptionLogistics/config";
import {
  fetchRampOccupancy,
  saveRampOccupancy,
} from "@/lib/receptionLogistics/rampOccupancyRepository";
import { publishSecretSantaLive } from "@/lib/receptionLogistics/receptionLiveSync";
import {
  emptySecretSantaBoard,
  isSecretSantaBoardState,
  preferSecretSantaBoard,
  SECRET_SANTA_META_ID,
  SECRET_SANTA_SHOW_MS,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";

async function fetchSecretSantaMetaRow(): Promise<SecretSantaBoardState> {
  try {
    const { data, error } = await supabase
      .from(RECEPTION_TABLE)
      .select("payload")
      .eq("id", SECRET_SANTA_META_ID)
      .maybeSingle();
    if (error) throw error;
    const payload = (data as { payload?: unknown } | null)?.payload;
    if (isSecretSantaBoardState(payload)) return payload;
  } catch (e) {
    console.warn("[secret-santa] No se pudo leer el cartel.", e);
  }
  return emptySecretSantaBoard();
}

/**
 * Lee el cartel por las dos vías que ya usan las pantallas:
 * la fila propia y el mismo registro de las rampas.
 */
export async function fetchSecretSantaBoard(): Promise<SecretSantaBoardState> {
  const [meta, ramp] = await Promise.all([
    fetchSecretSantaMetaRow(),
    fetchRampOccupancy()
      .then((state) => state.secretSanta ?? emptySecretSantaBoard())
      .catch(() => emptySecretSantaBoard()),
  ]);
  return preferSecretSantaBoard(meta, ramp);
}

export async function saveSecretSantaBoard(
  state: SecretSantaBoardState,
): Promise<void> {
  const ramp = await fetchRampOccupancy();
  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from(RECEPTION_TABLE).upsert({
    id: SECRET_SANTA_META_ID,
    payload: state,
    updated_at: updatedAt,
  });
  if (error) {
    throw new Error(
      error.message ||
        "No se pudo publicar el amigo secreto. ¿La pantalla de camiones está conectada?",
    );
  }
  await saveRampOccupancy({
    ...ramp,
    secretSanta: state,
    updatedAt,
  });
  publishSecretSantaLive(state);
}

/** Enciende el cartel por un ciclo, o lo apaga si ya está en pantalla. */
export async function toggleSecretSantaBoard(
  currentlyActive: boolean,
): Promise<SecretSantaBoardState> {
  const now = new Date();
  const next: SecretSantaBoardState = currentlyActive
    ? emptySecretSantaBoard()
    : {
        startedAt: now.toISOString(),
        until: new Date(now.getTime() + SECRET_SANTA_SHOW_MS).toISOString(),
      };
  await saveSecretSantaBoard(next);
  return next;
}
