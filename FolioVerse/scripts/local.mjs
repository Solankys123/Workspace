import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const state = join(root, '.wrangler', 'state');
const runtime = join(root, '.wrangler', 'user');
const astro = 'astro/bin/astro.mjs';
const wrangler = 'wrangler/bin/wrangler.js';
const commands = {
  dev: [astro, 'dev', '--host', '127.0.0.1'],
  migrate: [wrangler, 'd1', 'migrations', 'apply', 'folioverse', '--local', '--persist-to', state],
  check: [astro, 'check'],
  build: [astro, 'build'],
  preview: [wrangler, 'dev', '--local', '--config', 'dist/server/wrangler.json',
    '--persist-to', state,
    '--var', 'LOCAL_HTTP:true', '--var', 'REGISTRATION_OPEN:true'],
  test: ['@playwright/test/cli.js', 'test', '--config', 'tests/playwright.config.ts'],
};

const [action, ...args] = process.argv.slice(2);
const command = commands[action];
if (!command) {
  console.error('Choose dev, migrate, check, build, preview, or test.');
  process.exitCode = 1;
} else {
  const env = {
    ...process.env,
    XDG_CONFIG_HOME: join(runtime, 'config'),
    XDG_CACHE_HOME: join(runtime, 'cache'),
    XDG_DATA_HOME: join(runtime, 'data'),
    XDG_STATE_HOME: join(runtime, 'state'),
    WRANGLER_SEND_METRICS: 'false',
    ASTRO_TELEMETRY_DISABLED: '1',
    ASTRO_DEV_BACKGROUND: process.env.ASTRO_DEV_BACKGROUND ?? '0',
  };
  for (const name of ['XDG_CONFIG_HOME', 'XDG_CACHE_HOME', 'XDG_DATA_HOME', 'XDG_STATE_HOME']) {
    mkdirSync(env[name], { recursive: true, mode: 0o700 });
  }

  const [executable, ...defaults] = command;
  const program = join(root, 'node_modules', executable);
  const isolatedServer = (action === 'dev' || action === 'preview') && process.platform !== 'win32';
  const child = spawn(process.execPath, [program, ...defaults, ...args], {
    cwd: root, env, stdio: 'inherit', detached: isolatedServer,
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      try {
        if (isolatedServer && child.pid) process.kill(-child.pid, signal);
        else child.kill(signal);
      } catch (error) {
        if (error.code !== 'ESRCH') throw error;
      }
    });
  }

  child.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  child.on('exit', (code, signal) => {
    process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1);
  });
}
