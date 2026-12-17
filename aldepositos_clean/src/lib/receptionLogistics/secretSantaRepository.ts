import { supabase } from "@/lib/supabase";
import { RECEPTION_TABLE } from "@/lib/receptionLogistics/config";
import { publishSecretSantaLive } from "@/lib/receptionLogistics/receptionLiveSync";
import {
  emptySecretSantaBoard,
  isSecretSantaBoardState,
  SECRET_SANTA_META_ID,
  SECRET_SANTA_SHOW_MS,
  SECRET_SANTA_STORAGE_KEY,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";

function readLocal(): SecretSantaBoardState {
  if (typeof window === "undefined") return emptySecretSantaBoard();
  try {
    const raw = window.localStorage.getItem(SECRET_SANTA_STORAGE_KEY);
    if (!raw) return emptySecretSantaBoard();
    const parsed = JSON.parse(raw) as unknown;
    return isSecretSantaBoardState(parsed) ? parsed : emptySecretSantaBoard();
  } catch {
    return emptySecretSantaBoard();
  }
}

function writeLocal(state: SecretSantaBoardState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SECRET_SANTA_STORAGE_KEY, JSON.stringify(state));
}

export async function fetchSecretSantaBoard(): Promise<SecretSantaBoardState> {
  try {
    const { data, error } = await supabase
      .from(RECEPTION_TABLE)
      .select("payload")
      .eq("id", SECRET_SANTA_META_ID)
      .maybeSingle();
    if (error) throw error;
    const payload = (data as { payload?: unknown } | null)?.payload;
    if (isSecretSantaBoardState(payload)) {
      writeLocal(payload);
      return payload;
    }
  } catch (e) {
    console.warn("[secret-santa] No se pudo leer desde Supabase; usando copia local.", e);
  }
  const local = readLocal();
  writeLocal(local);
  return local;
}

export async function saveSecretSantaBoard(
  state: SecretSantaBoardState,
): Promise<void> {
  writeLocal(state);
  publishSecretSantaLive(state);
  const { error } = await supabase.from(RECEPTION_TABLE).upsert({
    id: SECRET_SANTA_META_ID,
    payload: state,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    throw new Error(
      error.message ||
        "No se pudo publicar el amigo secreto. ¿La pantalla de camiones está conectada?",
    );
  }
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
