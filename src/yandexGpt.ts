/**
 * Yandex GPT (AI Studio) completion API.
 * @see https://cloud.yandex.com/en/docs/yandexgpt/
 */

import { info, errorLog } from './logger.js';

const COMPLETION_URL = 'https://llm.api.cloud.yandex.net/foundationModels/v1/completion';

export interface YandexGptConfig {
  apiKey?: string;
  iamToken?: string;
  folderId: string;
  model?: string; // default yandexgpt-lite
}

export interface CompletionMessage {
  role: 'user' | 'system' | 'assistant';
  text: string;
}

export async function complete(
  config: YandexGptConfig,
  messages: CompletionMessage[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<string> {
  const { apiKey, iamToken, folderId, model = 'yandexgpt-lite' } = config;
  const auth = apiKey ? `Api-Key ${apiKey}` : iamToken ? `Bearer ${iamToken}` : null;
  if (!auth) throw new Error('Yandex GPT: нужен apiKey или iamToken');

  const modelUri = `gpt://${folderId}/${model}`;

   const authType = apiKey ? 'apiKey' : 'iamToken';
   info(
     `Yandex GPT request: modelUri=${modelUri}, authType=${authType}, messages=${messages.length}, maxTokens=${options?.maxTokens ?? 1000}`
   );

  const body = {
    modelUri,
    completionOptions: {
      temperature: options?.temperature ?? 0.6,
      maxTokens: String(options?.maxTokens ?? 1000),
    },
    messages: messages.map((m) => ({ role: m.role, text: m.text })),
  };

  let res: Response;
  try {
    info('Yandex GPT fetch start');
    res = await fetch(COMPLETION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: auth,
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errorLog(`Yandex GPT network error: ${msg}`);
    throw err;
  }

  if (!res.ok) {
    const errText = await res.text();
    errorLog(`Yandex GPT API error ${res.status}: ${errText}`);
    throw new Error(`Yandex GPT API error ${res.status}: ${errText}`);
  }

  info(`Yandex GPT response OK: status=${res.status}`);

  const data = (await res.json()) as {
    result?: { alternatives?: Array<{ message?: { role: string; text: string } }> };
  };

  const text = data.result?.alternatives?.[0]?.message?.text;
  if (text == null) {
    throw new Error('Yandex GPT: empty or unexpected response');
  }
  return text;
}
