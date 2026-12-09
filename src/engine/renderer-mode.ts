export type RendererPreference = "auto" | "webgl";
export type ActiveRendererBackend = "WebGPU" | "WebGL 2";

export function parseRendererPreference(search: string): RendererPreference {
  const requestedMode = new URLSearchParams(search).get("renderer");
  return requestedMode === "webgl" ? "webgl" : "auto";
}

export function rendererPreferenceLabel(preference: RendererPreference): string {
  return preference === "webgl" ? "WebGL 2 forzado" : "WebGPU preferido";
}

