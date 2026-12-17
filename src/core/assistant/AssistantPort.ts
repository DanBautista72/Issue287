export interface ImageRequest {
  imageBase64: string;
  mimeType: string;
  prompt: string;
}

export interface ImageAnalysis {
  analysis: string;
  source: 'gemini' | 'simulated';
  agent?: string;
  isCoffee?: boolean;
  detectedCategory?: string;
  detectedItem?: string;
  estado?: string | null;
  calidadScore?: number | null;
  humedadEstimada?: string | null;
  defectosDetectados?: string | null;
  recomendacion?: string | null;
}

export interface ChatTurn {
  sender: string;
  text: string;
}

export interface AssistantPort {
  transcribe(audioBase64: string, mimeType: string): Promise<{ transcript: string; source: 'gemini' | 'simulated' }>;
  chat(message: string, history: ChatTurn[]): Promise<{ reply: string; source: 'gemini' | 'simulated' }>;
  /** Lanza un error con un mensaje para la persona si no se pudo analizar. */
  analyzeImage(req: ImageRequest): Promise<ImageAnalysis>;
}

export const NO_PUDE_VER = 'No pude analizar la foto. ¿Lo intentamos otra vez?';

export const NO_TE_ESCUCHE = 'No te escuché bien. ¿Lo intentamos otra vez o lo escribes?';
export const NO_PUDE_RESPONDER = 'No pude responder. ¿Lo intentamos otra vez?';

async function post(url: string, body: unknown, mensaje: string) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(mensaje);
  return res.json();
}

export const httpAssistant: AssistantPort = {
  transcribe: (audioBase64, mimeType) => post('/api/transcribe-audio', { audioBase64, mimeType }, NO_TE_ESCUCHE),
  chat: (message, history) => post('/api/chat', { message, history }, NO_PUDE_RESPONDER),
  async analyzeImage(req) {
    const res = await fetch('/api/analyze-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!res.ok) throw new Error(NO_PUDE_VER);
    return res.json();
  },
};

export const simulatedAssistant: AssistantPort = {
  async transcribe() {
    return { transcript: 'Texto de ejemplo (simulado)', source: 'simulated' };
  },
  async chat() {
    return { reply: 'Respuesta de ejemplo (simulada).', source: 'simulated' };
  },
  async analyzeImage() {
    return { analysis: 'Ejemplo simulado: no se analizó la foto.', source: 'simulated' };
  },
};
