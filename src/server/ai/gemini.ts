import { GoogleGenAI, Type } from "@google/genai";
import type { AiProvider } from "./types";

export const geminiProvider: AiProvider = {
  async transcribe({ base64, mimeType }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { ok: false, code: "AI_NOT_CONFIGURED" };

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: [
          {
            role: "user",
            parts: [
              { text: "Transcribe fielmente el audio y di su idioma. Si no se entiende, deja text vacío. No inventes." },
              { inlineData: { data: base64, mimeType } },
            ],
          },
        ],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: { text: { type: Type.STRING }, language: { type: Type.STRING } },
            required: ["text", "language"],
          },
        },
      });
      const parsed = JSON.parse(response.text || "{}");
      const text = typeof parsed.text === "string" ? parsed.text.trim() : "";
      if (!text) return { ok: false, code: "NOT_UNDERSTOOD" };
      return { ok: true, data: { text, language: String(parsed.language || "und") }, source: "gemini" };
    } catch {
      return { ok: false, code: "AI_FAILED" };
    }
  },
};
