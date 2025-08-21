import type { Target } from '../types';
import { template, joinBase } from '../utils';
import * as path from 'node:path';

type Cfg = {
  name: string;
  copyFileCmd: string;
  deleteFileCmd: string;
  makeDirCmd?: string;
  removeDirCmd?: string;
  destRoot?: string;
  basePath?: string;
  env?: Record<string, string>;
};

export class ShellTarget implements Target {
  name: string;
  private cfg: Cfg;

  constructor(cfg: Cfg) {
    this.name = cfg.name;
    this.cfg = cfg;
  }

  async ready(): Promise<void> {
    // no-op
  }

  private ctx(rel: string, abs: string) {
    const relPosix = rel.split(path.sep).join('/');
    const dest = this.cfg.destRoot ?? '';
    const within = joinBase(this.cfg.basePath, relPosix);
    const vars = { abs, rel: within, dest };
    return vars;
  }

  private async run(cmd: string, vars: Record<string, string>) {
    const rendered = template(cmd, vars);
    const proc = Bun.spawn(['bash', '-lc', rendered], {
      env: { ...process.env, ...(this.cfg.env ?? {}) },
      stdout: 'pipe',
      stderr: 'pipe'
    });
    const out = await new Response(proc.stdout).text();
    const err = await new Response(proc.stderr).text();
    const code = await proc.exited;
    if (code !== 0) {
      throw new Error(`[${this.name}] Command failed (${code}): ${rendered}\n${err || out}`);
    }
  }

  async ensureDir(relDir: string): Promise<void> {
    if (!this.cfg.makeDirCmd) return;
    await this.run(this.cfg.makeDirCmd, this.ctx(relDir, ''));
  }

  async removeDir(relDir: string): Promise<void> {
    if (!this.cfg.removeDirCmd) return;
    await this.run(this.cfg.removeDirCmd, this.ctx(relDir, ''));
  }

  async uploadFile(relPath: string, absPath: string): Promise<void> {
    await this.ensureDir(relPath.substring(0, relPath.lastIndexOf('/')) || '/');
    await this.run(this.cfg.copyFileCmd, this.ctx(relPath, absPath));
  }

  async deleteFile(relPath: string): Promise<void> {
    await this.run(this.cfg.deleteFileCmd, this.ctx(relPath, ''));
  }
}
