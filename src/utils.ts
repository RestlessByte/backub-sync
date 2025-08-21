import * as path from 'node:path';
import * as fs from 'node:fs/promises';

export function relFromRoots(roots: string[], absPath: string): { rel: string, root: string } {
  const hit = roots.find(r => absPath.startsWith(path.resolve(r) + path.sep) || absPath === path.resolve(r));
  if (!hit) throw new Error(`Path ${absPath} is outside of configured roots`);
  const rel = path.relative(path.resolve(hit), absPath);
  return { rel, root: hit };
}

export async function ensureLocalDir(absDir: string) {
  await fs.mkdir(absDir, { recursive: true });
}

export function joinBase(base: string | undefined, rel: string): string {
  if (!base || base === '/') return rel;
  return path.posix.join(base.replaceAll('\\', '/'), rel.split(path.sep).join('/'));
}

export async function fileExists(p: string): Promise<boolean> {
  try { await fs.stat(p); return true; } catch { return false; }
}

export function template(cmd: string, vars: Record<string, string>) {
  return cmd.replace(/{(\w+)}/g, (_, k) => vars[k] ?? '');
}
