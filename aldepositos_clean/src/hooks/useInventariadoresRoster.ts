"use client";

import { useEffect, useState } from "react";
import {
  getInventariadores,
  subscribeInventariadores,
  type InventariadorEntry,
} from "@/lib/inventariadoresRoster";
import { startInventariadoresRosterSync } from "@/lib/inventariadoresRosterSync";

/** Roster de inventariadores (seed + perfiles de Supabase con rol inventariador). */
export function useInventariadoresRoster(): InventariadorEntry[] {
  const [entries, setEntries] = useState<InventariadorEntry[]>(() => getInventariadores());

  useEffect(() => {
    startInventariadoresRosterSync();
    setEntries(getInventariadores());
    return subscribeInventariadores(setEntries);
  }, []);

  return entries;
}
