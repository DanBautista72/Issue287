import { LISTAS } from "./lotLists";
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

  async chat(mensajes) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { ok: false, code: "AI_NOT_CONFIGURED" };
    try {
      const response = await new GoogleGenAI({ apiKey }).models.generateContent({
        model: "gemini-3.8-flash",
        contents: mensajes.map((m) => ({ role: m.sender === "user" ? "user" : "model", parts: [{ text: m.text }] })),
        config: {
          temperature: 0.2,
          systemInstruction:
            "Eres el asistente de Yucu para productores de la Mixteca. Habla de usted, claro y breve. " +
            "Nunca inventes precios, saldos, certificaciones, aprobaciones ni servicios. Si no sabes algo, dilo. " +
            "No registras, firmas ni emites nada: solo ayudas a prepararlo.",
        },
      });
      const text = response.text?.trim();
      return text ? { ok: true, data: text, source: "gemini" } : { ok: false, code: "AI_FAILED" };
    } catch {
      return { ok: false, code: "AI_FAILED" };
    }
  },

  async extractLot(texto) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return { ok: false, code: "AI_NOT_CONFIGURED" };
    try {
      const response = await new GoogleGenAI({ apiKey }).models.generateContent({
        model: "gemini-3.8-flash",
        contents: texto,
        config: {
          temperature: 0,
          responseMimeType: "application/json",
          systemInstruction:
            "Extrae category, variety, location y volumeRange usando solo estas listas: " +
            JSON.stringify(LISTAS) + ". Si un dato no está claro, omítelo. No adivines ni incluyas nombres de personas.",
        },
      });
      return { ok: true, data: JSON.parse(response.text || "{}"), source: "gemini" };
    } catch {
      return { ok: false, code: "AI_FAILED" };
    }
  },
};
