import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { FilterChip } from '../components/ui/FilterChip';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { ContentCard } from '../components/content/ContentCard';
import { FeaturedNews } from '../components/content/FeaturedNews';
import { NewsList } from '../components/content/NewsList';
import { Pagination } from '../components/content/Pagination';
import { NoticeBanner } from '../components/content/NoticeBanner';
import { SearchField } from '../components/content/SearchField';
import { useContentStore, PAGE_SIZE } from '../lib/store';
import {
  materials,
  rubrics,
  rubricLabel,
  activeNotice,
  isNoticeActive,
  countMatching,
  countByTypeAndRubric,
  articlesGroupedByRubric,
  materialPath,
  materialHref,
} from '../lib/seed';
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

  // Демонстрация состояния ошибки: ?error в hash-маршруте (#/news?error)
  const hasError = React.useMemo(
    () => typeof window !== 'undefined' && window.location.hash.includes('error'),
    []
  );
  const [dismissedError, setDismissedError] = React.useState(false);

  // Плоская фильтрация (используется новостями; для статей — каталог ниже).
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials
      .filter((m) => {
        if (m.type !== type) return false;
        if (activeRubric && m.rubricId !== activeRubric) return false;
        if (q) {
          const hay = `${m.title} ${m.cardTitle} ${m.subtitle}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      // Новости — реверс-хронология по дате публикации.
      .sort((a, b) => b.publishDate.localeCompare(a.publishDate));
  }, [type, activeRubric, query]);

  // Каталог статей по рубрикам (секции H3 + карточки по updatedDate убыв.).
  const grouped = React.useMemo(
    () => (isArticles ? articlesGroupedByRubric(activeRubric, query) : []),
    [isArticles, activeRubric, query]
  );

  const totalFiltered = isArticles
    ? grouped.reduce((sum, g) => sum + g.items.length, 0)
    : filtered.length;
  const isEmpty = totalFiltered === 0;
  const filterActive = Boolean(activeRubric) || query.trim().length > 0;

  // Новости — медийный паттерн (наследован с Главной н/а):
  // без фильтра — ведущая новость (самая свежая) + лента заголовков из остальных;
  // при активном фильтре/поиске — ведущую скрываем, показываем только ленту.
  const showFeatured = !isArticles && !filterActive && filtered.length > 0;
  const featured = showFeatured ? filtered[0] : null;
  const rows = showFeatured ? filtered.slice(1) : filtered;
  const visibleRows = rows.slice(0, page * PAGE_SIZE);

  // Кросс-подсказка на empty: тот же запрос в другом разделе (по тексту).
  const other = OTHER[type];
  const otherCount = React.useMemo(
    () => countMatching(other.type, query),
    [other.type, query]
  );
  const crossHint =
    isEmpty && query.trim().length > 0 && otherCount > 0
      ? { count: otherCount, label: other.label, path: other.path }
      : null;

  // Постоянная кросс-ссылка под результатами по текущей рубрике (не только empty).
  // Показываем, только если рубрика выбрана, есть результаты в этом разделе,
  // и в другом разделе по этой рубрике тоже есть материалы.
  const crossRubricCount =
    activeRubric ? countByTypeAndRubric(other.type, activeRubric) : 0;
  const showCrossRubricLink = !isEmpty && Boolean(activeRubric) && crossRubricCount > 0;

  // Баннер показываем только в активный период (TODAY ∈ [activeFrom, activeTo]).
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

  // Переход в другой раздел с тем же запросом (кросс-подсказка на empty).
  function goOtherQuery() {
    const q = encodeURIComponent(query.trim());
    navigate(`${other.path}?q=${q}`);
    window.scrollTo({ top: 0 });
  }

  // Переход в другой раздел по текущей рубрике (постоянная кросс-ссылка).
  function goOtherRubric() {
    if (!activeRubric) return;
    navigate(`${other.path}?rubric=${encodeURIComponent(activeRubric)}`);
    window.scrollTo({ top: 0 });
  }

  // Текст постоянной кросс-ссылки по типу другого раздела.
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

      <h1
        style={{
          margin: '0 0 24px',
          fontSize: 32,
          lineHeight: '40px',
          letterSpacing: '-1px',
          fontWeight: 500,
          color: 'var(--color-text-primary)',
        }}
      >
        {title}
      </h1>

      {/* Поиск */}
      <div style={{ marginBottom: 16, maxWidth: 640 }}>
        <SearchField
          value={query}
          placeholder={searchPlaceholder}
          onSubmit={(v) => setQuery(type, v)}
        />
      </div>

      {/* Рубрики */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 28,
        }}
      >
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
          filterActive={filterActive}
          crossHint={crossHint}
          onCrossHint={goOtherQuery}
        />
      ) : isArticles ? (
        <>
          {/* Каталог: секции по рубрикам (H3 рубрики + карточки под ней) */}
          {grouped.map((g) => (
            <section key={g.rubric.id} style={{ marginBottom: 40 }}>
              <h3
                style={{
                  margin: '0 0 16px',
                  fontSize: 24,
                  lineHeight: '30px',
                  letterSpacing: '-1px',
                  fontWeight: 500,
                  color: 'var(--color-text-primary)',
                }}
              >
                {g.rubric.label}
              </h3>
              <div className="content-grid">
                {g.items.map((m) => (
                  <ContentCard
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
            <CrossRubricLink text={crossRubricText} onClick={goOtherRubric} />
          )}
        </>
      ) : (
        <>
          {/* Новости — медийный паттерн: ведущая новость + лента заголовков.
              При активном фильтре/поиске ведущая скрыта (показываем только ленту). */}
          {featured && (
            <FeaturedNews
              material={featured}
              href={materialHref(featured)}
              onClick={(e) => go(e, featured)}
            />
          )}
          <NewsList items={visibleRows} onItemClick={go} />
          {loadState === 'loading' && (
            <div className="news-list" aria-hidden>
              {Array.from({ length: 3 }).map((_, i) => (
                <RowSkeleton key={`sk-${i}`} />
              ))}
            </div>
          )}
          <Pagination shown={visibleRows.length} total={rows.length} onMore={handleMore} />
          {showCrossRubricLink && (
            <CrossRubricLink text={crossRubricText} onClick={goOtherRubric} />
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

/** Постоянная кросс-ссылка под результатами рубрики (в другой раздел). */
function CrossRubricLink({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <div style={{ marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--color-border-subtle)' }}>
      <button
        type="button"
        onClick={onClick}
        className="cross-hint-link"
        style={{
          fontSize: 16,
          lineHeight: '24px',
          fontWeight: 500,
          color: 'var(--color-action-primary)',
          background: 'transparent',
        }}
      >
        {text}
      </button>
    </div>
  );
}

function EmptyState({
  onReset,
  filterActive,
  crossHint,
  onCrossHint,
}: {
  onReset: () => void;
  filterActive: boolean;
  crossHint: CrossHint | null;
  onCrossHint: () => void;
}) {
  const illoSrc = `${ASSET_BASE}/assets/illustrations/empty.png`;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 12,
        padding: '64px 24px',
        background: 'var(--color-background-surface)',
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 16,
      }}
    >
      <StateIllustration src={illoSrc} fallbackIcon="search" alt="Ничего не найдено" />
      {/* Subtitle 1: 20/24 */}
      <h2 style={{ margin: 0, fontSize: 20, lineHeight: '24px', fontWeight: 500 }}>
        Ничего не нашли
      </h2>
      {/* Text 16: 16/24 */}
      <p style={{ margin: 0, fontSize: 16, lineHeight: '24px', color: 'var(--color-text-secondary)' }}>
        Измените запрос или выберите другую рубрику
      </p>
      {crossHint && (
        <button
          type="button"
          onClick={onCrossHint}
          className="cross-hint-link"
          style={{
            fontSize: 16,
            lineHeight: '24px',
            fontWeight: 500,
            color: 'var(--color-action-primary)',
            background: 'transparent',
          }}
        >
          {`${crossHint.count} ${plural(crossHint.count, PLURAL_FORMS.material)} по запросу — в разделе «${crossHint.label}» →`}
        </button>
      )}
      {filterActive && (
        <Button variant="secondary" onClick={onReset} style={{ marginTop: 8 }}>
          Сбросить фильтры
        </Button>
      )}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  const illoSrc = `${ASSET_BASE}/assets/illustrations/error.png`;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        gap: 12,
        padding: '64px 24px',
        background: 'var(--color-background-surface)',
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 16,
      }}
    >
      <StateIllustration
        src={illoSrc}
        fallbackIcon="24-status-error"
        fallbackColor="var(--color-error-600)"
        alt="Не удалось загрузить"
      />
      {/* Subtitle 1: 20/24 */}
      <h2 style={{ margin: 0, fontSize: 20, lineHeight: '24px', fontWeight: 500 }}>
        Не удалось загрузить
      </h2>
      {/* Text 16: 16/24 */}
      <p style={{ margin: 0, fontSize: 16, lineHeight: '24px', color: 'var(--color-text-secondary)' }}>
        Обновите страницу или попробуйте позже
      </p>
      <Button variant="secondary" onClick={onRetry} style={{ marginTop: 8 }}>
        Обновить
      </Button>
    </div>
  );
}

/**
 * Иллюстрация состояния: пытается показать PNG из Figma, при отсутствии файла
 * (onError) — фолбэк на иконку из набора.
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
