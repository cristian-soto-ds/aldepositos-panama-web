/**
 * Lista de deseos del amigo secreto (cartel de recepción).
 * Origen: «Amigo Secreto - Listado completo.html».
 * La pantalla de camiones lo muestra en páginas de 9, con letra grande.
 */

export const SECRET_SANTA_META_ID = "meta-secret-santa";

export const SECRET_SANTA_STORAGE_KEY = "aldepositos-secret-santa-v1";

/** Cada página del cartel se queda el tiempo suficiente para leerla de lejos. */
export const SECRET_SANTA_PAGE_MS = 45_000;

/** Personas por página. Menos tarjetas = letras más grandes en la TV. */
export const SECRET_SANTA_PAGE_SIZE = 9;

export const SECRET_SANTA_COPY = {
  buttonTitle: "Amigo secreto",
  buttonHint: "Se muestra en la pantalla de camiones",
  buttonActive: "En pantalla",
  hideHint: "Tocá para quitarlo de la pantalla",
  overline: "Lista de deseos",
  title: "Amigo",
  titleEm: "Secreto",
} as const;

export type SecretSantaPerson = {
  name: string;
  wish: string;
  likes: string | null;
  shoes: string;
  sweater: string;
  pants: string;
};

export type SecretSantaBoardState = {
  startedAt: string | null;
  until: string | null;
};

export const SECRET_SANTA_PEOPLE: SecretSantaPerson[] = [
  { name: "Agustin Gonzalez", wish: "Suéter, pantalón o zapatillas.", likes: null, shoes: "45", sweater: "L", pants: "36" },
  { name: "Alvaro Ayarza", wish: "«Suerte», pantalón u otras cosas. También le gustaría una invitación a tomar un batido.", likes: "Ver juegos de fútbol.", shoes: "10", sweater: "XL", pants: "38 o 49" },
  { name: "Avigail Villarreta", wish: "Perfume, gorra o suéter.", likes: null, shoes: "38", sweater: "M", pants: "32" },
  { name: "Carlos Barrios", wish: "Perfume, ropa o un reloj.", likes: "Videojuegos y jugar fútbol.", shoes: "11", sweater: "L", pants: "36" },
  { name: "Claudio Gutierrez", wish: "Zapatillas o ropa.", likes: null, shoes: "40", sweater: "M", pants: "32" },
  { name: "Cristian Soto", wish: "El juego ARK: Survival Ascended o shorts deportivos.", likes: "Bote dragón y juegos.", shoes: "No", sweater: "M", pants: "S" },
  { name: "Dalvis Amor", wish: "Maquillaje, ropa o perfume.", likes: "Pasar tiempo en familia.", shoes: "36-37", sweater: "M", pants: "13" },
  { name: "Diego Rojas", wish: "Una Otawa y un montacargas. Puede ser usado.", likes: null, shoes: "—", sweater: "—", pants: "—" },
  { name: "Elias Hidalgo", wish: "Billetes de $100, carros o un iPhone 18 Pro Max.", likes: "Dinero.", shoes: "No", sweater: "No", pants: "No" },
  { name: "Evidelia Dominguez", wish: "Perfume, lazos o accesorios.", likes: "Música.", shoes: "36", sweater: "L", pants: "Por confirmar" },
  { name: "Hilario Hurtado", wish: "Perfume, suéteres o pantalones.", likes: "Carros y videojuegos.", shoes: "43", sweater: "L", pants: "34" },
  { name: "Ivan Murillo", wish: "Gorra de malla sencilla, negra o blanca (puede ser New Era), perfume o suéter básico negro o blanco.", likes: "Fútbol y ropa negra o blanca.", shoes: "7.8", sweater: "L", pants: "34" },
  { name: "Jahir Jimenez", wish: "Un reloj.", likes: "Perfumes.", shoes: "41", sweater: "M", pants: "30 32" },
  { name: "Joel Gomez", wish: "Biblia de estudio, perfume, zapatillas o suéter.", likes: null, shoes: "40", sweater: "S", pants: "30" },
  { name: "Kathyana Diaz", wish: "Accesorios, zapatos, ropa o perfume Fakhar Rose de Lattafa.", likes: "Hablar.", shoes: "37", sweater: "L", pants: "13" },
  { name: "Katia Camarena", wish: "Un libro a elegir entre «El arte de perdonar», «Lo que Dios escribió de ti», «La historia dentro de ti» y «Piense y hágase rico».", likes: "Leer.", shoes: "No", sweater: "No", pants: "No" },
  { name: "Lissette Cedeño", wish: "Un perfume, cremas y splash de Bath & Body, o una pijamada.", likes: "Leer anime y oler rico.", shoes: "36", sweater: "XL", pants: "XL" },
  { name: "Marta Hurtado", wish: "Ropa para hacer ejercicio.", likes: "Deportes.", shoes: "No", sweater: "S", pants: "S" },
  { name: "Mercedes Cano", wish: "Perfume, asesoría, una prenda de vestir o un accesorio.", likes: "Escuchar música.", shoes: "36", sweater: "L", pants: "15/16" },
  { name: "Milanys Hidalgo", wish: "Maquillaje o algo de Harry Potter.", likes: "Maquillaje y Harry Potter.", shoes: "39", sweater: "Ropa no", pants: "Ropa no" },
  { name: "Nestor Ariza", wish: "Zapatillas negras, perfume o reloj.", likes: "Fútbol y perfumes.", shoes: "44", sweater: "L", pants: "32" },
  { name: "Olga Hurtado", wish: "«Todo me gusta».", likes: null, shoes: "No", sweater: "No", pants: "No" },
  { name: "Ruben Murillo", wish: "Perfume.", likes: "Asados y tiempo en familia.", shoes: "37", sweater: "M", pants: "32" },
  { name: "Sharay Hernandez", wish: "Ropa y accesorios. Le gustaría un regalo elegido con creatividad.", likes: "Perfumes que no sean dulces, productos coreanos de limpieza facial y accesorios.", shoes: "39", sweater: "L", pants: "13-14" },
  { name: "Tayra Ruiz", wish: "Perfumes, cremas o splash. También rines de fábrica para un Kia Rio, con factura.", likes: "Gimnasio.", shoes: "39", sweater: "XL", pants: "17" },
  { name: "Yamailey Laurei", wish: "Perfume, splash y crema de Bath & Body.", likes: null, shoes: "No", sweater: "XL", pants: "No" },
  { name: "Yuriel Rios", wish: "Perfume de Paris Hilton o ropa.", likes: "OKS", shoes: "39", sweater: "XL", pants: "No" },
];

/** Tiempo total en la TV: una vuelta completa, página por página. */
export const SECRET_SANTA_SHOW_MS =
  SECRET_SANTA_PAGE_MS *
  Math.ceil(SECRET_SANTA_PEOPLE.length / SECRET_SANTA_PAGE_SIZE);

export function secretSantaPages(): SecretSantaPerson[][] {
  const pages: SecretSantaPerson[][] = [];
  for (let i = 0; i < SECRET_SANTA_PEOPLE.length; i += SECRET_SANTA_PAGE_SIZE) {
    pages.push(SECRET_SANTA_PEOPLE.slice(i, i + SECRET_SANTA_PAGE_SIZE));
  }
  return pages;
}

export function emptySecretSantaBoard(): SecretSantaBoardState {
  return { startedAt: null, until: null };
}

function secretSantaUntilMs(state: SecretSantaBoardState | null | undefined): number {
  const until = Date.parse(state?.until ?? "");
  return Number.isFinite(until) ? until : 0;
}

/** Si dos fuentes discrepan, se queda la que termina más tarde. */
export function preferSecretSantaBoard(
  a: SecretSantaBoardState | null | undefined,
  b: SecretSantaBoardState | null | undefined,
): SecretSantaBoardState {
  const left = a && isSecretSantaBoardState(a) ? a : emptySecretSantaBoard();
  const right = b && isSecretSantaBoardState(b) ? b : emptySecretSantaBoard();
  return secretSantaUntilMs(left) >= secretSantaUntilMs(right) ? left : right;
}

export function isSecretSantaBoardState(value: unknown): value is SecretSantaBoardState {
  if (!value || typeof value !== "object") return false;
  const v = value as SecretSantaBoardState;
  const ok = (x: unknown) => x === null || typeof x === "string";
  return ok(v.startedAt) && ok(v.until);
}

export function secretSantaIsActive(
  state: SecretSantaBoardState | null | undefined,
  now = Date.now(),
): boolean {
  if (!state?.until || !state.startedAt) return false;
  const until = Date.parse(state.until);
  return Number.isFinite(until) && until > now;
}

export function secretSantaPageIndex(
  state: SecretSantaBoardState,
  now = Date.now(),
): number {
  const pages = Math.max(1, secretSantaPages().length);
  const started = Date.parse(state.startedAt ?? "");
  if (!Number.isFinite(started)) return 0;
  const elapsed = Math.max(0, now - started);
  return Math.floor(elapsed / SECRET_SANTA_PAGE_MS) % pages;
}

export function formatSecretSantaSize(value: string): string {
  if (value === "Ropa no") return "No";
  return value;
}
