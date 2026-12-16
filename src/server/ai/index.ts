import { geminiProvider } from "./gemini";
import { simulatedProvider } from "./simulated";
import type { AiProvider } from "./types";

export function getAiProvider(): AiProvider {
  return process.env.AI_PROVIDER === "simulated" ? simulatedProvider : geminiProvider;
}
