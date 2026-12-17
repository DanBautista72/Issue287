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
};
