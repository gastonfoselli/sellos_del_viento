import { describe, expect, it } from "vitest";
import { GestureStabilityFilter } from "./stability-filter";

describe("GestureStabilityFilter", () => {
  it("acepta un sello después de 200 ms sobre el umbral", () => {
    const filter = new GestureStabilityFilter();
    expect(filter.update({ label: "tigre", confidence: 0.9 }, 0)).toBeUndefined();
    expect(filter.update({ label: "tigre", confidence: 0.91 }, 199)).toBeUndefined();
    expect(filter.update({ label: "tigre", confidence: 0.92 }, 200)).toMatchObject({
      sealId: "tigre",
      stabilityMs: 200,
    });
  });

  it("no repite el mismo sello mientras siga sostenido", () => {
    const filter = new GestureStabilityFilter();
    filter.update({ label: "perro", confidence: 0.9 }, 0);
    expect(filter.update({ label: "perro", confidence: 0.9 }, 210)).toBeDefined();
    expect(filter.update({ label: "perro", confidence: 0.95 }, 500)).toBeUndefined();
  });

  it("tolera una pérdida breve de detección", () => {
    const filter = new GestureStabilityFilter();
    filter.update({ label: "pajaro", confidence: 0.9 }, 0);
    filter.update(undefined, 80);
    expect(filter.update({ label: "pajaro", confidence: 0.9 }, 210)).toMatchObject({
      sealId: "pajaro",
    });
  });

  it("reinicia el candidato después de una pérdida larga", () => {
    const filter = new GestureStabilityFilter();
    filter.update({ label: "carnero", confidence: 0.9 }, 0);
    filter.update(undefined, 150);
    expect(filter.update({ label: "carnero", confidence: 0.9 }, 220)).toBeUndefined();
    expect(filter.update({ label: "carnero", confidence: 0.9 }, 420)).toBeDefined();
  });

  it("rechaza el umbral exacto de 0,85", () => {
    const filter = new GestureStabilityFilter();
    filter.update({ label: "serpiente", confidence: 0.85 }, 0);
    expect(
      filter.update({ label: "serpiente", confidence: 0.85 }, 300),
    ).toBeUndefined();
  });
});
