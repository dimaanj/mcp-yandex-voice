/**
 * Конфигурация из переменных окружения.
 */

export const config = {
  apiKey: process.env.YANDEX_API_KEY ?? process.env.YC_API_KEY,
  iamToken: process.env.YANDEX_IAM_TOKEN ?? process.env.YC_IAM_TOKEN,
  folderId: process.env.YANDEX_FOLDER_ID ?? process.env.YC_FOLDER_ID,
  model: process.env.YANDEX_MODEL ?? 'yandexgpt-lite',
  ttsVoice: process.env.YANDEX_TTS_VOICE ?? 'alena',
  ttsLang: process.env.YANDEX_TTS_LANG ?? 'ru-RU',
  ttsFormat: process.env.YANDEX_TTS_FORMAT ?? 'oggopus',
  /** Скорость речи TTS: 0.1–3.0. По умолчанию 1.25 (чуть быстрее для экономии времени). */
  ttsSpeed: process.env.YANDEX_TTS_SPEED ? parseFloat(process.env.YANDEX_TTS_SPEED) : 1.25,
  gptMaxTokens: process.env.YANDEX_GPT_MAX_TOKENS
    ? parseInt(process.env.YANDEX_GPT_MAX_TOKENS, 10)
    : 350,
} as const;

export const hasAuth = !!(config.apiKey || config.iamToken);
