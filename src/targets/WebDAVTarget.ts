import type { Target } from '../types';
import { createClient, WebDAVClient } from 'webdav';
import { joinBase } from '../utils';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';

export class WebDAVTarget implements Target {
  name: string;
  private client: WebDAVClient;
  private basePath?: string;

  constructor(cfg: { name: string; url: string; username: string; password: string; basePath?: string }) {
    this.name = cfg.name;
    this.client = createClient(cfg.url, { username: cfg.username, password: cfg.password });
    this.basePath = cfg.basePath;
  }

  async ready(): Promise<void> {
    // no-op
  }

  private remotePath(relPath: string) {
    const asPosix = relPath.split(path.sep).join('/');
    return joinBase(this.basePath, asPosix);
  }

  async ensureDir(relDir: string): Promise<void> {
    const dir = this.remotePath(relDir);
    // создаём путь рекурсивно
    const parts = dir.split('/').filter(Boolean);
    let cur = '';
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : `/${part}`;
      try { await this.client.createDirectory(cur); } catch { /* ignore */ }
    }
  }

  async removeDir(relDir: string): Promise<void> {
    const dir = this.remotePath(relDir);
    try { await this.client.deleteFile('/' + dir.replace(/^\/?/, '')); } catch { /* ignore */ }
  }

  async uploadFile(relPath: string, absPath: string): Promise<void> {
    const remote = this.remotePath(relPath);
    await this.ensureDir(remote.substring(0, remote.lastIndexOf('/')) || '/');
    const data = await fs.readFile(absPath);
    await this.client.putFileContents('/' + remote.replace(/^\/?/, ''), data, { overwrite: true });
  }

  async deleteFile(relPath: string): Promise<void> {
    const remote = this.remotePath(relPath);
    try { await this.client.deleteFile('/' + remote.replace(/^\/?/, '')); } catch { /* ignore */ }
  }
}
