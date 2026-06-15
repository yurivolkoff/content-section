import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { FilterChip } from '../components/ui/FilterChip';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { ArticleCard } from '../components/content/ArticleCard';
import { PriorityStrip } from '../components/content/PriorityStrip';
import { NewsFeed } from '../components/content/NewsFeed';
import { Pagination } from '../components/content/Pagination';
import { NoticeBanner } from '../components/content/NoticeBanner';
import { SearchField } from '../components/content/SearchField';
import { useContentStore, PAGE_SIZE } from '../lib/store';
import {
  rubrics,
  rubricLabel,
  activeNotice,
  isNoticeActive,
  countMatching,
  countByTypeAndRubric,
  articlesGroupedByRubric,
  priorityArticles,
  newsGroupedByPeriod,
  materialPath,
  materialHref,
  normalize,
} from '../lib/seed';
import type { NewsPeriodGroup } from '../lib/seed';
import { plural, PLURAL_FORMS } from '../lib/format';
import type { Material, MaterialType } from '../lib/types';

export interface ListScreenProps {
  type: MaterialType;
  title: string;
  searchPlaceholder: string;
}

type LoadState = 'idle' | 'loading';

const ASSET_BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

/** Другой раздел и его маршрут — для кросс-ссылки и кросс-подсказки. */
const OTHER: Record<MaterialType, { type: MaterialType; label: string; path: string }> = {
  news: { type: 'article', label: 'Статьи', path: '/articles' },
  article: { type: 'news', label: 'Новости', path: '/news' },
};

export function ListScreen({ type, title, searchPlaceholder }: ListScreenProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const activeRubric = useContentStore((s) => s.activeRubric[type]);
  const query = useContentStore((s) => s.query[type]);
  const page = useContentStore((s) => s.page[type]);
  const noticeDismissed = useContentStore((s) => s.noticeDismissed);
  const setRubric = useContentStore((s) => s.setRubric);
  const setQuery = useContentStore((s) => s.setQuery);
  const nextPage = useContentStore((s) => s.nextPage);
  const dismissNotice = useContentStore((s) => s.dismissNotice);

  const [loadState, setLoadState] = React.useState<LoadState>('idle');

  const isArticles = type === 'article';

  // Применяем входящие ?q=… и ?rubric=… из URL (кросс-ссылки ведут сюда).
  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const incomingQ = params.get('q');
    const incomingRubric = params.get('rubric');
    if (incomingRubric !== null) {
      const valid = rubrics.some((r) => r.id === incomingRubric);
      if (valid && incomingRubric !== activeRubric) {
        setQuery(type, '');
        setRubric(type, incomingRubric);
      }
    } else if (incomingQ !== null) {
      const decoded = incomingQ.trim();
      if (decoded && decoded !== query) {
        setRubric(type, null);
        setQuery(type, decoded);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search, type]);

  // Демонстрация состояния ошибки: ?error в hash-маршруте (#/news?error) — демо-триггер.
  const hasError = React.useMemo(
    () => typeof window !== 'undefined' && window.location.hash.includes('error'),
    []
  );
  const [dismissedError, setDismissedError] = React.useState(false);

  const queryActive = normalize(query).length > 0;
  const filterActive = Boolean(activeRubric) || queryActive;

  // Новости — датированная лента с группировкой по периодам.
  const { pinned, groups } = React.useMemo(
    () => (isArticles ? { pinned: [], groups: [] as NewsPeriodGroup[] } : newsGroupedByPeriod(activeRubric, query)),
    [isArticles, activeRubric, query]
  );
  const totalNews = pinned.length + groups.reduce((s, g) => s + g.items.length, 0);

  // «Популярные статьи» — только без активного фильтра.
  const priority = React.useMemo(
    () => (isArticles && !filterActive ? priorityArticles() : []),
    [isArticles, filterActive]
  );

  // Каталог статей по рубрикам (секции-хабы + ArticleCard). Материалы, уже
  // показанные в «Популярных», исключаем из секций — без дублей.
  const grouped = React.useMemo(() => {
    if (!isArticles) return [];
    const exclude = new Set(priority.map((m) => m.id));
    return articlesGroupedByRubric(activeRubric, query, exclude);
  }, [isArticles, activeRubric, query, priority]);

  const totalFiltered = isArticles
    ? priority.length + grouped.reduce((sum, g) => sum + g.items.length, 0)
    : totalNews;
  const isEmpty = totalFiltered === 0;

  // ── Пагинация новостной ленты «по строкам» поверх период-групп ──
  const visibleLimit = page * PAGE_SIZE;
  const { visibleGroups, shownRows } = React.useMemo(() => {
    if (isArticles) return { visibleGroups: [] as NewsPeriodGroup[], shownRows: 0 };
    let budget = Math.max(0, visibleLimit - pinned.length);
    const out: NewsPeriodGroup[] = [];
    for (const g of groups) {
      if (budget <= 0) break;
      const items = g.items.slice(0, budget);
      budget -= items.length;
      if (items.length) out.push({ ...g, items });
    }
    const shown = pinned.length + out.reduce((s, g) => s + g.items.length, 0);
    return { visibleGroups: out, shownRows: shown };
  }, [isArticles, groups, pinned.length, visibleLimit]);

  // Кросс-подсказка на empty: тот же запрос в другом разделе (по тексту тела).
  const other = OTHER[type];
  const otherCount = React.useMemo(
    () => countMatching(other.type, query),
    [other.type, query]
  );
  const crossHint =
    isEmpty && queryActive && otherCount > 0
      ? { count: otherCount, label: other.label, path: other.path }
      : null;

  // Постоянная кросс-ссылка под результатами по текущей рубрике.
  const crossRubricCount =
    activeRubric ? countByTypeAndRubric(other.type, activeRubric) : 0;
  const showCrossRubricLink = !isEmpty && Boolean(activeRubric) && crossRubricCount > 0;

  const showNotice = !noticeDismissed && isNoticeActive(activeNotice);

  function handleMore() {
    setLoadState('loading');
    window.setTimeout(() => {
      nextPage(type);
      setLoadState('idle');
    }, 400);
  }

  function go(e: React.MouseEvent, m: Material) {
    e.preventDefault();
    navigate(materialPath(m));
    window.scrollTo({ top: 0 });
  }

  function goOtherQuery() {
    const q = encodeURIComponent(query.trim());
    navigate(`${other.path}?q=${q}`);
    window.scrollTo({ top: 0 });
  }

  function goOtherRubric() {
    if (!activeRubric) return;
    navigate(`${other.path}?rubric=${encodeURIComponent(activeRubric)}`);
    window.scrollTo({ top: 0 });
  }

  function goRubricHub(rubricId: string) {
    navigate(`/articles?rubric=${encodeURIComponent(rubricId)}`);
    window.scrollTo({ top: 0 });
  }

  const crossRubricText = activeRubric
    ? other.type === 'article'
      ? `${crossRubricCount} ${plural(crossRubricCount, PLURAL_FORMS.article)} по теме «${rubricLabel(activeRubric)}» →`
      : `${crossRubricCount} ${plural(crossRubricCount, PLURAL_FORMS.news)} по теме «${rubricLabel(activeRubric)}» →`
    : '';

  return (
    <PageShell>
      {showNotice && (
        <NoticeBanner text={activeNotice.text} onDismiss={dismissNotice} />
      )}

      <h1 className="type-h1 list-screen__h1">{title}</h1>

      {/* Поиск */}
      <div className="list-screen__search">
        <SearchField
          value={query}
          placeholder={searchPlaceholder}
          onSubmit={(v) => {
            // Поиск — глобальный по разделу: сбрасываем активную рубрику,
            // чтобы запрос искал по всем материалам типа (как у ?q=-кросс-ссылки).
            if (v) setRubric(type, null);
            setQuery(type, v);
          }}
        />
      </div>

      {/* Рубрики */}
      <div className="list-screen__chips">
        <FilterChip active={!activeRubric} onClick={() => setRubric(type, null)}>
          Все
        </FilterChip>
        {rubrics.map((r) => (
          <FilterChip
            key={r.id}
            active={activeRubric === r.id}
            onClick={() => setRubric(type, activeRubric === r.id ? null : r.id)}
          >
            {r.label}
          </FilterChip>
        ))}
      </div>

      {/* Список / состояния */}
      {hasError && !dismissedError ? (
        <ErrorState onRetry={() => setDismissedError(true)} />
      ) : isEmpty ? (
        <EmptyState
          onReset={() => { setRubric(type, null); setQuery(type, ''); }}
          mode={queryActive ? 'search' : 'filter'}
          crossHint={crossHint}
          crossHintHref={`${other.path === '/news' ? '#/news' : '#/articles'}?q=${encodeURIComponent(query.trim())}`}
          onCrossHint={(e) => { e.preventDefault(); goOtherQuery(); }}
        />
      ) : isArticles ? (
        <>
          {/* Витрина: «Популярные статьи» (без активного фильтра) */}
          <PriorityStrip items={priority} onItemClick={go} />

          {/* Секции по рубрикам — заголовок-секция = ссылка-хаб «N материалов →» */}
          {grouped.map((g) => (
            <section key={g.rubric.id} className="catalog-section">
              <RubricHubHeading
                label={g.rubric.label}
                count={g.items.length}
                href={`#/articles?rubric=${encodeURIComponent(g.rubric.id)}`}
                onClick={(e) => { e.preventDefault(); goRubricHub(g.rubric.id); }}
                linked={!activeRubric}
              />
              <div className="content-grid">
                {g.items.map((m) => (
                  <ArticleCard
                    key={m.id}
                    material={m}
                    href={materialHref(m)}
                    onClick={(e) => go(e, m)}
                  />
                ))}
              </div>
            </section>
          ))}
          {showCrossRubricLink && (
            <CrossRubricLink
              text={crossRubricText}
              href={`${other.path === '/news' ? '#/news' : '#/articles'}?rubric=${encodeURIComponent(activeRubric ?? '')}`}
              onClick={(e) => { e.preventDefault(); goOtherRubric(); }}
            />
          )}
        </>
      ) : (
        <>
          {/* Новости — датированная лента с группировкой по периодам. */}
          <NewsFeed
            pinned={pinned}
            groups={visibleGroups}
            onItemClick={go}
            showLead={!filterActive}
          />
          {loadState === 'loading' && (
            <div className="news-list" aria-hidden>
              {Array.from({ length: 3 }).map((_, i) => (
                <RowSkeleton key={`sk-${i}`} />
              ))}
            </div>
          )}
          <Pagination shown={shownRows} total={totalNews} onMore={handleMore} />
          {showCrossRubricLink && (
            <CrossRubricLink
              text={crossRubricText}
              href={`${other.path === '/news' ? '#/news' : '#/articles'}?rubric=${encodeURIComponent(activeRubric ?? '')}`}
              onClick={(e) => { e.preventDefault(); goOtherRubric(); }}
            />
          )}
        </>
      )}
    </PageShell>
  );
}

interface CrossHint {
  count: number;
  label: string;
  path: string;
}

/** Заголовок секции-рубрики как ссылка-хаб «{Рубрика} · {N} {материал…} →».
 *  Навигация — настоящая ссылка <a href="#/…"> (корректная роль для скринридера
 *  и средней кнопки мыши); onClick перехватывает для SPA-перехода + scroll. */
function RubricHubHeading({
  label,
  count,
  href,
  onClick,
  linked,
}: {
  label: string;
  count: number;
  href: string;
  onClick: (e: React.MouseEvent) => void;
  linked: boolean;
}) {
  const countText = `${count} ${plural(count, PLURAL_FORMS.material)}`;
  if (!linked) {
    // При активном чипе секция уже одна — заголовок без ссылки-хаба.
    return <h2 className="type-h3 catalog-section__heading">{label}</h2>;
  }
  return (
    <h2 className="catalog-section__heading">
      <a href={href} onClick={onClick} className="rubric-hub-link type-h3">
        {label} <span className="rubric-hub-link__count">· {countText} →</span>
      </a>
    </h2>
  );
}

/** Постоянная кросс-ссылка под результатами рубрики (в другой раздел). */
function CrossRubricLink({
  text,
  href,
  onClick,
}: {
  text: string;
  href: string;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <div className="cross-rubric">
      <a href={href} onClick={onClick} className="cross-hint-link cross-rubric__btn">
        {text}
      </a>
    </div>
  );
}

function EmptyState({
  onReset,
  mode,
  crossHint,
  crossHintHref,
  onCrossHint,
}: {
  onReset: () => void;
  /** 'search' — пусто по поиску; 'filter' — пусто по фильтру рубрики. */
  mode: 'search' | 'filter';
  crossHint: CrossHint | null;
  crossHintHref: string;
  onCrossHint: (e: React.MouseEvent) => void;
}) {
  const illoSrc = `${ASSET_BASE}/assets/illustrations/empty.png`;
  const heading = mode === 'search' ? 'По запросу ничего не найдено' : 'В этой рубрике пока пусто';
  const text =
    mode === 'search'
      ? 'Проверьте написание или поищите по-другому'
      : 'Выберите другую рубрику или вернитесь ко всем материалам';
  const resetLabel = mode === 'search' ? 'Очистить поиск' : 'Показать все';
  return (
    <div className="state-block">
      <StateIllustration src={illoSrc} fallbackIcon="search" alt="Ничего не найдено" />
      <h2 className="type-subtitle-1 state-block__title">{heading}</h2>
      <p className="state-block__text">{text}</p>
      {crossHint && (
        <a href={crossHintHref} onClick={onCrossHint} className="cross-hint-link state-block__cross">
          {`${crossHint.count} ${plural(crossHint.count, PLURAL_FORMS.material)} по запросу — в разделе «${crossHint.label}» →`}
        </a>
      )}
      <Button variant="secondary" onClick={onReset} style={{ marginTop: 8 }}>
        {resetLabel}
      </Button>
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  const illoSrc = `${ASSET_BASE}/assets/illustrations/error.png`;
  return (
    <div className="state-block">
      {/* Демо-состояние ошибки (триггер ?error в URL). */}
      <span className="state-block__demo-tag">демо-состояние</span>
      <StateIllustration
        src={illoSrc}
        fallbackIcon="24-status-error"
        fallbackColor="var(--color-error-600)"
        alt="Не удалось загрузить"
      />
      <h2 className="type-subtitle-1 state-block__title">Не удалось загрузить</h2>
      <p className="state-block__text">Обновите страницу или попробуйте позже</p>
      <Button variant="secondary" onClick={onRetry} style={{ marginTop: 8 }}>
        Обновить
      </Button>
    </div>
  );
}

/**
 * Иллюстрация состояния: PNG из Figma, при отсутствии файла (onError) — фолбэк
 * на иконку из набора.
 */
function StateIllustration({
  src,
  fallbackIcon,
  fallbackColor = 'var(--color-text-muted)',
  alt,
}: {
  src: string;
  fallbackIcon: string;
  fallbackColor?: string;
  alt: string;
}) {
  const [failed, setFailed] = React.useState(false);
  if (failed) {
    return <Icon name={fallbackIcon} size={40} style={{ color: fallbackColor }} />;
  }
  return (
    <img
      src={src}
      alt={alt}
      width={160}
      height={160}
      onError={() => setFailed(true)}
      style={{ objectFit: 'contain', marginBottom: 4 }}
    />
  );
}

/** Скелетон строки новостной ленты (дата + заголовок). */
function RowSkeleton() {
  return (
    <span className="news-row" style={{ pointerEvents: 'none' }}>
      <span className="skeleton" style={{ width: 96, height: 16 }} />
      <span className="skeleton" style={{ width: '85%', height: 22, marginTop: 8 }} />
    </span>
  );
}
