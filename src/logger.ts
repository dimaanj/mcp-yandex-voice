/**
 * Логирование MCP-сервера.
 * Важно: только stderr. Stdout занят протоколом MCP (JSON-RPC), вывод в stdout ломает клиента.
 */

const PREFIX = '[mcp-yandex-voice]';

export function info(msg: string): void {
  console.error(`${PREFIX} ${msg}`);
}

export function errorLog(msg: string): void {
  console.error(`${PREFIX} ERROR: ${msg}`);
}
