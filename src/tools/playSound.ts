/**
 * Инструмент play_sound: системные звуки, say, afplay.
 */

import { existsSync } from 'fs';
import { MACOS_SOUNDS, runPlayback } from '../audio/index.js';
import { info } from '../logger.js';

type TextContent = { type: 'text'; text: string };
export async function handlePlaySound(args: {
  type?: 'system' | 'tts' | 'file';
  name?: string;
  text?: string;
  path?: string;
}): Promise<{ content: TextContent[]; isError?: boolean }> {
  const { type = 'system', name, text, path } = args || {};
  info('play_sound invoked');

  if (process.platform !== 'darwin') {
    return {
      content: [{ type: 'text', text: 'Воспроизведение звуков доступно только на macOS.' }],
      isError: true,
    };
  }

  if (type === 'system') {
    const soundName = name && MACOS_SOUNDS.includes(name) ? name : 'Glass';
    const soundPath = `/System/Library/Sounds/${soundName}.aiff`;
    const result = await runPlayback('afplay', [soundPath]);
    return {
      content: [{ type: 'text', text: result.ok ? `Воспроизведён звук ${soundName}` : `Ошибка: ${result.error}` }],
      isError: !result.ok,
    };
  }

  if (type === 'tts') {
    const ttsText = (text || '').trim().slice(0, 1000) || 'Ок';
    const result = await runPlayback('say', ['-v', 'Alex', ttsText]);
    return {
      content: [{ type: 'text', text: result.ok ? `Озвучено: ${ttsText}` : `Ошибка: ${result.error}` }],
      isError: !result.ok,
    };
  }

  if (type === 'file') {
    const filePath = (path || '').trim();
    if (!filePath) {
      return {
        content: [{ type: 'text', text: 'Для type=file укажите path — путь к аудиофайлу.' }],
        isError: true,
      };
    }
    if (!existsSync(filePath)) {
      return {
        content: [{ type: 'text', text: `Файл не найден: ${filePath}` }],
        isError: true,
      };
    }
    const result = await runPlayback('afplay', [filePath]);
    return {
      content: [{ type: 'text', text: result.ok ? `Воспроизведён файл ${filePath}` : `Ошибка: ${result.error}` }],
      isError: !result.ok,
    };
  }

  return {
    content: [{ type: 'text', text: 'Неизвестный тип. Используйте: system, tts или file.' }],
    isError: true,
  };
}
