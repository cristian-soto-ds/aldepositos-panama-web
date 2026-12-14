import { afterEach, describe, expect, it } from "vitest";
import { isAllowedInventoryOperator } from "@/lib/inventoryOperatorsAllowlist";
import {
  applyInventariadoresRoster,
  mergeInventariadorRoster,
  resetInventariadoresRoster,
  resolveInventariadorId,
  SEED_INVENTARIADORES,
} from "@/lib/inventariadoresRoster";
import {
  defaultInventoryControlSettings,
  operatorAllowsKeyboardMeasures,
} from "@/lib/inventoryControlSettings";

afterEach(() => {
  resetInventariadoresRoster();
});

describe("resolveInventariadorId", () => {
  it("resuelve nombre corto Claudio / Jahir / Raul", () => {
    expect(resolveInventariadorId("Claudio")).toBe("claudio");
    expect(resolveInventariadorId("Jahir")).toBe("jahir");
    expect(resolveInventariadorId("Raul")).toBe("raul");
  });

  it("resuelve variantes de apellido y email local", () => {
    expect(resolveInventariadorId("Claudio Gutierrez")).toBe("claudio");
    expect(resolveInventariadorId("Claudio Gutiérrez")).toBe("claudio");
    expect(resolveInventariadorId(null, "claudio@aldepositos.com")).toBe(
      "claudio",
    );
  });
});

describe("mergeInventariadorRoster", () => {
  const ana = {
    userId: "uuid-ana",
    name: "Ana Perez",
    email: "ana@aldepositos.com",
    username: "ana",
  };

  it("suma un inventariador nuevo y conserva el id de Jahir", () => {
    const merged = mergeInventariadorRoster(SEED_INVENTARIADORES, [
      ana,
      {
        userId: "uuid-jahir",
        name: "Jahir Jimenez",
        email: "jahir@aldepositos.com",
        username: "jahir",
      },
    ]);
    expect(merged.find((entry) => entry.name === "Ana Perez")?.id).toBe("uuid-ana");
    expect(merged.find((entry) => entry.id === "jahir")?.email).toBe(
      "jahir@aldepositos.com",
    );
    expect(merged.some((entry) => entry.id === "uuid-jahir")).toBe(false);
    expect(merged.some((entry) => entry.id === "claudio")).toBe(true);
  });

  it("no fusiona un nombre parecido con Claudio", () => {
    const merged = mergeInventariadorRoster(SEED_INVENTARIADORES, [
      {
        userId: "uuid-claudio-2",
        name: "Claudio Gomez",
        email: "claudiogomez@aldepositos.com",
        username: "claudiogomez",
      },
    ]);
    expect(merged.find((entry) => entry.name === "Claudio Gomez")?.id).toBe(
      "uuid-claudio-2",
    );
    expect(merged.filter((entry) => entry.id === "claudio")).toHaveLength(1);
  });

  it("al publicarlo, cuenta para teclado, captura y ranking", () => {
    applyInventariadoresRoster(mergeInventariadorRoster(SEED_INVENTARIADORES, [ana]));
    expect(resolveInventariadorId("Ana Perez", "ana@aldepositos.com")).toBe("uuid-ana");
    expect(isAllowedInventoryOperator("ana@aldepositos.com", "Ana Perez")).toBe(true);
    const settings = {
      ...defaultInventoryControlSettings(),
      keyboardOperatorIds: ["uuid-ana"],
      updatedAt: new Date().toISOString(),
    };
    expect(
      operatorAllowsKeyboardMeasures(settings, "ana@aldepositos.com", "Ana Perez"),
    ).toBe(true);
  });
});

describe("operatorAllowsKeyboardMeasures", () => {
  it("habilita teclado para Claudio con solo nombre corto", () => {
    const settings = {
      ...defaultInventoryControlSettings(),
      keyboardOperatorIds: ["claudio"],
      updatedAt: new Date().toISOString(),
    };
    expect(
      operatorAllowsKeyboardMeasures(settings, "claudio@x.com", "Claudio"),
    ).toBe(true);
    expect(
      operatorAllowsKeyboardMeasures(settings, "otro@x.com", "Jahir"),
    ).toBe(false);
  });
});
