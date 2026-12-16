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

export interface AssistantPort {
  /** Lanza un error con un mensaje para la persona si no se pudo analizar. */
  analyzeImage(req: ImageRequest): Promise<ImageAnalysis>;
}

export const NO_PUDE_VER = 'No pude analizar la foto. ¿Lo intentamos otra vez?';

export const httpAssistant: AssistantPort = {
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
  async analyzeImage() {
    return { analysis: 'Ejemplo simulado: no se analizó la foto.', source: 'simulated' };
  },
};
