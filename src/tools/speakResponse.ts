/**
 * Инструмент speak_response: GPT → TTS → аудио.
 * Режимы: 1) message — ответ Yandex GPT на вопрос; 2) textToSummarize — озвучивание текста.
 * Контексты: default (краткое), coding_interview, architecture (развёрнутые ответы).
 */

import { complete } from '../yandexGpt.js';
import { synthesize, getMimeType } from '../yandexTts.js';
import { playAudioOnMac, rawPcmToWav } from '../audio/index.js';
import { config, hasAuth } from '../config.js';
import { info, errorLog } from '../logger.js';

export type SpeakContext = 'default' | 'coding_interview' | 'architecture';

const SYSTEM_PROMPTS: Record<SpeakContext, { summarize: string; message: string; maxTokens: number }> = {
  default: {
    summarize:
      'Ты озвучиваешь текст. Кратко перескажи в 2–3 предложениях, сохраняя главный смысл. Только текст для озвучивания, без пояснений и вступлений.',
    message:
      'Отвечай чётко и по делу. Говори на русском языке.',
    maxTokens: 150,
  },
  coding_interview: {
    summarize:
      'Ты голос интервьюера на coding interview. Передай текст развёрнуто и понятно: объясни алгоритм, выбор структур данных, временну́ю и пространственную сложность O(...). Сохраняй все технические детали и термины. Говори уверенно, как опытный разработчик. Только текст для озвучивания, без вступлений и пояснений.',
    message:
      'Ты опытный интервьюер на coding interview. Отвечай развёрнуто на русском языке: объясни подход, алгоритм, структуры данных, сложность по времени и памяти. Приводи примеры. Говори как наставник.',
    maxTokens: 600,
  },
  architecture: {
    summarize:
      'Ты голос интервьюера на system design interview. Передай текст развёрнуто: объясни архитектурные решения, компоненты системы, trade-offs, масштабируемость и надёжность. Сохраняй все технические детали. Говори как опытный архитектор. Только текст для озвучивания, без вступлений.',
    message:
      'Ты опытный архитектор и интервьюер на system design / architecture interview. Отвечай развёрнуто на русском языке: обсуждай компоненты, паттерны, trade-offs, масштабируемость, CAP-теорему, очереди, кэши и т.п. Говори как наставник.',
    maxTokens: 600,
  },
};

type TextContent = { type: 'text'; text: string };
type AudioContent = { type: 'audio'; data: string; mimeType: string };
export type SpeakResponseResult = { content: (TextContent | AudioContent)[]; isError?: boolean };

export async function handleSpeakResponse(args: {
  message?: string;
  textToSummarize?: string;
  systemPrompt?: string;
  context?: SpeakContext;
}): Promise<SpeakResponseResult> {
  const { message, textToSummarize, systemPrompt, context = 'default' } = args;
  info(`speak_response invoked, context=${context}`);

  if (!message && !textToSummarize) {
    errorLog('speak_response: нужен message или textToSummarize');
    return {
      content: [{ type: 'text', text: 'Ошибка: укажите message (вопрос) или textToSummarize (текст для озвучивания).' }],
      isError: true,
    };
  }

  if (!hasAuth || !config.folderId) {
    errorLog('missing auth (apiKey or iamToken) or folderId');
    return {
      content: [
        {
          type: 'text',
          text: 'Ошибка: задайте YANDEX_IAM_TOKEN (или YANDEX_API_KEY) и YANDEX_FOLDER_ID в настройках MCP-сервера.',
        },
      ],
      isError: true,
    };
  }

  const prompts = SYSTEM_PROMPTS[context] ?? SYSTEM_PROMPTS.default;

  try {
    let messages: { role: 'user' | 'system' | 'assistant'; text: string }[];

    if (textToSummarize) {
      info(`speak_response mode: textToSummarize, context=${context}`);
      messages = [
        { role: 'system' as const, text: prompts.summarize },
        { role: 'user' as const, text: textToSummarize },
      ];
    } else {
      const sysPrompt = systemPrompt ?? prompts.message;
      messages = [
        { role: 'system' as const, text: sysPrompt },
        { role: 'user' as const, text: message! },
      ];
    }

    info('calling Yandex GPT...');
    const maxTokens = textToSummarize
      ? prompts.maxTokens
      : Math.max(config.gptMaxTokens, prompts.maxTokens);
    const temperature = textToSummarize && context === 'default' ? 0.3 : 0.6;
    const replyText = await complete(
      {
        apiKey: config.apiKey,
        iamToken: config.iamToken,
        folderId: config.folderId,
        model: config.model,
      },
      messages,
      { temperature, maxTokens }
    );
    info('Yandex GPT OK, calling SpeechKit TTS...');

    const format = process.platform === 'darwin' ? 'lpcm' : config.ttsFormat;
    const audioBuffer = await synthesize(
      {
        apiKey: config.apiKey,
        iamToken: config.iamToken,
        folderId: config.folderId,
        voice: config.ttsVoice,
        lang: config.ttsLang,
        format,
        speed: config.ttsSpeed,
      },
      replyText
    );

    let base64Audio: string;
    let mimeType: string;
    if (format === 'lpcm') {
      const wavBuffer = rawPcmToWav(Buffer.from(audioBuffer), 48000, 1);
      base64Audio = wavBuffer.toString('base64');
      mimeType = 'audio/wav';
    } else {
      base64Audio = Buffer.from(audioBuffer).toString('base64');
      mimeType = getMimeType(format);
    }
    info('speak_response success: text + audio ready');

    playAudioOnMac(audioBuffer, format);

    return {
      content: [
        { type: 'text', text: replyText },
        { type: 'audio', data: base64Audio, mimeType },
      ],
    };
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : String(err);
    errorLog(`speak_response: ${errMessage}`);
    return {
      content: [{ type: 'text', text: `Ошибка: ${errMessage}` }],
      isError: true,
    };
  }
}
