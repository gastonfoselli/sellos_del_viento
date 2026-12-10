import sealData from "./data/seals.json";

export const sealIds = [
  "tigre",
  "buey",
  "perro",
  "pajaro",
  "carnero",
  "serpiente",
] as const;

export type SealId = (typeof sealIds)[number];
export type GestureLabel = SealId | "none";
export const GESTURE_SCHEMA = 'separated-v2' as const;

export interface SealDefinition {
  readonly id: SealId;
  readonly name: string;
  readonly key: string;
  readonly description: string;
  readonly handCount: 1 | 2;
}

function isSealId(value: string): value is SealId {
  return sealIds.some((id) => id === value);
}

function parseSealDefinitions(value: unknown): readonly SealDefinition[] {
  if (!Array.isArray(value)) {
    throw new Error("El catálogo de sellos debe ser una lista.");
  }

  const definitions = value.map((entry, index) => {
    if (
      typeof entry !== "object" ||
      entry === null ||
      !("id" in entry) ||
      !("name" in entry) ||
      !("key" in entry) ||
      !("description" in entry) ||
      !("handCount" in entry) ||
      (entry.handCount !== 1 && entry.handCount !== 2) ||
      typeof entry.id !== "string" ||
      !isSealId(entry.id) ||
      typeof entry.name !== "string" ||
      typeof entry.key !== "string" ||
      typeof entry.description !== "string"
    ) {
      throw new Error(`La definición de sello ${index + 1} no es válida.`);
    }

    return {
      id: entry.id,
      name: entry.name,
      key: entry.key,
      description: entry.description,
      handCount: entry.handCount,
    } satisfies SealDefinition;
  });

  const ids = new Set(definitions.map(({ id }) => id));
  const keys = new Set(definitions.map(({ key }) => key));
  if (
    definitions.length !== sealIds.length ||
    ids.size !== sealIds.length ||
    keys.size !== sealIds.length
  ) {
    throw new Error("El catálogo debe contener seis sellos con teclas únicas.");
  }

  return definitions;
}

export const sealDefinitions = parseSealDefinitions(sealData);

export function getSealDefinition(id: SealId): SealDefinition {
  const definition = sealDefinitions.find((seal) => seal.id === id);
  if (definition === undefined) {
    throw new Error(`No existe la definición del sello ${id}.`);
  }
  return definition;
}

export function isGestureLabel(value: string): value is GestureLabel {
  return value === "none" || isSealId(value);
}
