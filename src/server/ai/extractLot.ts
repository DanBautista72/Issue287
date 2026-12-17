import { getAiProvider } from "./index";
import { LISTAS } from "./lotLists";
import type { AiResult } from "./types";

export interface ExtractedLot {
  category: string | null;
  variety: string | null;
  location: string | null;
  volumeRange: number | null;
}

/** Copia solo los campos permitidos; lo que no está en la lista queda vacío. */
export function validarLote(crudo: unknown): ExtractedLot {
  const d = (crudo && typeof crudo === "object" ? crudo : {}) as Record<string, unknown>;
  const enLista = <T>(lista: readonly T[], v: unknown) => (lista.includes(v as T) ? (v as T) : null);
  const category = enLista(Object.keys(LISTAS.categorias), d.category);
  return {
    category,
    variety: category ? enLista(LISTAS.categorias[category], d.variety) : null,
    location: enLista(LISTAS.municipios, d.location),
    volumeRange: enLista(LISTAS.rangos, d.volumeRange),
  };
}

export async function extractLot(texto: string): Promise<AiResult<ExtractedLot>> {
  const result = await getAiProvider().extractLot(texto);
  return result.ok ? { ...result, data: validarLote(result.data) } : result;
}
