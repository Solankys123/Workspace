import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { test as base } from '@playwright/test';

const appDirectory = fileURLToPath(new URL('../..', import.meta.url));
const wrangler = join(appDirectory, 'node_modules/wrangler/bin/wrangler.js');

async function freePort() {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const address = socket.address();
  if (!address || typeof address === 'string') throw new Error('No TCP address for local test');
  const closed = once(socket, 'close');
  socket.close();
  await closed;
  return address.port;
}

export class TestApp {
  child: ChildProcess | undefined;
  readonly origin: string;

  constructor(readonly port: number, readonly directory: string) {
    this.origin = `http://127.0.0.1:${port}`;
  }

  get statePath() {
    return join(this.directory, 'state');
  }

  get environment() {
    return {
      ...process.env,
      WRANGLER_SEND_METRICS: 'false',
      XDG_CONFIG_HOME: join(this.directory, 'config'),
      XDG_CACHE_HOME: join(this.directory, 'cache'),
    };
  }

  migrate() {
    const migration = spawnSync(process.execPath, [
      wrangler, 'd1', 'migrations', 'apply', 'folioverse', '--local', '--persist-to', this.statePath,
    ], { cwd: appDirectory, env: this.environment, encoding: 'utf8' });
    if (migration.status !== 0) {
      throw new Error(`Could not migrate the isolated FolioVerse database\n${migration.stderr}`);
    }
  }

  async start() {
    const child = spawn(process.execPath, [
      wrangler, 'dev', '--local', '--config', 'dist/server/wrangler.json',
      '--ip', '127.0.0.1', '--port', String(this.port), '--persist-to', this.statePath,
      // Use an ephemeral inspector port without enumerating host network interfaces.
      '--inspector-port', '0',
      '--var', 'LOCAL_HTTP:true', '--var', 'REGISTRATION_OPEN:true',
      '--no-show-interactive-dev-session',
    ], {
      cwd: appDirectory,
      env: this.environment,
      detached: process.platform !== 'win32',
      stdio: 'ignore',
    });
    this.child = child;
    let launchError: Error | undefined;
    child.once('error', (error) => { launchError = error; });

    const deadline = Date.now() + 25_000;
    while (Date.now() < deadline) {
      if (launchError) throw launchError;
      if (child.exitCode !== null) throw new Error(`Wrangler dev exited with status ${child.exitCode}`);
      try {
        const response = await fetch(`${this.origin}/api/v1/owner/session`, { signal: AbortSignal.timeout(500) });
        await response.body?.cancel();
        if (response.status === 401) return;
      } catch {
        // The worker may still be starting.
      }
      await delay(150);
    }
    throw new Error('The built Worker did not recognise an anonymous owner-session request before the startup deadline');
  }

  signal(child: ChildProcess, signal: NodeJS.Signals) {
    try {
      if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, signal);
      else child.kill(signal);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error;
    }
  }

  async stop() {
    const child = this.child;
    this.child = undefined;
    if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
    const closed = once(child, 'close');
    if (process.platform === 'win32') {
      // Wrangler launches workerd descendants; stopping only Node leaves SQLite handles open.
      const killed = spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, encoding: 'utf8' });
      if (killed.status !== 0 && child.exitCode === null) this.signal(child, 'SIGTERM');
    } else {
      this.signal(child, 'SIGTERM');
    }
    const escalation = setTimeout(() => this.signal(child, 'SIGKILL'), 5_000);
    escalation.unref();
    try {
      await closed;
      if (process.platform === 'win32') await delay(500);
    } finally {
      clearTimeout(escalation);
    }
  }

  async restart() {
    await this.stop();
    await this.start();
  }
}

export const test = base.extend<{ app: TestApp }>({
  app: async ({}, use) => {
    const port = await freePort();
    const directory = await mkdtemp(join(tmpdir(), 'folioverse-test-'));
    const app = new TestApp(port, directory);
    try {
      app.migrate();
      await app.start();
      await use(app);
    } finally {
      await app.stop();
      try {
        await rm(directory, { recursive: true, force: true, maxRetries: 12, retryDelay: 250 });
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        // Each test owns a unique OS temporary directory. On Windows, a transient
        // SQLite handle can outlive the stopped process tree. Report the leftover
        // directory explicitly without turning a successful assertion into a failure.
        // Never suppress application errors, shutdown errors, or other cleanup errors.
        if (process.platform !== 'win32' || (code !== 'EBUSY' && code !== 'EPERM')) throw error;
        console.warn(`[test cleanup] Windows retained a locked temporary directory: ${directory} (${code}). Remove it after the lock is released.`);
      }
    }
  },
  baseURL: async ({ app }, use) => {
    await use(app.origin);
  },
});

export { expect } from '@playwright/test';
