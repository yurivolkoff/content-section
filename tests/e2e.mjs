/**
 * End-to-end smoke for the «Контентный раздел ГИС ЖКХ (н/а)» prototype.
 * Итерация 5 (+ round 1 fixes по ревью 5 линз):
 *   Новости = датированная лента с период-группировкой + лид-строка, без авто-героя,
 *     без демо-pinned (чистая хронология), период-ярлыки обычным регистром.
 *   Статьи = витрина-хаб: «Популярные статьи» + секции-рубрики-хабы (ссылки <a>),
 *     текст-карточки без моно-иконок, дедуп «Популярных» из секций.
 *   Контент→действие: actionCta (конкретный заголовок) на статье, guide-bridge на новости.
 *     Один выход на экран чтения — генерик-промо убрано.
 *   Чтение: одноколоночная новость / двухколоночная статья с ToC. H1 = Headline 2.
 *   Поиск по телу + нормализация «ё». Empty «По запросу ничего не найдено».
 *
 * Порт: 5173+ могут быть заняты — vite выберет свободный, передайте его в BASE_URL.
 *
 * Usage:
 *   node tests/e2e.mjs                                       (dev server :5182)
 *   BASE_URL=http://127.0.0.1:5182 node tests/e2e.mjs
 *   BASE_URL=https://USER.github.io/repo node tests/e2e.mjs  (live)
 *
 * HashRouter — routes live in the URL fragment (#/news …).
 */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:5182';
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
const DATE_RE = /\d{1,2}\s+(января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря)\s+202\d/;

/** Навигация с гарантированным сбросом in-memory zustand-стейта.
 *  goto на тот же документ — это hash-переход без reload, стейт сохраняется;
 *  поэтому форсируем reload, чтобы каждый тест-блок стартовал чисто. */
async function gotoFresh(page, hash) {
  await page.goto(url(hash));
  await page.reload();
  await page.waitForLoadState('networkidle');
}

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

  // ─── 1. /news — датированная лента с период-группами, без авто-героя ──
  await page.goto(url('/news'));
  await page.waitForLoadState('networkidle');
  await shot(page, '01-news-list');
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Новости' }).isVisible(),
    '01.1 — заголовок «Новости» виден'
  );
  // Нет авто-героя FeaturedNews (убран в итерации 5).
  await expect(
    (await page.locator('.featured-news').count()) === 0,
    '01.2 — авто-герой FeaturedNews отсутствует'
  );
  // Лента сгруппирована по периодам: ≥2 под-заголовка периодов.
  const periodHeads = await page.locator('.news-feed__period').allInnerTexts();
  await expect(periodHeads.length >= 2, '01.3 — лента сгруппирована по периодам', `групп=${periodHeads.length}: ${periodHeads.join(' | ')}`);
  // Ярлыки периодов соответствуют ожидаемому словарю.
  await expect(
    periodHeads.some((t) => /На этой неделе|Ранее в|Май|Закреплено/i.test(t)),
    '01.4 — ярлыки периодов осмысленны', periodHeads.join(' | ')
  );
  // Первая строка первой группы — лид-строка (крупнее).
  const leadCount = await page.locator('.news-row--lead').count();
  await expect(leadCount >= 1, '01.5 — есть лид-строка (первый элемент первой группы)', `lead=${leadCount}`);
  // Строки несут дату (Caption).
  const firstRowDate = await page.locator('.news-row .news-row__date').first().innerText();
  await expect(DATE_RE.test(firstRowDate), '01.6 — строка ленты показывает дату', firstRowDate);
  // На /news нет карточек статей (.article-card) — это лента строк.
  await expect(
    (await page.locator('.article-card').count()) === 0,
    '01.7 — на /news нет карточек статей (только строки ленты)'
  );
  // A11y: заголовок строки — ссылка <a> с overlay-anchor; контент строки не обёрнут в <a>.
  const rowAnchors = await page.locator('a.news-row__overlay-anchor[href^="#/news/"]').count();
  await expect(rowAnchors > 0, '01.8 — заголовки строк — ссылки <a> (overlay-anchor)', `anchors=${rowAnchors}`);
  await expect(
    (await page.locator('a.news-row').count()) === 0,
    '01.9 — строка целиком НЕ обёрнута в <a> (a11y-паттерн)'
  );

  // ─── 2. NoticeBanner виден и закрывается ────────────────────────────
  await expect(await page.getByRole('status').first().isVisible(), '02.1 — NoticeBanner виден');
  await page.getByRole('button', { name: 'Скрыть сообщение' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.getByRole('button', { name: 'Скрыть сообщение' }).count()) === 0,
    '02.2 — NoticeBanner закрылся'
  );

  // ─── 3. «Показать ещё» подгружает строки ленты ──────────────────────
  const beforeMore = await page.locator('.news-row').count();
  const moreBtn = page.getByRole('button', { name: /Показать ещё/ });
  if (await moreBtn.count()) {
    await moreBtn.click();
    await page.waitForTimeout(700);
    const afterMore = await page.locator('.news-row').count();
    await expect(afterMore > beforeMore, '03.1 — «Показать ещё» подгрузил строки', `${beforeMore}→${afterMore}`);
  } else {
    await expect(beforeMore >= 6, '03.1 — лента показала первую порцию (показать-ещё не нужно)', `rows=${beforeMore}`);
  }

  // ─── 4. Фильтр по рубрике: лид не выделяется, лента сужена ───────────
  await page.locator('button[aria-pressed]', { hasText: 'Капремонт' }).click();
  await page.waitForTimeout(200);
  await expect(
    (await page.locator('.news-row--lead').count()) === 0,
    '04.1 — при активном фильтре лид-строка не выделяется'
  );
  const filtered = await page.locator('.news-row').count();
  await expect(filtered > 0, '04.2 — фильтр по рубрике показал строки', `rows=${filtered}`);
  await shot(page, '02-news-filtered');
  await page.locator('button[aria-pressed]', { hasText: 'Все' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.locator('.news-row--lead').count()) >= 1,
    '04.3 — после сброса фильтра лид-строка снова видна'
  );

  // ─── 5. Поиск → empty (по поиску) с текстом про запрос ──────────────
  await page.getByRole('searchbox').first().fill('квантовая телепортация');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(200);
  await expect(
    await page.getByRole('heading', { name: 'По запросу ничего не найдено' }).isVisible(),
    '05.1 — пустой результат поиска (отдельный текст «по запросу»)'
  );
  await shot(page, '03-empty');
  await page.getByRole('button', { name: 'Очистить поиск' }).click();
  await page.waitForTimeout(150);
  await expect(
    (await page.locator('.news-row').count()) > 0,
    '05.2 — очистка поиска вернула ленту'
  );

  // ─── 6. Клик лид-строки → карточка новости + guide-bridge ───────────
  await page.locator('.news-row--lead a.news-row__overlay-anchor').first().click();
  await page.waitForTimeout(300);
  await expect(/#\/news\//.test(page.url()), '06.1 — URL карточки новости', page.url().split('#')[1]);
  const breadcrumbNav = page.getByRole('navigation', { name: 'Хлебные крошки' });
  await expect(await breadcrumbNav.isVisible(), '06.2 — хлебные крошки видны');
  // Новость: в ШАПКЕ чтения нет «Обновлено» (только дата публикации).
  // (related-блоки со статьями могут показывать «Обновлено» — это ожидаемо.)
  const readingMeta = await page.locator('.reading__meta-date').first().innerText();
  await expect(
    !/Обновлено/.test(readingMeta) && DATE_RE.test(readingMeta),
    '06.3 — в шапке новости дата публикации, без «Обновлено»', readingMeta
  );
  await expect(
    (await page.getByRole('navigation', { name: 'Содержание статьи' }).count()) === 0,
    '06.4 — на новости нет оглавления'
  );

  // ─── 7. Мост «Как это сделать» на новости n1 (guideId a3) ───────────
  // n1 «Показания счётчиков…» имеет guideId → ведёт на статью a3.
  await gotoFresh(page, '/news/pokazaniya-schetchikov-v-prilozhenii');
  const bridge = page.locator('.guide-bridge');
  await expect(await bridge.isVisible(), '07.1 — мост в гайд виден на новости с guideId');
  await expect(
    (await page.locator('.guide-bridge a[href^="#/articles/"]').count()) === 1,
    '07.2 — мост ведёт ссылкой на статью-гайд'
  );
  await shot(page, '04-news-card');
  await page.locator('.guide-bridge a').first().click();
  await page.waitForTimeout(300);
  await expect(/#\/articles\//.test(page.url()), '07.3 — клик моста открыл статью-гайд', page.url().split('#')[1]);

  // ─── 8. Статьи — витрина: «Популярные» + рубрики-хабы + текст-карточки ─
  await gotoFresh(page, '/articles');
  await expect(
    await page.getByRole('heading', { level: 1, name: 'Статьи' }).isVisible(),
    '08.1 — заголовок «Статьи» виден'
  );
  // Блок «Популярные статьи».
  await expect(
    await page.getByRole('heading', { name: 'Популярные статьи' }).isVisible(),
    '08.2 — блок «Популярные статьи» виден'
  );
  const priorityCards = await page.locator('.priority-strip .article-card').count();
  await expect(priorityCards >= 3, '08.3 — «Популярные статьи» содержат 3–4 карточки', `cards=${priorityCards}`);
  // Секции-рубрики как ссылки-хабы «{Рубрика} · {N} материалов →».
  const hubLinks = await page.locator('.rubric-hub-link').count();
  await expect(hubLinks >= 3, '08.4 — секции-рубрики выводятся ссылками-хабами', `hubs=${hubLinks}`);
  const firstHubText = await page.locator('.rubric-hub-link').first().innerText();
  await expect(
    /·\s*\d+\s+материал\S*\s*→/.test(firstHubText),
    '08.5 — заголовок-хаб содержит «· N материалов →»', firstHubText.replace(/\n/g, ' ')
  );
  // Карточки статей — текст-форвард, без градиент-превью, без даты публикации.
  const firstArticleCard = await page.locator('.catalog-section .article-card').first().innerText();
  await expect(
    !DATE_RE.test(firstArticleCard) || /Обновлено/.test(firstArticleCard),
    '08.6 — карточка статьи без даты публикации (только «Обновлено»)',
    firstArticleCard.replace(/\n/g, ' ').slice(0, 70)
  );
  await expect(
    (await page.locator('.content-card').count()) === 0,
    '08.7 — старых .content-card с градиент-превью нет на витрине'
  );
  await shot(page, '05-articles-list');

  // ─── 9. Клик хаба → /articles?rubric ────────────────────────────────
  const kapHub = page.locator('.rubric-hub-link', { hasText: 'Капремонт' });
  await kapHub.first().click();
  await page.waitForTimeout(300);
  await expect(/#\/articles\?rubric=kapremont/.test(page.url()), '09.1 — хаб ведёт на /articles?rubric=kapremont', page.url().split('#')[1]);
  // При активном чипе — одна секция, «Популярные» скрыты.
  await expect(
    (await page.getByRole('heading', { name: 'Популярные статьи' }).count()) === 0,
    '09.2 — при активном фильтре «Популярные статьи» скрыты'
  );
  const oneSection = await page.locator('.catalog-section').count();
  await expect(oneSection === 1, '09.3 — при активном чипе одна секция-рубрика', `sections=${oneSection}`);

  // ─── 10. Карточка статьи: «Обновлено», sticky ToC, actionCta ────────
  // a3 «Как правильно передавать показания» имеет ≥3 heading и actionCta «Передать показания».
  await gotoFresh(page, '/articles/kak-peredavat-pokazaniya');
  await expect(/#\/articles\//.test(page.url()), '10.1 — URL карточки статьи', page.url().split('#')[1]);
  await expect(
    (await page.getByText(/^Обновлено \d/).count()) >= 1,
    '10.2 — на статье есть «Обновлено {дата}» в шапке'
  );
  // ToC-рейл виден на широком экране (≥1024).
  const toc = page.getByRole('navigation', { name: 'Содержание статьи' });
  await expect(await toc.first().isVisible(), '10.3 — оглавление статьи видно (heading ≥ 3)');
  await expect(
    (await page.locator('.toc--rail').count()) >= 1,
    '10.4 — оглавление в липком левом рейле (rail-вариант)'
  );
  // Клик по якорю — плавный скролл; активная секция подсвечивается.
  const beforeScroll = await page.evaluate(() => window.scrollY);
  await page.locator('.toc--rail .toc-link').nth(1).click();
  await page.waitForTimeout(700);
  const afterScroll = await page.evaluate(() => window.scrollY);
  await expect(afterScroll > beforeScroll, '10.5 — клик по якорю прокрутил страницу', `y ${beforeScroll}→${afterScroll}`);
  await expect(
    (await page.locator('.toc-link--active').count()) >= 1,
    '10.6 — текущая секция подсвечена (active)'
  );
  // actionCta — контекстная кнопка на сервис (a3 → «Передать показания»).
  const cta = page.locator('.action-cta');
  await expect(await cta.isVisible(), '10.7 — контекстная точка выхода (actionCta) видна');
  const ctaBtnText = await cta.getByRole('button').innerText();
  await expect(/Передать показания/.test(ctaBtnText), '10.8 — actionCta — глагол действия на сервис', ctaBtnText);
  await cta.getByRole('button').click();
  await page.waitForTimeout(200);
  await expect(await page.getByText('Доступно в продакшене').isVisible(), '10.9 — actionCta показывает toast notImplemented');
  await page.waitForTimeout(3200);
  await shot(page, '06-article-card');

  // ─── 11. Два именованных related-блока на статье ────────────────────
  await expect(
    (await page.getByRole('heading', { name: 'Похожие статьи' }).count()) >= 1,
    '11.1 — блок «Похожие статьи» на статье'
  );
  await expect(
    (await page.getByRole('heading', { name: 'Новости по теме' }).count()) >= 1,
    '11.2 — блок «Новости по теме» на статье'
  );

  // ─── 12. Поиск по телу статьи (не только заголовку) ─────────────────
  // «норматив» встречается в теле a3, но не в его заголовке.
  await gotoFresh(page, '/articles');
  await page.getByRole('searchbox').first().fill('норматив');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(250);
  await expect(
    (await page.locator('.article-card').count()) > 0,
    '12.1 — поиск находит по тексту тела (не только заголовку)'
  );

  // ─── 13. Нормализация «ё» в поиске ──────────────────────────────────
  // «счетчик» (через «е») должен находить материалы со «счётчик» (через «ё»).
  await gotoFresh(page, '/news');
  await page.getByRole('searchbox').first().fill('счетчик');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(250);
  await expect(
    (await page.locator('.news-row').count()) > 0,
    '13.1 — «счетчик» (е) находит «счётчик» (ё) — нормализация'
  );

  // ─── 14. Empty по фильтру vs empty по поиску — разные тексты ─────────
  // Поиск с нулём всюду → текст про запрос.
  await gotoFresh(page, '/news');
  await page.getByRole('searchbox').first().fill('квантовая телепортация');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(250);
  await expect(
    await page.getByRole('heading', { name: 'По запросу ничего не найдено' }).isVisible(),
    '14.1 — пусто по поиску: текст «по запросу…»'
  );
  // Кросс-подсказки нет, раз нигде нет совпадений (теперь это ссылка <a>).
  await expect(
    (await page.getByRole('link', { name: /по запросу — в разделе/ }).count()) === 0,
    '14.2 — кросс-подсказки нет, раз в другом разделе тоже 0'
  );

  // ─── 15. Кросс-подсказка Новости→Статьи (запрос по телу) ────────────
  // «предписание» есть в теле статьи a8, но не в новостях — проверяет поиск по телу.
  await gotoFresh(page, '/news');
  await page.getByRole('searchbox').first().fill('предписание');
  await page.getByRole('button', { name: 'Найти' }).first().click();
  await page.waitForTimeout(250);
  await expect(
    await page.getByRole('heading', { name: 'По запросу ничего не найдено' }).isVisible(),
    '15.1 — /news пусто по «предписание»'
  );
  const hint = page.getByRole('link', { name: /\d+ материал\S* по запросу — в разделе «Статьи» →/ });
  await expect(await hint.isVisible(), '15.2 — кросс-подсказка на Статьи видна (поиск по телу)');
  await shot(page, '07-cross-hint');

  // ─── 16. Демо-состояние ошибки (?error) помечено ────────────────────
  await gotoFresh(page, '/news?error');
  await expect(
    await page.getByRole('heading', { name: 'Не удалось загрузить' }).isVisible(),
    '16.1 — состояние ошибки рендерится'
  );
  await expect(
    await page.getByText('демо-состояние').isVisible(),
    '16.2 — error помечен как демо-состояние'
  );
  await page.getByRole('button', { name: 'Обновить' }).click();
  await page.waitForTimeout(200);
  await expect(
    (await page.locator('.news-row').count()) > 0,
    '16.3 — «Обновить» показывает новостную ленту'
  );

  // ─── 17. 404 карточка ───────────────────────────────────────────────
  await gotoFresh(page, '/news/nesushchestvuyushchiy-slug');
  await expect(
    await page.getByRole('heading', { name: 'Материал не найден' }).isVisible(),
    '17.1 — 404-заглушка для неизвестного slug'
  );

  // ─── 18. Постоянная кросс-ссылка /articles → /news?rubric ──────────
  await gotoFresh(page, '/articles?rubric=kapremont');
  const crossNews = page.getByRole('link', { name: /\d+ новост\S* по теме «Капремонт» →/ });
  await expect(await crossNews.isVisible(), '18.1 — постоянная кросс-ссылка на Новости видна под каталогом');
  await crossNews.click();
  await page.waitForTimeout(300);
  await expect(
    /#\/news\?rubric=kapremont/.test(page.url()),
    '18.2 — кросс-ссылка ведёт на /news?rubric=kapremont', page.url().split('#')[1]
  );
  await expect(
    (await page.locator('.news-row--lead').count()) === 0 && (await page.locator('.news-row').count()) > 0,
    '18.3 — на /news?rubric лид скрыт, строки отфильтрованы'
  );

  // ─── 19. Notice-баннер активен в период (TODAY=2026-06-16) ──────────
  await page.goto(url('/news'));
  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(
    await page.getByRole('status').first().isVisible(),
    '19.1 — Notice-баннер виден после reload (TODAY ∈ [activeFrom, activeTo])'
  );

  // ─── 20. Чтение: один выход на экран, без генерик-промо ─────────────
  // Новость: только мост в гайд, нет генерик-PromoBanner «Узнайте всё о доме».
  await gotoFresh(page, '/news/pokazaniya-schetchikov-v-prilozhenii');
  await expect(
    (await page.getByRole('heading', { name: /Узнайте всё о любом доме/ }).count()) === 0,
    '20.1 — на новости нет генерик-промо «Узнайте всё о доме»'
  );
  await expect(
    (await page.locator('.guide-bridge').count()) === 1,
    '20.2 — на новости ровно один контекстный выход (мост в гайд)'
  );
  // Новость без ToC → одноколоночный поток (reading-shell без модификатора --toc).
  await expect(
    (await page.locator('.reading-shell--toc').count()) === 0,
    '20.3 — карточка новости одноколоночная (grid-режим выключен без ToC)'
  );
  // Статья с actionCta: один выход (action-cta), без генерик-промо.
  await gotoFresh(page, '/articles/kak-peredavat-pokazaniya');
  await expect(
    (await page.getByRole('heading', { name: /Узнайте всё о любом доме/ }).count()) === 0,
    '20.4 — на статье нет генерик-промо'
  );
  await expect(
    (await page.locator('.action-cta').count()) === 1,
    '20.5 — на статье ровно один контекстный выход (actionCta)'
  );
  // Статья с ≥3 heading → двухколоночный grid с ToC-рейлом.
  await expect(
    (await page.locator('.reading-shell--toc').count()) === 1,
    '20.6 — статья с оглавлением — двухколоночная (grid-режим включён)'
  );

  // ─── 21. ActionCta-заголовок конкретный (без «Сделайте это») ────────
  const ctaHeading = await page.locator('.action-cta__heading').first().innerText();
  await expect(
    /Передайте показания онлайн/.test(ctaHeading) && !/это/.test(ctaHeading),
    '21.1 — заголовок actionCta конкретный («Передайте показания онлайн»)', ctaHeading
  );

  // ─── 22. Дедуп: «Популярные» статьи не дублируются в секциях рубрик ──
  await gotoFresh(page, '/articles');
  const priorityTitles = await page.locator('.priority-strip .article-card__title').allInnerTexts();
  const sectionTitles = await page.locator('.catalog-section .article-card__title').allInnerTexts();
  const dup = priorityTitles.filter((t) => sectionTitles.includes(t));
  await expect(dup.length === 0, '22.1 — статьи из «Популярных» не повторяются в секциях рубрик', `дублей=${dup.length}`);

  // ─── 23. H1 раздела ≥ H1 карточки (иерархия) ────────────────────────
  await gotoFresh(page, '/articles');
  const listH1 = await page.evaluate(() => {
    const h = document.querySelector('h1.type-h1');
    return h ? parseFloat(getComputedStyle(h).fontSize) : 0;
  });
  await gotoFresh(page, '/articles/kak-peredavat-pokazaniya');
  const cardH1 = await page.evaluate(() => {
    const h = document.querySelector('h1.reading__h1');
    return h ? parseFloat(getComputedStyle(h).fontSize) : 0;
  });
  await expect(
    listH1 >= 32 && Math.abs(listH1 - cardH1) < 1,
    '23.1 — H1 списка = H1 карточки (Headline 2, единая иерархия)', `list=${listH1} card=${cardH1}`
  );

  // ─── 24. Период-ярлыки в обычном регистре (без КАПСА) ───────────────
  await gotoFresh(page, '/news');
  const overlineTransform = await page.evaluate(() => {
    const el = document.querySelector('.news-feed__period');
    return el ? getComputedStyle(el).textTransform : 'none';
  });
  await expect(
    overlineTransform === 'none',
    '24.1 — период-ярлыки без uppercase (обычный регистр)', overlineTransform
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
