import type { AiProvider } from "./types";

export const simulatedProvider: AiProvider = {
  async transcribe() {
    return {
      ok: true,
      data: { text: "Texto de ejemplo (simulado): tengo unos tres costales de café.", language: "es" },
      source: "simulated",
    };
  },
};
