import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { FilterChip } from '../components/ui/FilterChip';
import { Button } from '../components/ui/Button';
import { Icon } from '../components/ui/Icon';
import { ContentCard } from '../components/content/ContentCard';
import { Pagination } from '../components/content/Pagination';
import { NoticeBanner } from '../components/content/NoticeBanner';
import { SearchField } from '../components/content/SearchField';
import { useContentStore, PAGE_SIZE } from '../lib/store';
import { materials, rubrics, activeNotice, isNoticeActive, countMatching } from '../lib/seed';
import type { MaterialType } from '../lib/types';

export interface ListScreenProps {
  type: MaterialType;
  title: string;
  searchPlaceholder: string;
}

type LoadState = 'idle' | 'loading';

const ASSET_BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

/** Другой раздел и его маршрут — для кросс-подсказки на empty-состоянии. */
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

  // Применяем входящий ?q=… из URL (кросс-подсказка ведёт сюда с тем же запросом).
  React.useEffect(() => {
    const incoming = new URLSearchParams(location.search).get('q');
    if (incoming !== null) {
      const decoded = incoming.trim();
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

  // Фильтрация по типу + рубрике + запросу
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((m) => {
      if (m.type !== type) return false;
      if (activeRubric && m.rubricId !== activeRubric) return false;
      if (q) {
        const hay = `${m.title} ${m.cardTitle} ${m.subtitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [type, activeRubric, query]);

  const visible = filtered.slice(0, page * PAGE_SIZE);
  const isEmpty = filtered.length === 0;
  const filterActive = Boolean(activeRubric) || query.trim().length > 0;

  // Кросс-подсказка: тот же запрос в другом разделе.
  const other = OTHER[type];
  const otherCount = React.useMemo(
    () => countMatching(other.type, query),
    [other.type, query]
  );
  const crossHint =
    isEmpty && query.trim().length > 0 && otherCount > 0
      ? { count: otherCount, label: other.label, path: other.path }
      : null;

  // Баннер показываем только в активный период (TODAY ∈ [activeFrom, activeTo]).
  const showNotice = !noticeDismissed && isNoticeActive(activeNotice);

  function handleMore() {
    setLoadState('loading');
    // имитируем подгрузку со скелетонами
    window.setTimeout(() => {
      nextPage(type);
      setLoadState('idle');
    }, 400);
  }

  function go(slug: string) {
    navigate(`/${type === 'news' ? 'news' : 'articles'}/${slug}`);
    window.scrollTo({ top: 0 });
  }

  // Переход в другой раздел с тем же запросом (#/articles?q=…).
  function goOther() {
    const q = encodeURIComponent(query.trim());
    navigate(`${other.path}?q=${q}`);
    window.scrollTo({ top: 0 });
  }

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
          onCrossHint={goOther}
        />
      ) : (
        <>
          <div className="content-grid">
            {visible.map((m) => (
              <ContentCard key={m.id} material={m} onClick={() => go(m.slug)} />
            ))}
            {loadState === 'loading' &&
              Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={`sk-${i}`} />)}
          </div>
          <Pagination shown={visible.length} total={filtered.length} onMore={handleMore} />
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
          {`Нашли ${crossHint.count} в разделе «${crossHint.label}» →`}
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
 * (onError) — фолбэк на иконку из набора. Так прототип не ломается, если
 * иллюстрацию не удалось вытащить.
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

function CardSkeleton() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--color-background-surface)',
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 16,
        overflow: 'hidden',
      }}
    >
      <span className="skeleton" style={{ height: 160, borderRadius: 0 }} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 20 }}>
        <span className="skeleton" style={{ width: 96, height: 16 }} />
        <span className="skeleton" style={{ width: '100%', height: 22 }} />
        <span className="skeleton" style={{ width: '70%', height: 22 }} />
      </span>
    </div>
  );
}
