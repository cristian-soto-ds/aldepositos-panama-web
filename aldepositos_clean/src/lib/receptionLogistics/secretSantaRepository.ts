import {
  fetchRampOccupancy,
  saveRampOccupancy,
} from "@/lib/receptionLogistics/rampOccupancyRepository";
import {
  emptySecretSantaBoard,
  SECRET_SANTA_SHOW_MS,
  type SecretSantaBoardState,
} from "@/lib/receptionLogistics/secretSanta";

export async function fetchSecretSantaBoard(): Promise<SecretSantaBoardState> {
  const ramp = await fetchRampOccupancy();
  return ramp.secretSanta ?? emptySecretSantaBoard();
}

export async function saveSecretSantaBoard(
  state: SecretSantaBoardState,
): Promise<void> {
  const ramp = await fetchRampOccupancy();
  await saveRampOccupancy({
    ...ramp,
    secretSanta: state,
    updatedAt: new Date().toISOString(),
  });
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
