<p align="center">
  <img src="resources/icon.png" width="120" alt="VSCL Team Parser">
</p>

<h1 align="center">VSCL Team Parser</h1>

<p align="center">
  Экспорт команд турниров VSCL.RU: названия, короткие имена и логотипы.<br>
  Выгрузка логотипов в папку и файл <b>teams.xlsx</b> для импорта в SHUD.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/ВАШ_ЛОГИН/vscl-team-parser?style=flat-square" alt="Release"></a>
  <a href="../../releases"><img src="https://img.shields.io/github/downloads/ВАШ_ЛОГИН/vscl-team-parser/total?style=flat-square" alt="Downloads"></a>
  <img src="https://img.shields.io/badge/platform-Windows-007bff?style=flat-square" alt="Windows">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-28a745?style=flat-square" alt="MIT"></a>
</p>

## Возможности

- **Парсинг** страницы участников турнира VSCL.RU (ссылка или ID): пагинация, ретраи, лимит параллельных запросов, отмена, быстрый режим без захода на страницу каждой команды.
- **Команды**: редактирование Name / ShortName / Country, замена логотипа кликом или перетаскиванием файла.
- **Экспорт логотипов**: PNG с прозрачностью, разрешение 256–2048 px или оригинал, имена файлов — короткое или полное название.
- **Экспорт для SHUD**: `teams.xlsx`, структурно идентичный файлу, который экспортирует сам SHUD, с автоматической проверкой файла после записи.

## Скриншоты

| Парсинг | Команды | Экспорт |
|---|---|---|
| ![](docs/parse.png) | ![](docs/teams.png) | ![](docs/export.png) |

## Установка

Скачайте со страницы [Releases](../../releases/latest):
- `VSCL-Team-Parser-Setup-x.x.x.exe` — установщик;
- `VSCL-Team-Parser-x.x.x-portable.exe` — без установки.

> Сборки не подписаны, поэтому Windows SmartScreen может предупредить: «Подробнее» → «Выполнить в любом случае».

## Разработка

Требуется Node.js 20+.

```bash
git clone https://github.com/ВАШ_ЛОГИН/vscl-team-parser.git
cd vscl-team-parser
npm ci            # если install-скрипты заблокированы: npm ci --allow-scripts=electron,esbuild,sharp
npm run dev       # окно с hot-reload
npm run dist:win  # установщик + portable в release/
```

### Скрипты

| Команда | Действие |
|---|---|
| `npm run dev` | запуск в режиме разработки |
| `npm run build` | сборка main/preload/renderer в `out/` |
| `npm run dist:win` | сборка Windows-установщика |

## Формат teams.xlsx (для разработчиков)

<details>
<summary>Спецификация, снятая с эталонного файла SHUD</summary>

- Лист **«Teams»** (видимый): `Name · ShortName · Country · Logo · LogoBase64`; высота строк данных 75 pt; колонка `LogoBase64` скрыта (width 9) и пуста; в `Logo` — рисунок-якорь `oneCellAnchor editAs="oneCell"`, `from` без отступов, `ext` 100×100 px (952500 EMU).
- Лист **«_assets_teams»** (скрытый): `row · field · part · base64` — логотип в чистом base64 без префикса, кусками по 32 000 символов; `row` — номер строки в «Teams», `field` = `logo`, `part` — с нуля.
- После записи файл проверяется автоматически (`electron/core/verify.ts`), результат — в журнале приложения.

</details>



## Лицензия

[MIT](LICENSE)
