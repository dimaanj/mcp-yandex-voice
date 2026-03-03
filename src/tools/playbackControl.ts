/**
 * Инструмент playback_control: остановка и пауза воспроизведения из чата.
 */

import { stopPlayback, hasActivePlayback } from '../audio/index.js';
import { info } from '../logger.js';

type TextContent = { type: 'text'; text: string };

export async function handlePlaybackControl(args: {
  action: 'stop' | 'pause';
}): Promise<{ content: TextContent[]; isError?: boolean }> {
  const { action } = args || {};
  info(`playback_control invoked: action=${action}`);

  if (process.platform !== 'darwin') {
    return {
      content: [{ type: 'text', text: 'Управление воспроизведением доступно только на macOS.' }],
      isError: true,
    };
  }

  if (action === 'stop' || action === 'pause') {
    const stopped = stopPlayback();
    if (stopped) {
      const msg = action === 'pause'
        ? 'Воспроизведение остановлено (пауза с возобновлением для afplay не поддерживается).'
        : 'Воспроизведение остановлено.';
      return { content: [{ type: 'text', text: msg }] };
    }
    const noProcess = !hasActivePlayback();
    const text = noProcess
      ? 'Нет активного воспроизведения, которое можно остановить. Либо трек уже закончился, либо воспроизведение идёт через приложение по умолчанию (OGG) — остановите вручную.'
      : 'Не удалось остановить воспроизведение.';
    return { content: [{ type: 'text', text }], isError: !noProcess };
  }

  return {
    content: [{ type: 'text', text: 'Укажите action: stop или pause.' }],
    isError: true,
  };
}
