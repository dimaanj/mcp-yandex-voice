/**
 * Воспроизведение аудио на macOS (afplay, open, say).
 * Для остановки из чата храним процесс afplay (для open/ogg процесс не контролируется).
 */

import { spawn, type ChildProcess } from 'child_process';
import { existsSync, writeFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { rawPcmToWav } from './wav.js';
import { errorLog } from '../logger.js';

let currentPlaybackProcess: ChildProcess | null = null;

export const MACOS_SOUNDS = [
  'Basso', 'Blow', 'Bottle', 'Frog', 'Funk', 'Glass', 'Hero', 'Morse',
  'Ping', 'Pop', 'Purr', 'Sosumi', 'Submarine', 'Tink',
];

export function playAudioOnMac(audioBuffer: ArrayBuffer, format: string): void {
  if (process.platform !== 'darwin') return;
  stopPlayback();
  const ext = format === 'oggopus' ? 'ogg' : format === 'lpcm' ? 'wav' : 'ogg';
  const tmpPath = join(tmpdir(), `yandex-voice-${Date.now()}.${ext}`);
  try {
    const data = Buffer.from(audioBuffer);
    if (format === 'oggopus') {
      writeFileSync(tmpPath, data);
      spawn('open', [tmpPath], { detached: true, stdio: 'ignore' }).unref();
      currentPlaybackProcess = null;
    } else {
      const wavPath = tmpPath.replace(/\.\w+$/, '.wav');
      const wavBuffer = rawPcmToWav(data, 48000, 1);
      writeFileSync(wavPath, wavBuffer);
      const proc = spawn('/usr/bin/afplay', [wavPath], { detached: true, stdio: 'ignore' });
      currentPlaybackProcess = proc;
      proc.on('exit', () => {
        if (currentPlaybackProcess === proc) currentPlaybackProcess = null;
      });
      proc.unref();
    }
    setTimeout(() => {
      try {
        if (existsSync(tmpPath)) unlinkSync(tmpPath);
        const wavPath = tmpPath.replace(/\.\w+$/, '.wav');
        if (existsSync(wavPath)) unlinkSync(wavPath);
      } catch {
        /* ignore */
      }
    }, 60000);
  } catch (err) {
    errorLog(`playback: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/**
 * Останавливает текущее воспроизведение (только если играет afplay).
 * Для воспроизведения через open (ogg) процесс не контролируется — остановите вручную в приложении.
 */
export function stopPlayback(): boolean {
  if (process.platform !== 'darwin') return false;
  if (!currentPlaybackProcess) return false;
  try {
    currentPlaybackProcess.kill('SIGTERM');
    currentPlaybackProcess = null;
    return true;
  } catch {
    currentPlaybackProcess = null;
    return false;
  }
}

/** Есть ли контролируемый процесс воспроизведения (afplay). */
export function hasActivePlayback(): boolean {
  return currentPlaybackProcess != null;
}

export function runPlayback(cmd: string, args: string[]): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    if (process.platform !== 'darwin') {
      resolve({ ok: false, error: 'Воспроизведение только на macOS' });
      return;
    }
    const proc = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr?.on('data', (d) => { stderr += d.toString(); });
    proc.on('exit', (code) => {
      resolve(code === 0 ? { ok: true } : { ok: false, error: stderr || `exit ${code}` });
    });
  });
}
