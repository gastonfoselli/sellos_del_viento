import { describe, expect, it } from "vitest";
import {
  parseRendererPreference,
  rendererPreferenceLabel,
} from "./renderer-mode";

describe("parseRendererPreference", () => {
  it("usa selección automática por defecto", () => {
    expect(parseRendererPreference("")).toBe("auto");
    expect(parseRendererPreference("?renderer=webgpu")).toBe("auto");
    expect(parseRendererPreference("?renderer=desconocido")).toBe("auto");
  });

  it("reconoce WebGL 2 forzado sin importar otros parámetros", () => {
    expect(parseRendererPreference("?renderer=webgl")).toBe("webgl");
    expect(parseRendererPreference("?debug=1&renderer=webgl")).toBe("webgl");
  });
});

describe("rendererPreferenceLabel", () => {
  it("devuelve etiquetas comprensibles para el HUD", () => {
    expect(rendererPreferenceLabel("auto")).toBe("WebGPU preferido");
    expect(rendererPreferenceLabel("webgl")).toBe("WebGL 2 forzado");
  });
});

