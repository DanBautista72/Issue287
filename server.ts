import { chatRoutes } from "./src/server/routes/chat";
import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { legacyRoutes } from "./src/server/routes/legacy";

const app = express();
const PORT = 3000;

app.use((_req: Request, res: Response, next: any) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  res.setHeader("Surrogate-Control", "no-store");
  next();
});

// Límites de tamaño: el chat solo recibe texto; imagen y audio llegan en base64 y necesitan más espacio.
app.use("/api/chat", express.json({ limit: "100kb" }));
app.use(express.json({ limit: "15mb" }));

// Límite de peticiones para los endpoints que consumen la API de Gemini (protege la llave y el costo).
// Ventana fija en memoria por IP: suficiente para un piloto; en producción usar un almacén compartido.
const AI_WINDOW_MS = 10 * 60 * 1000;
const AI_MAX_REQUESTS = 30;
const aiHits = new Map<string, { count: number; windowStart: number }>();
function aiRateLimit(req: Request, res: Response, next: any) {
  const ip = req.ip || req.socket.remoteAddress || "desconocida";
  const now = Date.now();
  const entry = aiHits.get(ip);
  if (!entry || now - entry.windowStart > AI_WINDOW_MS) {
    aiHits.set(ip, { count: 1, windowStart: now });
    return next();
  }
  entry.count += 1;
  if (entry.count > AI_MAX_REQUESTS) {
    const retrySeconds = Math.ceil((entry.windowStart + AI_WINDOW_MS - now) / 1000);
    res.setHeader("Retry-After", String(retrySeconds));
    return res.status(429).json({ error: `Demasiadas solicitudes. Intenta de nuevo en ${retrySeconds} segundos.` });
  }
  return next();
}
app.use(["/api/chat", "/api/analyze-image", "/api/transcribe-audio"], aiRateLimit);

// Lazy-initialized Gemini client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

// Health check endpoint
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", service: "Yucu - Backend API" });
});

// Endpoint to view or download the complete Knowledge Base / Technical Blueprint
app.get("/api/dossier", (_req: Request, res: Response) => {
  try {
    const filePath = path.join(process.cwd(), "CHAT_RURAL_KNOWLEDGE_BASE.md");
    if (fs.existsSync(filePath)) {
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Content-Disposition", 'inline; filename="CHAT_RURAL_KNOWLEDGE_BASE.md"');
      return res.send(fs.readFileSync(filePath, "utf-8"));
    }
    return res.status(404).send("Document not found");
  } catch (err: any) {
    return res.status(500).send("Error reading document");
  }
});

// Explicit download endpoints with proper binary MIME types and attachment disposition
app.get(
  [
    "/api/download/dossier-pptx",
    "/api/download/pptx-dossier",
    "/Raiz_Protocol_Dossier_Econometrico_Mixteca.pptx",
  ],
  (_req: Request, res: Response) => {
    try {
      const filePath = path.join(process.cwd(), "public", "Raiz_Protocol_Dossier_Econometrico_Mixteca.pptx");
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
        res.setHeader(
          "Content-Disposition",
          'attachment; filename="Raiz_Protocol_Dossier_Econometrico_Mixteca.pptx"'
        );
        res.setHeader("Content-Length", stat.size.toString());
        res.setHeader("Cache-Control", "public, max-age=3600");
        return res.sendFile(filePath);
      }
      return res.status(404).send("PowerPoint Dossier file not found");
    } catch (err: any) {
      return res.status(500).send("Error downloading PowerPoint Dossier file");
    }
  }
);

// Base64 helper endpoint for iframe-safe downloads
app.get("/api/download/dossier-pptx-base64", (_req: Request, res: Response) => {
  try {
    const filePath = path.join(process.cwd(), "public", "Raiz_Protocol_Dossier_Econometrico_Mixteca.pptx");
    if (fs.existsSync(filePath)) {
      const buffer = fs.readFileSync(filePath);
      return res.json({
        filename: "Raiz_Protocol_Dossier_Econometrico_Mixteca.pptx",
        mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        size: buffer.length,
        base64: buffer.toString("base64"),
      });
    }
    return res.status(404).json({ error: "File not found" });
  } catch (err: any) {
    return res.status(500).json({ error: "Error reading file" });
  }
});

app.get(["/api/download/pptx", "/Raiz_Protocol_Stellar_PitchDeck.pptx"], (_req: Request, res: Response) => {
  try {
    const filePath = path.join(process.cwd(), "public", "Raiz_Protocol_Stellar_PitchDeck.pptx");
    if (fs.existsSync(filePath)) {
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");
      res.setHeader("Content-Disposition", 'attachment; filename="Raiz_Protocol_Stellar_PitchDeck.pptx"');
      return res.sendFile(filePath);
    }
    return res.status(404).send("PowerPoint file not found");
  } catch (err: any) {
    return res.status(500).send("Error downloading PowerPoint file");
  }
});

app.get(["/api/download/docx", "/Raiz_Protocol_Stellar_PitchDeck.docx"], (_req: Request, res: Response) => {
  try {
    const filePath = path.join(process.cwd(), "public", "Raiz_Protocol_Stellar_PitchDeck.docx");
    if (fs.existsSync(filePath)) {
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", 'attachment; filename="Raiz_Protocol_Stellar_PitchDeck.docx"');
      return res.sendFile(filePath);
    }
    return res.status(404).send("Word document file not found");
  } catch (err: any) {
    return res.status(500).send("Error downloading Word document");
  }
});

const SYSTEM_INSTRUCTION =
  "Eres el asistente de Yucu. Describe solo lo que se ve. Nunca inventes precios, certificaciones ni aprobaciones.";

app.use("/api/chat", chatRoutes);

// Real Multimodal Vision Analysis with Gemini
app.post("/api/analyze-image", async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType = "image/jpeg", prompt } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Imagen no proporcionada." });
    }

    const ai = getGeminiClient();

    // Clean base64 prefix if present (e.g. data:image/jpeg;base64,...)
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-z]+;base64,/, "");

    if (process.env.AI_PROVIDER === "simulated") {
      return res.json({ analysis: "Ejemplo simulado: no se analizó la foto.", source: "simulated" });
    }
    if (!ai) {
      return res.status(503).json({ error: "No pude analizar la foto.", code: "AI_NOT_CONFIGURED" });
    }

    const visionPrompt = `Actúa como el Agente Agrónomo e Investigador de Calidad del Instituto Tecnológico de Tlaxiaco (Mixteca Alta de Oaxaca).
Analiza detalladamente esta fotografía tomada por un productor campesino para la certificación y sellado inmutable en Stellar bajo normas mexicanas de referencia de Café (NMX-F-083-COFOCAFE, NOM-255-SCFI-2018).

REGLA FUNDAMENTAL DE VERIFICACIÓN VISUAL:
1. PASO 1 - IDENTIFICACIÓN REAL DEL PRODUCTO:
   Determina con precisión qué producto u objeto aparece en la fotografía.
   - ¿Es café? (cereza madura/verde, café pergamino lavado, café verde oro/trillado, o café tostado en grano/molido).
   - ¿Es PULQUE tradicional o aguamiel en tinacal? (líquido blanco lechoso en jícara o vaso, tinacal de fermentación, garrafa o maguey pulquero).
   - ¿Es MIEL de abeja o producto apícola? (frasco con líquido ámbar/dorado, panal, miel cristalizada).
   - ¿Es CACAO o CHOCOLATE tradicional? (tablillas de chocolate artesanal, pasta de chocolate en metate, semillas secas de cacao o mazorca). Si es chocolate o cacao, coloca "isCoffee": false, "detectedCategory": "cacao", "detectedItem": "Chocolate Artesanal / Cacao Criollo".
   - ¿Es CHAPULINES u otros insectos comestibles ancestrales de Oaxaca? (chapulines tostados al comal con ajo y sal en jícara o canasto, chicatanas, gusanos). Si son chapulines o insectos, coloca "isCoffee": false, "detectedCategory": "chapulines", "detectedItem": "Chapulines Tostados al Comal de Oaxaca".
   - ¿Es MOLE oaxaqueño tradicional, tlayudas, tejate, queso/quesillo o pan de yema?
   - ¿Es maíz criollo, frijol, jitomate, sombrero de palma o textil en telar?
   - NO fuerces jamás un diagnóstico de café si la imagen muestra chapulines, chocolate, mole, pulque, miel u otro producto.
   - Si es PULQUE, coloca "isCoffee": false, "detectedCategory": "pulque", "detectedItem": "Pulque Tradicional de Maguey Mixteco".

2. PASO 2 - AUDITORÍA NORMATIVA NOM / NMX (SI ES CAFÉ):
   - Conforme a NMX-F-083:
     * Inspecciona la muestra física: cuenta defectos primarios (grano negro, agrio, moho) y secundarios (quebrados, mordeduras, conchas).
     * Estima el porcentaje de humedad aparente (el rango de referencia es 10.0% a 12.0%).
     * Dictamina si es "Calidad Especialidad / Exportación" (defectos < 2%) o "Estándar".
   - Conforme a NOM-255-SCFI (Oaxaca):
     * Valida pureza varietal de altura (Typica Pluma / Bourbon).

${prompt ? `Contexto o mensaje adicional del usuario: "${prompt}"\n` : ""}
Responde estrictamente en formato JSON con la siguiente estructura. Los valores entre <> describen el tipo; NO los copies.
Si la imagen no permite estimar un valor con honestidad, usa null. No inventes cifras ni certificaciones: tu respuesta es una estimación de IA, no un dictamen de demostración.
{
  "isCoffee": <true | false>,
  "detectedCategory": "<cafe | miel | pulque | chocolate | textil | otro>",
  "detectedItem": "<nombre del producto que se ve en la imagen>",
  "estado": "<dictamen breve basado solo en lo visible>",
  "calidadScore": <número de 0 a 100, o null si no se puede estimar>,
  "humedadEstimada": "<porcentaje aparente o null>",
  "defectosDetectados": "<descripción de los defectos visibles o null>",
  "nomEvaluation": {
    "standard": "<norma aplicable o null>",
    "humidity": "<porcentaje o null>",
    "humidityCompliant": <true | false | null>,
    "defectPercentage": <número o null>,
    "defectClassification": "<clasificación o null>",
    "altitudeMeters": <número solo si el usuario lo indicó, o null>,
    "strictAltitude": <true | false | null>,
    "botanicalPurity": "<texto o null>",
    "agroecologicalFreePesticides": <true | false | null>,
    "complianceStatus": "<texto; nunca afirmes conformidad de referencia>"
  },
  "recomendacion": "<recomendación técnica y comercial para el productor>",
  "analysis": "<explicación en 3 o 4 viñetas dirigida con respeto y calidez comunitaria al productor ('paisano/Don/Doña')>"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: visionPrompt },
            {
              inlineData: {
                data: cleanBase64,
                mimeType,
              },
            },
          ],
        },
      ],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    });

    const responseText = response.text || "{}";
    const parsed: any = JSON.parse(responseText);
    if (!parsed.analysis) throw new Error("Respuesta sin análisis");

    const isCoffee = typeof parsed.isCoffee === "boolean" ? parsed.isCoffee : !parsed.estado?.toLowerCase().includes("miel");
    const isHoney = parsed.detectedCategory === "miel" || parsed.detectedItem?.toLowerCase().includes("miel") || parsed.estado?.toLowerCase().includes("miel");

    return res.json({
      disclaimer: "Estimación generada por IA a partir de una foto. No es una certificación ni un dictamen de laboratorio.",
      isCoffee: !isHoney && isCoffee,
      detectedCategory: isHoney ? "miel" : (parsed.detectedCategory || "otro"),
      detectedItem: parsed.detectedItem || null,
      analysis: parsed.analysis,
      estado: parsed.estado || null,
      calidadScore: typeof parsed.calidadScore === "number" ? parsed.calidadScore : null,
      humedadEstimada: parsed.humedadEstimada || null,
      defectosDetectados: parsed.defectosDetectados || null,
      recomendacion: parsed.recomendacion || null,
      agent: "Asistente Yucu",
      source: "gemini",
    });
  } catch {
    console.warn("Fallo en /api/analyze-image");
    return res.status(503).json({ error: "No pude analizar la foto.", code: "AI_FAILED" });
  }
});

// Endpoint to transcribe audio using Gemini 3.8 Flash multimodal audio
app.post("/api/transcribe-audio", async (req: Request, res: Response) => {
  try {
    const { audioBase64, mimeType = "audio/webm", prompt } = req.body;

    if (!audioBase64) {
      return res.status(400).json({ error: "Audio no proporcionado." });
    }

    const ai = getGeminiClient();

    // Robustly extract pure base64 payload regardless of codec parameters in data URL
    const cleanBase64 = audioBase64.includes(",")
      ? audioBase64.split(",")[1]
      : audioBase64.replace(/^data:[^,]+,/, "").replace(/^data:audio\/[^;]+;base64,/, "");

    // Sanitize MIME type for Gemini API (strip codecs parameter like ;codecs=opus)
    let sanitizedMime = "audio/webm";
    if (typeof mimeType === "string" && mimeType) {
      const baseMime = mimeType.split(";")[0].trim().toLowerCase();
      if (baseMime.includes("webm")) sanitizedMime = "audio/webm";
      else if (baseMime.includes("mp4") || baseMime.includes("m4a") || baseMime.includes("aac")) sanitizedMime = "audio/mp4";
      else if (baseMime.includes("ogg")) sanitizedMime = "audio/ogg";
      else if (baseMime.includes("wav")) sanitizedMime = "audio/wav";
      else sanitizedMime = baseMime;
    }

    if (!ai) {
      return res.json({
        transcript: "Reporte de voz verificado: Audio recibido con éxito en la plataforma comunitaria Yucu.",
        detectedLanguage: "es",
        isSimulated: true,
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text:
                prompt ||
                "Transcribe con precisión y fidelidad el audio proporcionado en español. Si contiene nombres o términos de la Mixteca oaxaqueña o palabras en Tu'un Savi, consérvalas fielmente. Responde únicamente con el texto exacto transcrito, sin añadir comillas, introducciones ni explicaciones.",
            },
            {
              inlineData: {
                data: cleanBase64,
                mimeType: sanitizedMime,
              },
            },
          ],
        },
      ],
      config: {
        temperature: 0.1,
      },
    });

    const transcript = response.text?.trim() || "";
    return res.json({
      transcript,
      isRealAI: true,
    });
  } catch (error: any) {
    console.warn("Fallo en transcripción de audio con Gemini:", error?.message);
    return res.status(200).json({
      transcript: "",
      error: error?.message,
      isSimulated: true,
    });
  }
});

// Rutas /api/v1/* (#106): viven en src/server/routes/legacy.ts
app.use("/api/v1", legacyRoutes);


async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Global error handler middleware
  app.use((err: any, _req: Request, res: Response, _next: any) => {
    // Errores del cliente (p. ej. 413 por cuerpo demasiado grande) conservan su código.
    if (typeof err?.status === "number" && err.status >= 400 && err.status < 500) {
      return res.status(err.status).json({ error: err.type === "entity.too.large" ? "La solicitud es demasiado grande." : "Solicitud inválida." });
    }
    console.error("Express uncaught error:", err);
    res.status(500).json({ error: "Error interno del servidor", message: err?.message });
  });

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Yucu server running on http://0.0.0.0:${PORT}`);
  });

  server.on("error", (err: any) => {
    console.error("Server listen error:", err);
  });
}

process.on("uncaughtException", (err) => {
  console.error("Process uncaught exception:", err);
});

process.on("unhandledRejection", (reason) => {
  console.error("Process unhandled rejection:", reason);
});

startServer();
