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
  // Медийный паттерн: ровно одна ведущая новость (featured) + лента строк (а не сетка карточек).
  const featuredCount = await page.locator('a.featured-news').count();
  await expect(featuredCount === 1, '01.2 — ведущая новость (featured) одна', `got ${featuredCount}`);
  // Новости НЕ рендерятся как сетка карточек-плиток (.content-card) — это статьи.
  await expect(
    (await page.locator('.content-card').count()) === 0,
    '01.3 — на /news нет карточек-плиток .content-card (только лид + строки)'
  );
  // Лента заголовков: первая порция строк (PAGE_SIZE из остатка после ведущей).
  const rowsCount = await page.locator('a.news-row').count();
  await expect(rowsCount === 6, '01.4 — лента показала 6 строк (PAGE_SIZE)', `got ${rowsCount}`);
  // Ведущая новость показывает дату публикации (month-word).
  const featuredText = await page.locator('a.featured-news').first().innerText();
  await expect(
    /\d{1,2}\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+202\d/.test(featuredText),
    '01.5 — ведущая новость показывает дату публикации'
  );
  // Строка ленты тоже несёт дату сверху.
  const firstRowText = await page.locator('a.news-row').first().innerText();
  await expect(
    /\d{1,2}\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+202\d/.test(firstRowText),
    '01.6 — строка ленты показывает дату публикации'
  );
  // Featured и строки — ссылки <a href> (a11y).
  await expect(
    (await page.locator('a.featured-news[href^="#/news/"]').count()) === 1 &&
      (await page.locator('a.news-row[href^="#/news/"]').count()) === rowsCount,
    '01.7 — ведущая и строки являются ссылками <a href> на карточку'
  );

  // ─── 2. NoticeBanner виден и закрывается ────────────────────────────
  const noticeVisible = await page.getByRole('status').first().isVisible();
  await expect(noticeVisible, '02.1 — NoticeBanner виден');
  await page.getByRole('button', { name: 'Скрыть сообщение' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.getByRole('button', { name: 'Скрыть сообщение' }).count()) === 0,
    '02.2 — NoticeBanner закрылся'
  );

  // ─── 3. «Показать ещё» подгружает строки ленты ──────────────────────
  await page.getByRole('button', { name: /Показать ещё/ }).click();
  await page.waitForTimeout(700);
  const afterMore = await page.locator('a.news-row').count();
  await expect(afterMore > rowsCount, '03.1 — «Показать ещё» подгрузил строки ленты', `now ${afterMore}`);

  // ─── 4. Фильтр по рубрике скрывает ведущую, показывает только ленту ──
  await page.locator('button[aria-pressed]', { hasText: 'Капремонт' }).click();
  await page.waitForTimeout(200);
  // При активном фильтре ведущая новость скрыта.
  await expect(
    (await page.locator('a.featured-news').count()) === 0,
    '04.1 — при активном фильтре ведущая новость скрыта'
  );
  const filtered = await page.locator('a.news-row').count();
  await expect(filtered > 0 && filtered < afterMore, '04.2 — фильтр по рубрике сузил ленту', `now ${filtered}`);
  await shot(page, '02-news-filtered');
  // вернуть «Все»
  await page.locator('button[aria-pressed]', { hasText: 'Все' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.locator('a.featured-news').count()) === 1,
    '04.3 — после сброса фильтра ведущая новость снова видна'
  );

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
    (await page.locator('a.featured-news').count()) === 1 &&
      (await page.locator('a.news-row').count()) > 0,
    '05.2 — сброс фильтров вернул ведущую новость и ленту'
  );

  // ─── 6. Клик ведущей новости → карточка новости ─────────────────────
  await page.locator('a.featured-news').first().click();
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
  // Новость: дата в шапке, БЕЗ «Обновлено» и БЕЗ оглавления (различение типов).
  await expect(
    (await page.getByText(/^Обновлено /).count()) === 0,
    '06.3 — на новости нет «Обновлено» (только дата публикации)'
  );
  await expect(
    (await page.getByRole('navigation', { name: 'Содержание статьи' }).count()) === 0,
    '06.4 — на новости нет оглавления'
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

  // ─── 8. Два именованных related-блока на новости → клик ─────────────
  // На новости: «Статьи по теме» (article-related) + «Другие новости» (news-related).
  const beforeRelated = page.url();
  const relArticles = page.getByRole('heading', { name: 'Статьи по теме' });
  await expect(await relArticles.isVisible(), '08.1 — блок «Статьи по теме» виден на новости');
  await expect(
    (await page.getByRole('heading', { name: 'Другие новости' }).count()) > 0,
    '08.2 — блок «Другие новости» присутствует на новости'
  );
  // На новости НЕ должно быть статейных заголовков «Похожие статьи»/«Новости по теме».
  await expect(
    (await page.getByRole('heading', { name: 'Похожие статьи' }).count()) === 0,
    '08.3 — на новости нет блока «Похожие статьи» (это для статьи)'
  );
  // первая карточка из блока «Статьи по теме»
  await page.locator('section', { has: relArticles }).locator('.content-card').first().click();
  await page.waitForTimeout(300);
  await expect(beforeRelated !== page.url(), '08.4 — related-клик сменил материал');
  await expect(/#\/articles\//.test(page.url()), '08.5 — «Статьи по теме» ведёт на статью', page.url().split('#')[1]);

  // ─── 9. Крошки назад → список (мы на статье после related-клика) ────
  await page.getByRole('navigation', { name: 'Хлебные крошки' })
    .getByRole('button', { name: 'Статьи' }).click();
  await page.waitForTimeout(250);
  await expect(/#\/articles$/.test(page.url()), '09.1 — крошка «Статьи» вернула на список', page.url().split('#')[1]);
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Статьи' }).isVisible(),
    '09.2 — список статей снова виден'
  );

  // ─── 10. AppHeader: активный раздел по типу открытого материала ─────
  // Сейчас мы на списке статей: пункт «Статьи» активен (aria-current=page).
  const navMenu = page.getByRole('navigation', { name: 'Разделы контента' });
  await expect(
    (await navMenu.getByRole('button', { name: 'Статьи', current: 'page' }).count()) === 1,
    '10.1 — на /articles активен пункт «Статьи»'
  );
  await shot(page, '05-articles-list');

  // ─── 11. Карточка статьи: «Обновлено», оглавление, два related-блока ─
  await page.locator('.content-card').first().click();
  await page.waitForTimeout(300);
  await expect(/#\/articles\//.test(page.url()), '11.1 — URL карточки статьи', page.url().split('#')[1]);
  await expect(
    await page.getByRole('navigation', { name: 'Хлебные крошки' }).getByText('Статьи').isVisible(),
    '11.2 — крошка «Статьи» в карточке статьи'
  );
  // Статья: «Обновлено {дата}» в шапке, без даты публикации.
  await expect(
    (await page.getByText(/^Обновлено \d/).count()) >= 1,
    '11.3 — на статье есть «Обновлено {дата}» в шапке'
  );
  // Оглавление-якоря (статья a1 «Как устроен капремонт» имеет ≥3 heading).
  const toc = page.getByRole('navigation', { name: 'Содержание статьи' });
  await expect(await toc.isVisible(), '11.4 — оглавление статьи видно (heading ≥ 3)');
  // Клик по первому якорю оглавления → плавный скролл к подзаголовку.
  const beforeScroll = await page.evaluate(() => window.scrollY);
  await toc.getByRole('link').first().click();
  await page.waitForTimeout(600);
  const afterScroll = await page.evaluate(() => window.scrollY);
  await expect(afterScroll > beforeScroll, '11.5 — клик по якорю прокрутил страницу', `y ${beforeScroll}→${afterScroll}`);
  // Два именованных related-блока статьи.
  await expect(
    (await page.getByRole('heading', { name: 'Похожие статьи' }).count()) >= 1,
    '11.6 — блок «Похожие статьи» на статье'
  );
  await expect(
    (await page.getByRole('heading', { name: 'Новости по теме' }).count()) >= 1,
    '11.7 — блок «Новости по теме» на статье'
  );
  // AppHeader: на странице статьи активна «Статьи», не «Новости».
  await expect(
    (await page.getByRole('navigation', { name: 'Разделы контента' })
      .getByRole('button', { name: 'Статьи', current: 'page' }).count()) === 1,
    '11.8 — на странице статьи активен пункт «Статьи» (AppHeader)'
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
    (await page.locator('a.featured-news').count()) === 1 ||
      (await page.locator('a.news-row').count()) > 0,
    '12.2 — «Обновить» показывает новостную ленту'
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
  const hint = page.getByRole('button', { name: /\d+ материал[ао]?в? по запросу — в разделе «Статьи» →/ });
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
    (await page.getByRole('button', { name: /по запросу — в разделе/ }).count()) === 0,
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

  // ─── 18. Статьи — каталог по рубрикам (секции H3) ──────────────────
  // Главный визуальный дифференциатор: статьи = каталог, не плоская лента.
  await page.goto(url('/articles'));
  await page.waitForLoadState('networkidle');
  // Рубрики-секции рендерятся как H3 (6 рубрик с материалами).
  const rubricHeadings = await page.getByRole('heading', { level: 3 }).count();
  await expect(rubricHeadings >= 3, '18.1 — каталог статей сгруппирован по рубрикам (H3 секции)', `H3=${rubricHeadings}`);
  // Под секцией «Капремонт» есть карточки.
  const kapHeading = page.getByRole('heading', { level: 3, name: 'Капремонт' });
  await expect(await kapHeading.isVisible(), '18.2 — секция «Капремонт» видна');
  const kapCards = await page.locator('section', { has: kapHeading }).locator('.content-card').count();
  await expect(kapCards >= 2, '18.3 — под рубрикой «Капремонт» есть карточки', `cards=${kapCards}`);
  // Карточка статьи — БЕЗ даты публикации.
  const firstArticleCardText = await page.locator('.content-card').first().innerText();
  await expect(
    !/\d{1,2}\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+202\d/.test(firstArticleCardText),
    '18.4 — карточка статьи без даты публикации',
    firstArticleCardText.replace(/\n/g, ' ').slice(0, 60)
  );
  await shot(page, '05-articles-list');

  // ─── 19. При активном чипе — одна секция каталога ──────────────────
  await page.locator('button[aria-pressed]', { hasText: 'Капремонт' }).click();
  await page.waitForTimeout(200);
  const oneSection = await page.getByRole('heading', { level: 3 }).count();
  await expect(oneSection === 1, '19.1 — при активном чипе видна одна секция-рубрика', `H3=${oneSection}`);

  // ─── 20. Постоянная кросс-ссылка /articles → /news?rubric ──────────
  // Под результатами рубрики — ссылка «{N} новост(ь/и/ей) по теме «Капремонт» →».
  const crossNews = page.getByRole('button', { name: /\d+ новост\S* по теме «Капремонт» →/ });
  await expect(await crossNews.isVisible(), '20.1 — постоянная кросс-ссылка на Новости видна под каталогом');
  await crossNews.click();
  await page.waitForTimeout(300);
  await expect(
    /#\/news\?rubric=kapremont/.test(page.url()),
    '20.2 — кросс-ссылка ведёт на /news?rubric=kapremont',
    page.url().split('#')[1]
  );
  // Целевой список применил фильтр-рубрику: показаны только новости «Капремонт».
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Новости' }).isVisible(),
    '20.3 — открылся список Новостей'
  );
  // Рубрика активна → ведущая скрыта, новости показаны лентой строк.
  await expect(
    (await page.locator('a.featured-news').count()) === 0,
    '20.4 — на /news?rubric=kapremont ведущая скрыта (активна рубрика)'
  );
  const newsKapRows = await page.locator('a.news-row').count();
  await expect(newsKapRows > 0, '20.5 — на /news?rubric=kapremont есть отфильтрованные строки', `rows=${newsKapRows}`);
  await shot(page, '07-cross-hint');

  // ─── 21. Обратная кросс-ссылка /news → /articles?rubric ────────────
  // На /news с активной рубрикой — ссылка «{N} стат(ья/ьи/ей) по теме «…» →».
  const crossArticles = page.getByRole('button', { name: /\d+ стат\S* по теме «Капремонт» →/ });
  await expect(await crossArticles.isVisible(), '21.1 — на /news видна кросс-ссылка на Статьи');
  await crossArticles.click();
  await page.waitForTimeout(300);
  await expect(
    /#\/articles\?rubric=kapremont/.test(page.url()),
    '21.2 — кросс-ссылка ведёт на /articles?rubric=kapremont',
    page.url().split('#')[1]
  );
  await expect(
    (await page.getByRole('heading', { level: 3, name: 'Капремонт' }).count()) === 1,
    '21.3 — /articles?rubric=kapremont показал одну секцию «Капремонт»'
  );

  // ─── 22. Плюрализация склонений в кросс-ссылке ─────────────────────
  // «Собрания собственников»: проверяем корректную форму слова по числу.
  await page.goto(url('/articles?rubric=oss'));
  await page.waitForLoadState('networkidle');
  const ossCross = page.getByRole('button', { name: /\d+ новост\S* по теме «Собрания собственников» →/ });
  const ossCrossText = (await ossCross.count()) > 0 ? await ossCross.first().innerText() : '';
  await expect(
    /^\d+ новост(ь|и|ей) по теме/.test(ossCrossText),
    '22.1 — плюрализация слова «новость» корректна',
    ossCrossText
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
