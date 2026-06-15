import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { notImplemented } from '../../lib/toast';

const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

const NAV: { label: string; path: string; section: 'news' | 'articles' }[] = [
  { label: 'Новости', path: '/news', section: 'news' },
  { label: 'Статьи', path: '/articles', section: 'articles' },
];

/** Активный раздел по типу открытого материала:
 *  /articles и /articles/:slug → «Статьи»; /news и /news/:slug → «Новости».
 *  Точное сопоставление по первому сегменту пути (не startsWith — чтобы тип
 *  открытой карточки определял активный пункт меню). */
function activeSection(pathname: string): 'news' | 'articles' | null {
  const seg = pathname.split('/').filter(Boolean)[0];
  if (seg === 'articles') return 'articles';
  if (seg === 'news') return 'news';
  return null;
}

export function AppHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = activeSection(pathname);
  return (
    <header
      style={{
        background: 'var(--color-background-surface)',
        borderBottom: '1px solid var(--color-border-subtle)',
      }}
    >
      <div
        className="container"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '14px 16px',
        }}
      >
        <button
          type="button"
          onClick={notImplemented}
          aria-label="Госуслуги.Дом — на главную"
          style={{ display: 'inline-flex' }}
        >
          <img
            src={`${base}/assets/logos/gosuslugi-dom.svg`}
            alt="Госуслуги.Дом"
            height={32}
          />
        </button>
        <img
          src={`${base}/assets/logos/gis-zhkh.svg`}
          alt="Государственная информационная система ЖКХ"
          height={32}
        />
        <nav
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 12 }}
          aria-label="Разделы контента"
        >
          {NAV.map((item) => {
            const active = current === item.section;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className="nav-link"
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: 15,
                  fontWeight: 500,
                  color: active ? 'var(--color-action-primary)' : 'var(--color-text-primary)',
                  background: active ? 'var(--color-accent-50)' : 'transparent',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
        <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 16 }}>
          <button
            type="button"
            onClick={notImplemented}
            aria-label="Поиск"
            style={{ color: 'var(--color-action-primary)', display: 'inline-flex' }}
          >
            <Icon name="search" size={22} />
          </button>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--color-text-primary)',
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            <button type="button" onClick={notImplemented} style={{ color: 'inherit' }}>
              Войти
            </button>
          </span>
        </span>
      </div>
    </header>
  );
}
