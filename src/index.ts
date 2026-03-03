/**
 * MCP-сервер: ответы голосом в чате Cursor через Yandex GPT + SpeechKit TTS.
 * Инструмент speak_response: получает сообщение → ответ от Yandex GPT → озвучивает через TTS → возвращает аудио.
 * На macOS аудио воспроизводится автоматически через afplay.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { config, hasAuth } from './config.js';
import { info } from './logger.js';
import { handleSpeakResponse, handleHealthCheck, handlePlaySound, handlePlaybackControl } from './tools/index.js';
import { startPlaybackControlServer } from './playbackControlServer.js';

const authType = config.apiKey ? 'apiKey' : config.iamToken ? 'iamToken' : 'none';
info(
  `init: auth=${hasAuth ? 'ok' : 'MISSING'} (${authType}), folderId=${config.folderId || 'MISSING'}, model=${config.model}, tts=${config.ttsVoice}/${config.ttsLang}/${config.ttsFormat}, speed=${config.ttsSpeed ?? 1}, maxTokens=${config.gptMaxTokens}`
);

const server = new McpServer(
  {
    name: 'yandex-voice',
    version: '1.0.0',
  },
  {
    capabilities: { tools: {} },
  }
);

server.registerTool(
  'speak_response',
  {
    title: 'Голосовой ответ',
    description:
      'Озвучить ответ через Yandex GPT + TTS. Режимы: 1) message — вопрос пользователя, GPT генерирует и озвучивает развёрнутый ответ; 2) textToSummarize — текст ответа ассистента, GPT адаптирует для озвучивания. Контексты: default (краткое), coding_interview (алгоритмы, сложность), architecture (system design, trade-offs).',
    inputSchema: {
      message: z
        .string()
        .optional()
        .describe('Вопрос пользователя — Yandex GPT генерирует развёрнутый ответ и озвучивает'),
      textToSummarize: z
        .string()
        .optional()
        .describe('Текст ответа ассистента — Yandex GPT адаптирует под контекст (default: кратко; coding_interview/architecture: развёрнуто) и озвучивает'),
      systemPrompt: z
        .string()
        .optional()
        .describe('Кастомный системный промпт. Переопределяет контекстный промпт'),
      context: z
        .enum(['default', 'coding_interview', 'architecture'])
        .optional()
        .describe('Контекст: default — краткое озвучивание; coding_interview — развёрнуто с алгоритмами и Big O; architecture — развёрнуто с trade-offs и компонентами'),
    },
  },
  async (args) => handleSpeakResponse(args)
);

server.registerTool(
  'health_check',
  {
    title: 'Проверка подключения',
    description:
      'Проверяет, что Yandex GPT и SpeechKit TTS подключены и работают. Возвращает статус по каждому сервису.',
    inputSchema: {},
  },
  async () => handleHealthCheck()
);

server.registerTool(
  'play_sound',
  {
    title: 'Воспроизвести звук',
    description:
      'Воспроизведение звуков на macOS: системные звуки, TTS или аудиофайл. Работает только на macOS.',
    inputSchema: {
      type: z.enum(['system', 'tts', 'file']).describe('Тип: system — системный звук, tts — озвучка текста, file — аудиофайл'),
      name: z.string().optional().describe('Для system: имя звука (Basso, Glass, Hero, Ping и др.)'),
      text: z.string().optional().describe('Для tts: текст для озвучки'),
      path: z.string().optional().describe('Для file: абсолютный путь к аудиофайлу'),
    },
  },
  async (args) => handlePlaySound(args)
);

server.registerTool(
  'playback_control',
  {
    title: 'Остановка / пауза воспроизведения',
    description:
      'Остановить или поставить на паузу текущее воспроизведение голоса (ответа Yandex Voice). Работает только на macOS; действует только для воспроизведения через afplay (WAV).',
    inputSchema: {
      action: z.enum(['stop', 'pause']).describe('stop — остановить, pause — остановить (возобновление не поддерживается)'),
    },
  },
  async (args) => handlePlaybackControl(args)
);

info('MCP server starting (stdio transport)');
const transport = new StdioServerTransport();
await server.connect(transport);
info('MCP server ready');
startPlaybackControlServer();
