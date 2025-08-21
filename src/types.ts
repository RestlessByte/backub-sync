export interface Target {
  name: string;
  ready(): Promise<void>;
  ensureDir(relDir: string): Promise<void>;
  removeDir(relDir: string): Promise<void>;
  uploadFile(relPath: string, absPath: string): Promise<void>;
  deleteFile(relPath: string): Promise<void>;
}
