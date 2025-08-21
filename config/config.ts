/**
* Main config. Here we specify:
* - which local folders to look at (roots)
* - list of targets (targets)
*
* IMPORTANT: The behavior goes from locale to backups (one-way).
 * Changed/deleted locally -> will be applied for all purposes.
 *
* GitHub uses the Contents API (requires GITHUB_TOKEN).
 * For Yandex.Disk uses WebDAV (url, login, password).
 * For iCloud/Mega/other — via ShellTarget (example with rclone).
 */
export type TargetConfig =
  | {
    type: 'local';
    name: string;
    destRoot: string;   // path
    basePath?: string;  // prefix
  }
  | {
    type: 'webdav';
    name: string;
    url: string;           // example: 'https://webdav.yandex.ru'
    username: string;
    password: string;
    basePath?: string;     // example: '/backup'
  }
  | {
    type: 'github';
    name: string;
    owner: string;
    repo: string;
    branch?: string;       // default main
    tokenEnv?: string;     // name token
    basePath?: string;     // path repositories
    commitPrefix?: string; // prefix commit
  }
  | {
    type: 'shell';
    name: string;
    /**
   * Commands for COPY/DELETE/MAKEDIR/REMOVEDIR.
     * Available in the templates:
     * - {abs} the absolute path of the source file/folder
     *  - {rel}  relative path from the root of the source
     * - {dest} the root path in the target (the basePath is applied by itself)
     */
    copyFileCmd: string;     // example: rclone copyto "{abs}" "yadisk:{dest}/{rel}"
    deleteFileCmd: string;   // example: rclone deletefile "yadisk:{dest}/{rel}"
    makeDirCmd?: string;     // example: rclone mkdir "yadisk:{dest}/{rel}"
    removeDirCmd?: string;   // example: rclone rmdir "yadisk:{dest}/{rel}"
    destRoot?: string;       // logic root (example, bucket/dir)
    basePath?: string;
    env?: Record<string, string>;
  };

export type Config = {
  roots: string[];
  ignoreGlobs?: string[];
  concurrency?: number;
  targets: TargetConfig[];
};

export const config: Config = {
  roots: [
    // added self options
    '/home/USER/main',
    '/home/USER/project'
  ],
  ignoreGlobs: [
    '**/node_modules/**',
    '**/.git/**',
    '**/.DS_Store'
  ],
  concurrency: 8,
  targets: [
    {
      type: 'local',
      name: 'local-hdd',
      destRoot: '/mnt/backup-hdd',
      basePath: 'mirror'
    },
    {
      type: 'webdav',
      name: 'yandex-disk',
      url: 'https://webdav.yandex.ru',
      username: process.env.WEBDAV_USERNAME ?? 'login',
      password: process.env.WEBDAV_PASSWORD ?? 'password',
      basePath: '/backup'
    },
    {
      type: 'github',
      name: 'github-repo',
      owner: 'RestlessByte',
      repo: 'backup-mirror',
      branch: 'main',
      tokenEnv: 'GITHUB_TOKEN',
      basePath: 'mirror',
      commitPrefix: '[sync]'
    },
    {
      type: 'shell',
      name: 'rclone-remote',
      copyFileCmd: 'rclone copyto "{abs}" "remote:{dest}/{rel}"',
      deleteFileCmd: 'rclone deletefile "remote:{dest}/{rel}"',
      makeDirCmd: 'rclone mkdir "remote:{dest}/{rel}"',
      removeDirCmd: 'rclone rmdir "remote:{dest}/{rel}"',
      destRoot: 'my-backups',
      basePath: 'mirror',
      env: {}
    }
  ]
};
