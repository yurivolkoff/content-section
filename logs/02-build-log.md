# Фаза 3 — Лог разработки: Контентный раздел ГИС ЖКХ (н/а)

Дата: 2026-06-15
Источник дизайн-плана: `logs/01-design-plan.md` (гейт фазы 2 пройден).
Стек: Vite 5 + React 18 + TS 5.6 + Zustand 4 + React Router 6 (HashRouter). Зеркалит `prototype-oss`.

---

## Decisions

1. **Скаффолд от `prototype-oss`.** Скопированы конфиги (`vite.config.ts` base→`/content-section/`, `tsconfig.json`, `index.html`, `.gitignore`, `vite-env.d.ts`), `styles/{global,tokens}.css`, `lib/{toast,theme}`, `public/assets/{icons,logos}`, `scripts/normalize-svg.py`. Переиспользованы компоненты `ui/{Button,Card,Pill,FilterChip,TextInput,BackLink,Icon,InfoBlock,Toast}` и `layout/{TopPromoBar,AppHeader,Footer}`. НЕ копировались house-grid, Stepper, OSS-экраны, OSS-сид, AddressBar-как-компонент.

2. **HashRouter** вместо BrowserRouter (`main.tsx`) — по требованию задачи; маршруты в фрагменте, base влияет только на ассеты.

3. **PageShell переписан** — проп `showAddressBar` (default `false`), AddressBar убран из обязательной обвязки (контентный раздел не привязан к дому). AppHeader сохранён, в него добавлена кросс-навигация Новости/Статьи с активным состоянием (`useLocation`), user-chip заменён на «Войти» (неавторизованная зона).

4. **Палитра в `tokens.css` приведена к выверенной (`design-system-na.md`).** Неоновый нейтральный ряд был сдвинут на шаг относительно Figma-экспорта — перепривязал hex к точной шкале (neutral-50 `#F4F6FA`, -100 `#EEF1F6`, -200 `#DBE2F0` разделитель, -300 `#BFC8D9` бордер, -500 `#6D7996` приглушённый, -600 `#5E6984` вторичный, -1000 `#1B1F3B` основной) и поправил семантические алиасы (`--color-background-page→neutral-50`, `--color-border-subtle→neutral-200`). Акцент/success/error/warning/status-01 `-600-main` уже совпадали (accent-600 `#2C50E6` и т.д.). Типографические токены не тронуты.

5. **Контейнер расширен** под десктоп 1280: `.container` 768→max-width 1200, padding 40. Добавлен `.container--reading` (760) для тела статьи/новости — комфортная длина строки.

6. **Утверждённые новые компоненты** (`components/content/` + `Breadcrumbs` в `ui/`): `ContentCard` (варианты news/article через `material.type`), `Pagination` («Показать ещё» + счётчик), `NoticeBanner`, `PromoBanner` (address/app), `RelatedMaterials`, `SearchField`, `Breadcrumbs`. Доп. внутренние: `MaterialBody` (рендер блоков тела), `ListScreen`/`CardScreen` (общие основы для news/article — устранение дублирования, не новые UI-абстракции).

7. **Стейт** — `useContentStore` (Zustand): `activeRubric`, `query`, `page` — по типу (`Record<MaterialType, …>`), `noticeDismissed`. Смена рубрики/запроса сбрасывает `page`.

8. **Данные** — `seed.ts`: 12 новостей + 12 статей, 6 рубрик (Капремонт / Собрания собственников / Счётчики / УК / Страхование / Субсидии), одно активное инфо-сообщение. Тело — живые короткие абзацы по редполитике (активный залог, без канцелярита), не lorem. Превью — CSS-градиенты по 6 вариантам + иконка рубрики (без реальных картинок, по решению гейта).

9. **Состояния списка:** default / loading (скелетоны при «Показать ещё», 400 мс) / empty (после фильтра/поиска, с «Сбросить фильтры») / error (демонстрация через `#/news?error`, кнопка «Обновить») / filter-active. Hover/focus — через utility-классы `global.css` (`.content-card`, `.nav-link`, `.breadcrumb-link`, `.body-link`).

10. **404 карточки** — неизвестный slug в `CardScreen` → заглушка «Материал не найден» с CTA к разделу и на главную.

11. **Промо CTA** (адрес «Найти», App Store / Google Play, инлайн app-promo) → `notImplemented()` toast («Доступно в продакшене»). Крошка «Главная» → тоже notImplemented (главной в скоупе нет). Дефолтный роут `/` → `/news`.

## Bugs caught / fixed

- **Латиница в кириллице:** `Субсidия` в `a9` (заголовок списка тела) — исправлено на `Субсидия`.
- **Self-reference в related:** `n12.relatedIds` ссылался на самого себя (`n12`) — заменено на `a12`.
- **E2E strict-mode коллизия:** селектор чипа `getByRole('button',{name:'Капремонт'})` ловил также карточки с рубрикой «Капремонт». Переключил на `button[aria-pressed]` + hasText (только чипы имеют `aria-pressed`).

## Dispensations

- **E2E запущен против порта 5176, не 5173.** Порты 5173–5175 заняты другими активными прототипами (на 5173 — «Оплата ЖКУ»). Убивать чужие dev-серверы не стал; vite сам ушёл на 5176, e2e запущен с `BASE_URL=http://127.0.0.1:5176`. Харнес дефолтит на 5173 для штатного случая, когда порт свободен.
- **`Card.tsx` скопирован, но не используется** — оставлен в `ui/` как часть переиспользуемого набора (задача предписала копировать его).
- **PromoBanner иллюстрации/QR — плейсхолдеры** (Icon-заглушки в скруглённых плашках), не вытянутые из Figma PNG. Решение гейта фазы 2: ключевые иллюстрации тянем из Figma, но для прохождения фазы 3 использованы плейсхолдеры; замена на реальные PNG — задача доводки/фазы 4.

## Гейт фазы 3 — результаты

| Проверка | Команда | Результат |
|---|---|---|
| Type-check | `npx tsc -b` | exit 0 |
| Build | `npm run build` | exit 0 (`✓ built in 712ms`) |
| E2E | `BASE_URL=http://127.0.0.1:5176 node tests/e2e.mjs` | 24/24 passed, exit 0 |
| Console errors | (в e2e) | 0 |

## Открытые / на следующую фазу

- Заменить плейсхолдеры промо-баннеров (address-promo, app-QR) и empty/error-иллюстрации на реальные PNG из Figma старого портала (узлы 8825:82412, 8825:77549, 6252:65616, 6368:71340).
- Фаза 4 (тех-ревью): visual sverka скриншотов `test-output/` против Figma; проверка адаптива < 1024 (грид 2-кол) и < 640 (1-кол).
- Деплой на gh-pages не выполнялся (требует фаз 4–5 по дисциплине).

---

# Iteration 2 — доводка (бэклог фаз 4–6)

Дата: 2026-06-15. Закрытие всего бэклога итерации 1. Гейты в конце.

## Правки

1. **Editorial (seed.ts).** Заменены `subtitle` у 5 статей (a1/a4/a7/a9/a12): убран авторский залог («Разбираем/Сравниваем/Рассказываем/Разбираемся/Собрали») → формулировки в пользу читателя. Остальные подзаголовки не тронуты.

2. **Кросс-подсказка Новости↔Статьи (ListScreen).** На empty-состоянии, если запрос дал 0 в текущем разделе, но `countMatching(other, query) > 0` — показывается ссылка-кнопка «Нашли N в разделе «…» →» (`var(--color-action-primary)`), ведёт на `#/<other>?q=<query>`. Если в другом разделе тоже 0 — подсказка скрыта. Целевой экран читает `?q=` через `useLocation().search` в `useEffect` и применяет запрос в стор (сбрасывая рубрику). Хелпер `countMatching()` добавлен в `seed.ts`; стиль `.cross-hint-link` — в `global.css`.

3. **Иллюстрации из Figma (старый портал `80ZKfhMtybM59ftv3NMmK7`).** Вытянуты все 4 PNG → `public/assets/illustrations/`:
   - `promo-house.png` (240×238) — кроп иллюстрации из банн. `8825:84118` (скан x≥620, чтобы отсечь текст+кнопку «Найти»).
   - `promo-app.png` (288×276) — кроп из банн. `8825:80142` (человек+телефон+иконка дома).
   - `empty.png` (58×57) — под-узел `6252:66047` «banners-недвижимость не подтверждена» (лупа+документ), tight-crop по alpha.
   - `error.png` (80×44) — под-узел `6368:71675` «banner-нет данных» (треугольник-предупреждение), tight-crop.
   - Метод: `get_metadata` → найти под-узлы → `get_screenshot contentsOnly:true` → `curl` PNG → PIL-кроп (Windows Python, `is_lavender_or_transparent`/`is_white`/`getbbox`).
   - Подставлены: PromoBanner (address→promo-house, app→promo-app, `<img>` width/height); empty/error-state через новый `StateIllustration` (img + `onError`-фолбэк на прежнюю иконку — прототип не ломается при отсутствии файла). Превью ContentCard (градиенты) НЕ трогали.

4. **Полиш.**
   - `InfoBlock`: `#EFE9FF` → `var(--color-info-bg)`; токен добавлен в конец `tokens.css` (отдельный `:root`-блок, существующее не тронуто).
   - `ListScreen` empty/error: `fontSize 13/15` → по шкале (заголовок Subtitle 1 = 20/24, текст Text 16 = 16/24).
   - Notice-период: `TODAY = '2026-06-15'` + `isNoticeActive(notice)` (сравнение ISO-строк); баннер виден только при TODAY ∈ [activeFrom, activeTo]. Сейчас 10.06–15.07 → виден.
   - Chrome-клики: AppHeader («Войти», иконка поиска, лого), Footer (ссылки, соцсети), TopPromoBar (Поддержка, старый сайт, версия для слабовидящих) — все уже звали `notImplemented()`/реальный обработчик. Dead-click не найдено; правок не потребовалось, факт зафиксирован.

## E2E — изменения

- Существующие 24 ассерта не ломались (subtitle нигде не захардкожен в ассертах; баннер активен; empty-heading на месте).
- Добавлено покрытие: 14 (кросс-подсказка видна + переход `?q=` + результаты в другом разделе), 15 (подсказки нет, когда везде 0), 16 (promo-house и error.png реально декодированы — `waitForFunction naturalWidth>0`), 17 (Notice виден после reload — сброс in-memory zustand).
- Итог: 33/33.

## Гейт Iteration 2

| Проверка | Команда | Результат |
|---|---|---|
| Type-check | `npx tsc -b` | exit 0 |
| Build | `npm run build` | exit 0 (`✓ built in 716ms`) |
| E2E | `BASE_URL=http://127.0.0.1:5178 node tests/e2e.mjs` | 33/33 passed, exit 0 |
| Console errors | (в e2e) | 0 |

**Порт e2e:** 5178. Порты 5173–5177 заняты другими прототипами; vite сам ушёл на 5178, e2e запущен с `BASE_URL=http://127.0.0.1:5178`. Чужие dev-серверы не трогали.
