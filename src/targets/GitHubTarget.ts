import type { Target } from '../types';
import { joinBase } from '../utils';
import * as path from 'node:path';
import { Buffer } from 'node:buffer';

type Cfg = {
  name: string;
  owner: string;
  repo: string;
  branch?: string;
  tokenEnv?: string;
  basePath?: string;
  commitPrefix?: string;
};

export class GitHubTarget implements Target {
  name: string;
  private owner: string;
  private repo: string;
  private branch: string;
  private token: string;
  private basePath?: string;
  private commitPrefix?: string;

  constructor(cfg: Cfg) {
    this.name = cfg.name;
    this.owner = cfg.owner;
    this.repo = cfg.repo;
    this.branch = cfg.branch ?? 'main';
    this.token = Bun.env[cfg.tokenEnv ?? 'GITHUB_TOKEN'] ?? '';
    if (!this.token) throw new Error(`[${this.name}] GITHUB token not provided via env`);
    this.basePath = cfg.basePath;
    this.commitPrefix = cfg.commitPrefix ?? '[sync]';
  }

  async ready(): Promise<void> {
    // no-op
  }

  private remotePath(relPath: string) {
    const posixRel = relPath.split(path.sep).join('/');
    return joinBase(this.basePath, posixRel);
  }

  private async api<T>(method: string, url: string, body?: any): Promise<T> {
    const res = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Accept': 'application/vnd.github+json'
      },
      body: body ? JSON.stringify(body) : undefined
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`[${this.name}] GitHub ${method} ${url} failed: ${res.status} ${txt}`);
    }
    return res.json() as Promise<T>;
  }

  private async getSha(pathInRepo: string): Promise<string | null> {
    const url = `https://api.github.com/repos/${this.owner}/${this.repo}/contents/${encodeURIComponent(pathInRepo)}?ref=${this.branch}`;
    const res = await fetch(url, {
      headers: { 'Authorization': `Bearer ${this.token}`, 'Accept': 'application/vnd.github+json' }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`[${this.name}] GitHub GET failed: ${res.status} ${await res.text()}`);
    const j = await res.json() as any;
    return j.sha ?? null;
  }

  async ensureDir(_relDir: string): Promise<void> {
    // Папки как сущность GitHub Contents не создает. Игнор.
  }

  async removeDir(_relDir: string): Promise<void> {
    // Не реализуем безопасно. Игнор.
  }

  async uploadFile(relPath: string, absPath: string): Promise<void> {
    const inRepo = this.remotePath(relPath);
    const content = await Bun.file(absPath).arrayBuffer();
    const b64 = Buffer.from(content).toString('base64');
    const sha = await this.getSha(inRepo);
    const url = `https://api.github.com/repos/${this.owner}/${this.repo}/contents/${encodeURIComponent(inRepo)}`;
    const msg = `${this.commitPrefix} upsert ${inRepo}`;
    await this.api('PUT', url, { message: msg, content: b64, branch: this.branch, sha: sha ?? undefined });
  }

  async deleteFile(relPath: string): Promise<void> {
    const inRepo = this.remotePath(relPath);
    const sha = await this.getSha(inRepo);
    if (!sha) return; // уже нет
    const url = `https://api.github.com/repos/${this.owner}/${this.repo}/contents/${encodeURIComponent(inRepo)}`;
    const msg = `${this.commitPrefix} delete ${inRepo}`;
    await this.api('DELETE', url, { message: msg, branch: this.branch, sha });
  }
}
