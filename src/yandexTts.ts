/**
 * Yandex SpeechKit TTS (REST API v1).
 * Ограничение: до 250 символов за запрос в v3; в v1 обычно до 5000.
 * @see https://cloud.yandex.com/en/docs/speechkit/tts/
 */

import { info, errorLog } from './logger.js';

const TTS_URL = 'https://tts.api.cloud.yandex.net/speech/v1/tts:synthesize';

const CHUNK_MAX_CHARS = 500; // безопасный размер чанка для одного запроса

export interface YandexTtsConfig {
  apiKey?: string;
  iamToken?: string;
  folderId?: string; // обязателен при IAM-токене (user account)
  voice?: string;   // default alena
  lang?: string;    // default ru-RU
  format?: string; // default oggopus
  /** Скорость речи: 0.1–3.0, по умолчанию 1.0. 1.2–1.5 — быстрее. */
  speed?: number;
}

export async function synthesize(
  config: YandexTtsConfig,
  text: string
): Promise<ArrayBuffer> {
  const { apiKey, iamToken, folderId, voice = 'alena', lang = 'ru-RU', format = 'oggopus', speed } = config;
  const auth = apiKey ? `Api-Key ${apiKey}` : iamToken ? `Bearer ${iamToken}` : null;
  if (!auth) throw new Error('SpeechKit TTS: нужен apiKey или iamToken');
  if (iamToken && !folderId) throw new Error('SpeechKit TTS: при IAM-токене нужен folderId');

  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('TTS: пустой текст');
  }

  const authType = apiKey ? 'apiKey' : 'iamToken';
  info(
    `TTS synthesize start: textLen=${trimmed.length}, voice=${voice}, lang=${lang}, format=${format}, speed=${speed ?? 'default'}, authType=${authType}, folderId=${folderId ?? 'none'}`
  );

  // Разбиваем длинный текст на чанки (SpeechKit ограничивает размер запроса)
  const chunks = chunkText(trimmed, CHUNK_MAX_CHARS);
  info(`TTS text chunked: chunks=${chunks.length}, maxChunkSize=${CHUNK_MAX_CHARS}`);

  const synthChunk = async (chunk: string): Promise<ArrayBuffer> => {
    const params: Record<string, string> = { text: chunk, voice, lang, format };
    if (folderId) params.folderId = folderId;
    if (format === 'lpcm') params.sampleRateHertz = '48000';
    if (speed != null && speed > 0) params.speed = String(speed);

    const body = new URLSearchParams(params);
    let res: Response;
    try {
      info(`TTS fetch chunk: len=${chunk.length}`);
      res = await fetch(TTS_URL, {
        method: 'POST',
        headers: {
          Authorization: auth,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errorLog(`SpeechKit TTS network error: ${msg}`);
      throw err;
    }

    if (!res.ok) {
      const errText = await res.text();
      errorLog(`SpeechKit TTS API error ${res.status}: ${errText}`);
      throw new Error(`SpeechKit TTS API error ${res.status}: ${errText}`);
    }

    info(`TTS fetch OK: status=${res.status}`);
    return res.arrayBuffer();
  };

  const buffers = await Promise.all(chunks.map(synthChunk));

  if (buffers.length === 1) {
    return buffers[0];
  }
  return concatenateAudioBuffers(buffers);
}

function chunkText(text: string, maxLen: number): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + maxLen, text.length);
    // По возможности режем по границе слова
    if (end < text.length) {
      const lastSpace = text.lastIndexOf(' ', end);
      if (lastSpace > start) end = lastSpace + 1;
    }
    chunks.push(text.slice(start, end).trim());
    start = end;
  }
  return chunks.filter(Boolean);
}

function concatenateAudioBuffers(buffers: ArrayBuffer[]): ArrayBuffer {
  const total = buffers.reduce((acc, b) => acc + b.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const b of buffers) {
    out.set(new Uint8Array(b), offset);
    offset += b.byteLength;
  }
  return out.buffer;
}

export function getMimeType(format: string): string {
  switch (format) {
    case 'oggopus':
      return 'audio/ogg';
    case 'lpcm':
      return 'audio/wav';
    default:
      return 'audio/ogg';
  }
}
