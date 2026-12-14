export type InventariadorEntry = {
  id: string;
  name: string;
  aliases: string[];
  /** Correo del perfil en Supabase, si existe. */
  email?: string;
};

export type InventariadorProfileSource = {
  userId: string;
  name: string;
  email: string;
  username: string;
};

/** Roster histórico. Se conserva aunque el perfil aún no tenga rol en Supabase. */
export const SEED_INVENTARIADORES: InventariadorEntry[] = [
  {
    id: "jahir",
    name: "Jahir Jimenez",
    aliases: ["jahir jimenez", "jahir jiménez", "jahir"],
  },
  {
    id: "claudio",
    name: "Claudio Guitierrez",
    aliases: [
      "claudio guitierrez",
      "claudio gutierrez",
      "claudio gutiérrez",
      "claudio",
    ],
  },
  {
    id: "raul",
    name: "Raul Lezcano",
    aliases: ["raul lezcano", "raúl lezcano", "raul"],
  },
];

function cloneEntry(entry: InventariadorEntry): InventariadorEntry {
  return {
    id: entry.id,
    name: entry.name,
    aliases: [...entry.aliases],
    ...(entry.email ? { email: entry.email } : {}),
  };
}

/** Lista viva: el seed más los inventariadores cargados desde Supabase. */
export const INVENTARIADORES: InventariadorEntry[] = SEED_INVENTARIADORES.map(cloneEntry);

let lookup = new Map<string, string>();
const listeners = new Set<(entries: InventariadorEntry[]) => void>();

function stripAccents(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "");
}

export function normalizeInventariadorKey(value: string): string {
  return stripAccents(String(value ?? "").trim().toLowerCase()).replace(/\s+/g, " ");
}

function buildLookup(entries: InventariadorEntry[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of entries) {
    map.set(normalizeInventariadorKey(entry.name), entry.id);
    map.set(entry.id, entry.id);
    if (entry.email) map.set(normalizeInventariadorKey(entry.email), entry.id);
    for (const alias of entry.aliases) {
      map.set(normalizeInventariadorKey(alias), entry.id);
    }
  }
  return map;
}

function lookupCandidate(
  entries: InventariadorEntry[],
  map: Map<string, string>,
  raw: string | null | undefined,
): string | null {
  const key = normalizeInventariadorKey(raw ?? "");
  if (!key) return null;
  if (map.has(key)) return map.get(key)!;

  const local = key.includes("@") ? key.split("@")[0]! : key;
  if (map.has(local)) return map.get(local)!;

  for (const entry of entries) {
    const candidates = [entry.name, entry.id, entry.email ?? "", ...entry.aliases].map(
      normalizeInventariadorKey,
    );
    for (const c of candidates) {
      if (!c) continue;
      if (local === c || local.startsWith(`${c} `) || c.startsWith(`${local} `)) {
        return entry.id;
      }
      if (local.includes(c) || c.includes(local)) {
        if (Math.min(local.length, c.length) >= 4 || local === c) return entry.id;
      }
    }
  }

  return null;
}

function resolveIn(
  entries: InventariadorEntry[],
  map: Map<string, string>,
  displayName: string | null | undefined,
  email?: string | null,
): string | null {
  return (
    lookupCandidate(entries, map, displayName) ??
    lookupCandidate(entries, map, email) ??
    null
  );
}

lookup = buildLookup(INVENTARIADORES);

function notify() {
  const snapshot = INVENTARIADORES.map(cloneEntry);
  for (const listener of listeners) listener(snapshot);
}

function sameRoster(a: InventariadorEntry[], b: InventariadorEntry[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((entry, index) => {
    const other = b[index]!;
    return (
      entry.id === other.id &&
      entry.name === other.name &&
      (entry.email ?? "") === (other.email ?? "") &&
      entry.aliases.join("\0") === other.aliases.join("\0")
    );
  });
}

export function getInventariadores(): InventariadorEntry[] {
  return INVENTARIADORES.map(cloneEntry);
}

export function subscribeInventariadores(
  listener: (entries: InventariadorEntry[]) => void,
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reemplaza el roster activo (seed + perfiles). No notifica si no cambió. */
export function applyInventariadoresRoster(entries: InventariadorEntry[]): void {
  const next = entries.map(cloneEntry);
  if (sameRoster(INVENTARIADORES, next)) {
    lookup = buildLookup(INVENTARIADORES);
    return;
  }
  INVENTARIADORES.splice(0, INVENTARIADORES.length, ...next);
  lookup = buildLookup(INVENTARIADORES);
  notify();
}

export function resetInventariadoresRoster(): void {
  applyInventariadoresRoster(SEED_INVENTARIADORES.map(cloneEntry));
}

function pushAlias(aliases: string[], value: string) {
  const trimmed = value.trim();
  if (!trimmed) return;
  const key = normalizeInventariadorKey(trimmed);
  if (!key) return;
  if (aliases.some((alias) => normalizeInventariadorKey(alias) === key)) return;
  aliases.push(trimmed);
}

function resolveSeedId(
  seedLookup: Map<string, string>,
  source: InventariadorProfileSource,
): string | null {
  const local = source.email.includes("@") ? source.email.split("@")[0]! : "";
  for (const candidate of [source.name, source.username, source.email, local]) {
    const key = normalizeInventariadorKey(candidate);
    if (key && seedLookup.has(key)) return seedLookup.get(key)!;
  }
  return null;
}

function addProfileAliases(entry: InventariadorEntry, source: InventariadorProfileSource) {
  pushAlias(entry.aliases, source.name);
  pushAlias(entry.aliases, source.username);
  pushAlias(entry.aliases, source.email);
  const local = source.email.includes("@") ? source.email.split("@")[0]! : "";
  pushAlias(entry.aliases, local);
  const first = source.name.split(/\s+/)[0] ?? "";
  if (first.length >= 4) pushAlias(entry.aliases, first);
  if (!entry.email && source.email) entry.email = source.email.trim().toLowerCase();
}

function slugId(name: string): string {
  const slug = normalizeInventariadorKey(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug ? `inv-${slug}` : "inv-nuevo";
}

/**
 * Une el roster fijo con perfiles `rol = inventariador`.
 * Jahir / Claudio / Raul conservan su id para el teclado y el ranking histórico.
 */
export function mergeInventariadorRoster(
  seed: InventariadorEntry[],
  profiles: InventariadorProfileSource[],
): InventariadorEntry[] {
  const base = seed.map(cloneEntry);
  const seedLookup = buildLookup(base);
  const byId = new Map(base.map((entry) => [entry.id, entry]));
  const seen = new Set<string>();

  for (const source of profiles) {
    const name = source.name.trim();
    const email = source.email.trim().toLowerCase();
    const username = source.username.trim();
    const userId = source.userId.trim();
    if (!name && !email && !username) continue;

    const dedupeKey =
      email ||
      userId ||
      normalizeInventariadorKey(name) ||
      normalizeInventariadorKey(username);
    if (!dedupeKey || seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    if (email) seen.add(email);
    if (userId) seen.add(userId);

    const profile: InventariadorProfileSource = {
      userId,
      name: name || username || email,
      email,
      username,
    };

    const seedId = resolveSeedId(seedLookup, profile);
    if (seedId && byId.has(seedId)) {
      addProfileAliases(byId.get(seedId)!, profile);
      continue;
    }

    let id = userId || slugId(profile.name);
    if (byId.has(id)) id = `user-${id}`;
    if (byId.has(id)) continue;

    const entry: InventariadorEntry = {
      id,
      name: profile.name,
      aliases: [],
      ...(email ? { email } : {}),
    };
    addProfileAliases(entry, profile);
    byId.set(id, entry);
  }

  return [...byId.values()];
}

export function userIdFromProfileRow(row: Record<string, unknown>): string {
  for (const key of ["id", "uuid", "user_id"] as const) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

/** Resuelve displayName (y opcionalmente email) al id del roster activo. */
export function resolveInventariadorId(
  displayName: string | null | undefined,
  email?: string | null,
): string | null {
  return resolveIn(INVENTARIADORES, lookup, displayName, email);
}

export function getInventariadorById(id: string): InventariadorEntry | undefined {
  return INVENTARIADORES.find((entry) => entry.id === id);
}
