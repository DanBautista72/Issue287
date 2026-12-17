import { LISTAS } from "./lotLists";
import type { AiProvider } from "./types";

export const simulatedProvider: AiProvider = {
  async transcribe() {
    return {
      ok: true,
      data: { text: "Texto de ejemplo (simulado): tengo unos tres costales de café.", language: "es" },
      source: "simulated",
    };
  },
  async chat() {
    return { ok: true, data: "Respuesta de ejemplo (simulada).", source: "simulated" };
  },
  async extractLot(texto) {
    const limpio = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const t = limpio(texto);
    const buscar = (lista: readonly string[]) => lista.find((v) => t.includes(limpio(v)));
    const numeros: Record<string, number> = { un: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5 };
    const m = t.match(/(\d+|un|dos|tres|cuatro|cinco) (costal|saco|kilo)/);
    let volumeRange: number | undefined;
    if (m) {
      // Provisional: un costal pesa unos 57 kg.
      const kilos = (numeros[m[1]] ?? Number(m[1])) * (m[2] === "kilo" ? 1 : 57);
      volumeRange = kilos < 10 ? 1 : kilos < 50 ? 2 : kilos < 200 ? 3 : 4;
    }
    return {
      ok: true,
      data: { category: buscar(Object.keys(LISTAS.categorias)), variety: buscar(Object.values(LISTAS.categorias).flat()), location: buscar(LISTAS.municipios), volumeRange },
      source: "simulated",
    };
  },
};
