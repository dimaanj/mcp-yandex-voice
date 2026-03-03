/**
 * Инструмент health_check: проверка GPT и TTS.
 */

import { complete } from '../yandexGpt.js';
import { synthesize } from '../yandexTts.js';
import { config, hasAuth } from '../config.js';
import { info, errorLog } from '../logger.js';

type TextContent = { type: 'text'; text: string };
export async function handleHealthCheck(): Promise<{
  content: TextContent[];
  isError?: boolean;
}> {
  info('health_check invoked');
  const result: { gpt: string; tts: string } = { gpt: 'unknown', tts: 'unknown' };

  if (!hasAuth || !config.folderId) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              ok: false,
              error: 'missing auth (apiKey or iamToken) or folderId',
              gpt: 'skipped',
              tts: 'skipped',
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }

  try {
    const gptReply = await complete(
      {
        apiKey: config.apiKey,
        iamToken: config.iamToken,
        folderId: config.folderId,
        model: config.model,
      },
      [{ role: 'user' as const, text: 'Ответь одним словом: ок' }],
      { temperature: 0, maxTokens: 10 }
    );
    result.gpt = gptReply ? 'ok' : 'empty';
    info('health_check: Yandex GPT OK');
  } catch (err) {
    result.gpt = err instanceof Error ? err.message : String(err);
    errorLog(`health_check GPT: ${result.gpt}`);
  }

  try {
    await synthesize(
      {
        apiKey: config.apiKey,
        iamToken: config.iamToken,
        folderId: config.folderId,
        voice: config.ttsVoice,
        lang: config.ttsLang,
        format: config.ttsFormat,
      },
      'ок'
    );
    result.tts = 'ok';
    info('health_check: SpeechKit TTS OK');
  } catch (err) {
    result.tts = err instanceof Error ? err.message : String(err);
    errorLog(`health_check TTS: ${result.tts}`);
  }

  const ok = result.gpt === 'ok' && result.tts === 'ok';
  const text = JSON.stringify({ ok, gpt: result.gpt, tts: result.tts }, null, 2);

  return {
    content: [{ type: 'text', text }],
    isError: !ok,
  };
}
