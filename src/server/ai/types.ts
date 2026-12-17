export type AiSource = "gemini" | "simulated";
export type AiErrorCode = "AI_NOT_CONFIGURED" | "AI_FAILED" | "NOT_UNDERSTOOD";

export type AiResult<T> =
  | { ok: true; data: T; source: AiSource }
  | { ok: false; code: AiErrorCode };

export interface AudioInput {
  base64: string;
  mimeType: string;
}

export interface AiProvider {
  transcribe(audio: AudioInput): Promise<AiResult<{ text: string; language: string }>>;
  chat(mensajes: { sender: string; text: string }[]): Promise<AiResult<string>>;
  /** Devuelve datos sin validar: usar siempre a través de extractLot() (./extractLot). */
  extractLot(texto: string): Promise<AiResult<unknown>>;
}
