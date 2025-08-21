import 'bun-types';
import * as path from 'path';
import chokidar from 'chokidar';
import PQueue from 'p-queue';
import { config } from './config/config';
import { relFromRoots } from './src/utils';
import type { Target } from './src/types';
import { LocalTarget } from './src/targets/LocalTarget';
import { WebDAVTarget } from './src/targets/WebDAVTarget';
import { GitHubTarget } from './src/targets/GitHubTarget';
import { ShellTarget } from './src/targets/ShellTarget';

function buildTargets(): Target[] {
  return config.targets.map(t => {
    if (t.type === 'local') return new LocalTarget(t);
    if (t.type === 'webdav') return new WebDAVTarget(t);
    if (t.type === 'github') return new GitHubTarget(t);
    if (t.type === 'shell') return new ShellTarget(t);
    throw new Error(`Unknown target type: ${(t as any).type}`);
  });
}

async function main() {
  const roots = config.roots.map(r => path.resolve(r));
  const queue = new PQueue({ concurrency: config.concurrency ?? 8 });
  const targets = buildTargets();

  // init
  for (const t of targets) {
    await t.ready();
    console.log(`[init] target ready: ${t.name}`);
  }

  const ignore = config.ignoreGlobs ?? [];
  const watcher = chokidar.watch(roots, {
    persistent: true,
    ignored: ignore,
    ignoreInitial: false, // при старте пройдёмся событиями add/ addDir
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 }
  });

  function enqueueAll(fnName: keyof Target, rel: string, abs?: string) {
    for (const t of targets) {
      queue.add(async () => {
        const label = `[${t.name}] ${String(fnName)} :: ${rel}`;
        try {
          // @ts-ignore
          await t[fnName](rel, abs);
          console.log('OK', label);
        } catch (e: any) {
          console.error('FAIL', label, e.message);
        }
      });
    }
  }

  watcher
    .on('add', (abs) => {
      const { rel } = relFromRoots(roots, abs);
      enqueueAll('uploadFile', rel, abs);
    })
    .on('change', (abs) => {
      const { rel } = relFromRoots(roots, abs);
      enqueueAll('uploadFile', rel, abs);
    })
    .on('unlink', (abs) => {
      const { rel } = relFromRoots(roots, abs);
      enqueueAll('deleteFile', rel);
    })
    .on('addDir', (abs) => {
      const { rel } = relFromRoots(roots, abs);
      enqueueAll('ensureDir', rel);
    })
    .on('unlinkDir', (abs) => {
      const { rel } = relFromRoots(roots, abs);
      enqueueAll('removeDir', rel);
    })
    .on('ready', () => console.log('[watch] ready'))
    .on('error', (err) => console.error('[watch] error', err));

  // держим процесс
  await new Promise(() => { });
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
