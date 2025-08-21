import type { Target } from '../types';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import { ensureLocalDir, joinBase } from '../utils';

export class LocalTarget implements Target {
  name: string;
  private destRoot: string;
  private basePath?: string;

  constructor(cfg: { name: string; destRoot: string; basePath?: string; }) {
    this.name = cfg.name;
    this.destRoot = cfg.destRoot;
    this.basePath = cfg.basePath;
  }

  async ready(): Promise<void> {
    await ensureLocalDir(this.destRoot);
  }

  private destOf(relPath: string) {
    const posixRel = relPath.split(path.sep).join('/');
    const within = joinBase(this.basePath, posixRel);
    const abs = path.join(this.destRoot, within);
    return abs;
  }

  async ensureDir(relDir: string): Promise<void> {
    await ensureLocalDir(this.destOf(relDir));
  }

  async removeDir(relDir: string): Promise<void> {
    const p = this.destOf(relDir);
    // удаляем только пустые; глубоко не рвём, чтобы не снести лишнее
    try { await fs.rmdir(p); } catch { /* ignore */ }
  }

  async uploadFile(relPath: string, absPath: string): Promise<void> {
    const dest = this.destOf(relPath);
    await ensureLocalDir(path.dirname(dest));
    await fs.copyFile(absPath, dest);
  }

  async deleteFile(relPath: string): Promise<void> {
    const dest = this.destOf(relPath);
    try { await fs.unlink(dest); } catch { /* ignore */ }
  }
}
