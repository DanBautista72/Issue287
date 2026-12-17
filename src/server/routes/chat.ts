import { Router } from "express";
import { getAiProvider } from "../ai";

export const chatRoutes = Router();

chatRoutes.post("/", async (req, res) => {
  const { message, history } = req.body ?? {};
  if (typeof message !== "string" || !message) {
    return res.status(400).json({ error: "El mensaje es requerido.", code: "MESSAGE_REQUIRED" });
  }
  const previos = (Array.isArray(history) ? history.slice(-6) : []).filter(
    (h: any) => (h?.sender === "user" || h?.sender === "bot") && typeof h.text === "string",
  );
  const result = await getAiProvider().chat([...previos, { sender: "user", text: message }]);
  if (result.ok === false) {
    return res.status(503).json({ error: "No pude responder.", code: result.code });
  }
  return res.json({ reply: result.data, agent: "Asistente Yucu", source: result.source });
});
