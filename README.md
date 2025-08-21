# backup-sync (Bun + TypeScript, Linux)

Однонаправленная синхронизация из локальных папок в несколько целей:
- Локальные диски/папки
- Yandex.Disk (WebDAV)
- GitHub (Contents API)
- Любые внешние системы через shell-команды (пример для rclone).

## Запуск
cp .env.example .env  # и отредактируй
bun install
bun run index.ts

## Конфиг
Смотри config/config.ts — укажи папки-источники и цели.
