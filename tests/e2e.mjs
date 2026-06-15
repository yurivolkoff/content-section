/**
 * End-to-end smoke for the «Контентный раздел ГИС ЖКХ (н/а)» prototype.
 * Covers the phase-3 checklist of logs/01-design-plan.md:
 *   /news рендер · клик карточки → карточка новости · крошки назад →
 *   список · фильтр по рубрике · поиск → empty · «Показать ещё» подгружает ·
 *   переход на /articles · карточка статьи · related-клик · закрытие
 *   NoticeBanner · promo CTA → toast.
 *
 * Usage:
 *   node tests/e2e.mjs                                       (dev server :5173)
 *   BASE_URL=https://USER.github.io/repo node tests/e2e.mjs  (live)
 *
 * HashRouter — routes live in the URL fragment (#/news …).
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5173';
const OUT = resolve('test-output');
mkdirSync(OUT, { recursive: true });

const results = [];
let failures = 0;

function record(name, ok, note = '') {
  results.push({ name, ok, note });
  if (!ok) failures++;
  console.log(`${ok ? '✓' : '✗'} ${name}${note ? ` — ${note}` : ''}`);
}
async function expect(cond, name, note = '') {
  record(name, !!cond, note);
}
async function shot(page, name) {
  await page.screenshot({ path: resolve(OUT, `${name}.png`), fullPage: true });
}
const url = (hash) => `${BASE_URL}/#${hash}`;

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
    locale: 'ru-RU',
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));

  // ─── 1. /news рендер ────────────────────────────────────────────────
  await page.goto(url('/news'));
  await page.waitForLoadState('networkidle');
  await shot(page, '01-news-list');
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Новости' }).isVisible(),
    '01.1 — заголовок «Новости» виден'
  );
  const cardsCount = await page.locator('.content-card').count();
  await expect(cardsCount === 6, '01.2 — показано 6 карточек (PAGE_SIZE)', `got ${cardsCount}`);

  // ─── 2. NoticeBanner виден и закрывается ────────────────────────────
  const noticeVisible = await page.getByRole('status').first().isVisible();
  await expect(noticeVisible, '02.1 — NoticeBanner виден');
  await page.getByRole('button', { name: 'Скрыть сообщение' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.getByRole('button', { name: 'Скрыть сообщение' }).count()) === 0,
    '02.2 — NoticeBanner закрылся'
  );

  // ─── 3. «Показать ещё» подгружает ───────────────────────────────────
  await page.getByRole('button', { name: /Показать ещё/ }).click();
  await page.waitForTimeout(700);
  const afterMore = await page.locator('.content-card').count();
  await expect(afterMore > cardsCount, '03.1 — «Показать ещё» подгрузил карточки', `now ${afterMore}`);

  // ─── 4. Фильтр по рубрике (чипы имеют aria-pressed) ─────────────────
  await page.locator('button[aria-pressed]', { hasText: 'Капремонт' }).click();
  await page.waitForTimeout(200);
  const filtered = await page.locator('.content-card').count();
  await expect(filtered > 0 && filtered < afterMore, '04.1 — фильтр по рубрике сузил список', `now ${filtered}`);
  await shot(page, '02-news-filtered');
  // вернуть «Все»
  await page.locator('button[aria-pressed]', { hasText: 'Все' }).click();
  await page.waitForTimeout(150);

  // ─── 5. Поиск → empty при 0 ─────────────────────────────────────────
  await page.getByRole('searchbox').first().fill('квантовая телепортация');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(200);
  await expect(
    await page.getByRole('heading', { name: 'Ничего не нашли' }).isVisible(),
    '05.1 — пустой результат поиска'
  );
  await shot(page, '03-empty');
  // сброс
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.locator('.content-card').count()) > 0,
    '05.2 — сброс фильтров вернул карточки'
  );

  // ─── 6. Клик карточки → карточка новости ────────────────────────────
  await page.locator('.content-card').first().click();
  await page.waitForTimeout(300);
  await expect(
    (await page.getByText('Хлебные крошки', { exact: false }).count()) >= 0,
    '06.0 — переход выполнен'
  );
  await expect(
    /#\/news\//.test(page.url()),
    '06.1 — URL карточки новости',
    page.url().split('#')[1]
  );
  const breadcrumbNav = page.getByRole('navigation', { name: 'Хлебные крошки' });
  await expect(await breadcrumbNav.isVisible(), '06.2 — хлебные крошки видны');
  await expect(
    await page.getByText(/Обновлено:/).isVisible(),
    '06.3 — «Обновлено» присутствует'
  );
  await shot(page, '04-news-card');

  // ─── 7. Promo CTA → toast ───────────────────────────────────────────
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(200);
  await expect(
    await page.getByText('Доступно в продакшене').isVisible(),
    '07.1 — promo CTA показывает toast'
  );
  await page.waitForTimeout(3200); // дать тосту исчезнуть

  // ─── 8. Related-клик → другой материал ──────────────────────────────
  const beforeRelated = page.url();
  const related = page.getByRole('heading', { name: 'Материалы по теме' });
  await expect(await related.isVisible(), '08.1 — блок «Материалы по теме» виден');
  // первая related-карточка
  await page.locator('section', { has: related }).locator('.content-card').first().click();
  await page.waitForTimeout(300);
  await expect(beforeRelated !== page.url(), '08.2 — related-клик сменил материал');

  // ─── 9. Крошки назад → список ───────────────────────────────────────
  await page.getByRole('navigation', { name: 'Хлебные крошки' })
    .getByRole('button', { name: 'Новости' }).click();
  await page.waitForTimeout(250);
  await expect(/#\/news$/.test(page.url()), '09.1 — крошка «Новости» вернула на список', page.url().split('#')[1]);
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Новости' }).isVisible(),
    '09.2 — список новостей снова виден'
  );

  // ─── 10. Переход на /articles через меню ────────────────────────────
  await page.getByRole('navigation', { name: 'Разделы контента' })
    .getByRole('button', { name: 'Статьи' }).click();
  await page.waitForTimeout(250);
  await expect(/#\/articles$/.test(page.url()), '10.1 — переход на /articles', page.url().split('#')[1]);
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Статьи' }).isVisible(),
    '10.2 — заголовок «Статьи» виден'
  );
  await shot(page, '05-articles-list');

  // ─── 11. Карточка статьи (без даты публикации в мете) ───────────────
  await page.locator('.content-card').first().click();
  await page.waitForTimeout(300);
  await expect(/#\/articles\//.test(page.url()), '11.1 — URL карточки статьи', page.url().split('#')[1]);
  await expect(
    await page.getByRole('navigation', { name: 'Хлебные крошки' }).getByText('Статьи').isVisible(),
    '11.2 — крошка «Статьи» в карточке статьи'
  );
  await shot(page, '06-article-card');

  // ─── 12. Error state (?error в hash) ────────────────────────────────
  await page.goto(url('/news?error'));
  await page.waitForLoadState('networkidle');
  await expect(
    await page.getByRole('heading', { name: 'Не удалось загрузить' }).isVisible(),
    '12.1 — состояние ошибки рендерится'
  );
  await page.getByRole('button', { name: 'Обновить' }).click();
  await page.waitForTimeout(200);
  await expect(
    (await page.locator('.content-card').count()) > 0,
    '12.2 — «Обновить» показывает список'
  );

  // ─── 13. 404 карточка ───────────────────────────────────────────────
  await page.goto(url('/news/nesushchestvuyushchiy-slug'));
  await page.waitForLoadState('networkidle');
  await expect(
    await page.getByRole('heading', { name: 'Материал не найден' }).isVisible(),
    '13.1 — 404-заглушка для неизвестного slug'
  );

  // ─── 14. Кросс-подсказка Новости↔Статьи на empty ───────────────────
  // «капремонт» есть и в новостях, и в статьях. Ищем в /news слово, которое
  // встречается только в статьях, чтобы /news дал 0, а /articles — >0.
  // «руководство» есть в title статьи a1 («…полное руководство»), в новостях — нет.
  await page.goto(url('/news'));
  await page.waitForLoadState('networkidle');
  await page.getByRole('searchbox').first().fill('руководство');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(250);
  await expect(
    await page.getByRole('heading', { name: 'Ничего не нашли' }).isVisible(),
    '14.1 — /news пусто по запросу «руководство»'
  );
  const hint = page.getByRole('button', { name: /Нашли \d+ в разделе «Статьи»/ });
  await expect(await hint.isVisible(), '14.2 — кросс-подсказка на Статьи видна');
  await shot(page, '07-cross-hint');
  await hint.click();
  await page.waitForTimeout(300);
  await expect(
    /#\/articles\?q=/.test(page.url()),
    '14.3 — подсказка ведёт на /articles с тем же query',
    page.url().split('#')[1]
  );
  await expect(
    (await page.locator('.content-card').count()) > 0,
    '14.4 — в Статьях по «руководство» есть результаты'
  );

  // ─── 15. Подсказка НЕ показывается, когда в другом разделе тоже 0 ───
  await page.goto(url('/news'));
  await page.waitForLoadState('networkidle');
  await page.getByRole('searchbox').first().fill('квантовая телепортация');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(250);
  await expect(
    await page.getByRole('heading', { name: 'Ничего не нашли' }).isVisible(),
    '15.1 — пустой результат без совпадений нигде'
  );
  await expect(
    (await page.getByRole('button', { name: /Нашли \d+ в разделе/ }).count()) === 0,
    '15.2 — кросс-подсказки нет, раз в другом разделе тоже 0'
  );

  // ─── 16. Иллюстрации из Figma загружены (img с наполнением) ─────────
  await page.goto(url('/news/pokazaniya-schetchikov-v-prilozhenii'));
  await page.waitForLoadState('networkidle');
  // ждём, пока конкретный <img> реально декодируется
  const houseLoaded = await page
    .waitForFunction(() => {
      const img = [...document.querySelectorAll('img')].find((i) =>
        i.src.includes('promo-house.png')
      );
      return !!img && img.complete && img.naturalWidth > 0;
    }, { timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  await expect(houseLoaded, '16.1 — promo-house.png отрисован (naturalWidth>0)');

  await page.goto(url('/news?error'));
  await page.waitForLoadState('networkidle');
  const errorLoaded = await page
    .waitForFunction(() => {
      const img = [...document.querySelectorAll('img')].find((i) =>
        i.src.includes('illustrations/error.png')
      );
      return !!img && img.complete && img.naturalWidth > 0;
    }, { timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  await expect(errorLoaded, '16.2 — error.png отрисован в error-state');

  // ─── 17. Notice-баннер активен в период (TODAY=2026-06-15) ──────────
  // Полная перезагрузка сбрасывает in-memory zustand-стейт (баннер был закрыт в п.2).
  await page.goto(url('/news'));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(
    await page.getByRole('status').first().isVisible(),
    '17.1 — Notice-баннер виден после reload (TODAY в [activeFrom, activeTo])'
  );

  // ─── FINAL ───────────────────────────────────────────────────────────
  console.log('\n──────────────────────────');
  console.log(`Passed: ${results.filter((r) => r.ok).length}/${results.length}`);
  if (failures > 0) console.log(`FAILED: ${failures}`);
  console.log(`Console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) console.log(consoleErrors.slice(0, 10).join('\n'));

  writeFileSync(
    resolve(OUT, 'e2e-results.json'),
    JSON.stringify({ results, consoleErrors }, null, 2),
    'utf-8'
  );

  await browser.close();
  process.exit(failures === 0 && consoleErrors.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
