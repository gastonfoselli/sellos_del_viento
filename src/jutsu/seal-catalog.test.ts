import { describe, expect, it } from "vitest";
import { getSealDefinition, sealDefinitions, sealIds } from "./seal-catalog";

describe("catálogo de sellos", () => {
  it("define los seis sellos con teclas únicas", () => {
    expect(sealDefinitions).toHaveLength(6);
    expect(new Set(sealDefinitions.map(({ id }) => id))).toEqual(
      new Set(sealIds),
    );
    expect(new Set(sealDefinitions.map(({ key }) => key)).size).toBe(6);
  });

  it("permite buscar una definición por identificador", () => {
    expect(getSealDefinition("pajaro")).toMatchObject({
      name: "Pájaro",
      key: "4",
    });
  });
});
