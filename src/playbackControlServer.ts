/**
 * Локальный HTTP-сервер с кнопками Stop/Pause для управления воспроизведением.
 * Открой в браузере http://127.0.0.1:3846 — кнопки вызывают остановку afplay в процессе MCP.
 */

import { createServer, type IncomingMessage, type ServerResponse } from 'http';
import { stopPlayback, hasActivePlayback } from './audio/index.js';
import { info } from './logger.js';

const PORT = 3846;
const HOST = '127.0.0.1';

const HTML_PAGE = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <title>Yandex Voice — управление воспроизведением</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 2rem; max-width: 320px; margin: 0 auto; }
    h1 { font-size: 1.1rem; margin-bottom: 1rem; }
    .buttons { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    button { padding: 0.6rem 1.2rem; font-size: 1rem; cursor: pointer; border-radius: 8px; border: 1px solid #ccc; background: #f5f5f5; }
    button:hover { background: #e8e8e8; }
    button:active { background: #ddd; }
    button.stop { background: #ffebee; border-color: #e57373; }
    button.stop:hover { background: #ffcdd2; }
    .status { margin-top: 1rem; font-size: 0.9rem; color: #666; }
  </style>
</head>
<body>
  <h1>Управление воспроизведением</h1>
  <p class="status">Остановить текущий ответ Yandex Voice (работает только для afplay на macOS).</p>
  <div class="buttons">
    <button class="stop" onclick="control('stop')">Стоп</button>
    <button onclick="control('pause')">Пауза</button>
  </div>
  <p class="status" id="status"></p>
  <script>
    async function control(action) {
      const el = document.getElementById('status');
      el.textContent = '…';
      try {
        const r = await fetch('/' + action);
        const j = await r.json();
        el.textContent = j.ok ? (j.stopped ? 'Воспроизведение остановлено.' : j.message) : (j.error || 'Ошибка');
      } catch (e) {
        el.textContent = 'Ошибка: ' + e.message;
      }
    }
  </script>
</body>
</html>
`;

function sendJson(res: ServerResponse, statusCode: number, body: object): void {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function handleRequest(req: IncomingMessage, res: ServerResponse): void {
  const url = req.url ?? '/';
  const path = url.split('?')[0];

  if (req.method === 'GET' && (path === '/' || path === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML_PAGE);
    return;
  }

  if (req.method === 'GET' && (path === '/stop' || path === '/pause')) {
    if (process.platform !== 'darwin') {
      sendJson(res, 200, { ok: false, error: 'Управление воспроизведением только на macOS.' });
      return;
    }
    const stopped = stopPlayback();
    const active = hasActivePlayback();
    sendJson(res, 200, {
      ok: true,
      stopped,
      message: stopped
        ? 'Воспроизведение остановлено.'
        : !active
          ? 'Нет активного воспроизведения (afplay).'
          : 'Не удалось остановить.',
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
}

export function startPlaybackControlServer(): void {
  if (process.platform !== 'darwin') return;

  const server = createServer(handleRequest);
  server.listen(PORT, HOST, () => {
    info(`Playback control UI: http://${HOST}:${PORT}`);
  });
  server.on('error', (err) => {
    info(`Playback control server failed to bind (port ${PORT}): ${err.message}`);
  });
}
