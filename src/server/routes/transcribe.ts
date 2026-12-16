import { Router } from "express";
import { getAiProvider } from "../ai";

export const transcribeRoutes = Router();

const NO_ENTENDI = "No te escuché bien. ¿Lo intentamos otra vez o lo escribes?";

transcribeRoutes.post("/", async (req, res) => {
  const { audioBase64, mimeType } = req.body ?? {};
  if (typeof audioBase64 !== "string" || !audioBase64) {
    return res.status(400).json({ error: "Audio no proporcionado.", code: "AUDIO_REQUIRED" });
  }

  const result = await getAiProvider().transcribe({
    base64: audioBase64.slice(audioBase64.indexOf(",") + 1),
    // Quita parámetros como ";codecs=opus"
    mimeType: typeof mimeType === "string" && mimeType ? mimeType.split(";")[0].trim() : "audio/webm",
  });

  if (result.ok === false) {
    const status = result.code === "NOT_UNDERSTOOD" ? 422 : 503;
    return res.status(status).json({ error: NO_ENTENDI, code: result.code });
  }

  return res.json({
    transcript: result.data.text,
    detectedLanguage: result.data.language,
    source: result.source,
  });
});
