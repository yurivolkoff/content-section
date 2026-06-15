import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { notImplemented } from '../../lib/toast';

const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

const NAV: { label: string; path: string; match: string }[] = [
  { label: 'Новости', path: '/news', match: '/news' },
  { label: 'Статьи', path: '/articles', match: '/articles' },
];

export function AppHeader() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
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
            const active = pathname.startsWith(item.match);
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
