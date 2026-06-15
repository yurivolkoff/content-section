import React from 'react';
import { Icon } from './Icon';

export interface Crumb {
  label: string;
  /** Если задан — пункт кликабельный. */
  onClick?: () => void;
}

export interface BreadcrumbsProps {
  items: Crumb[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Хлебные крошки" style={{ marginBottom: 12 }}>
      <ol
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 4,
          fontSize: 14,
          color: 'var(--color-text-secondary)',
        }}
      >
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {item.onClick && !last ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="breadcrumb-link"
                  style={{ color: 'inherit', fontSize: 14 }}
                >
                  {item.label}
                </button>
              ) : (
                <span style={{ color: last ? 'var(--color-text-primary)' : 'inherit' }}>
                  {item.label}
                </span>
              )}
              {!last && (
                <Icon
                  name="24-navigation-chevron-right"
                  size={16}
                  style={{ color: 'var(--color-text-muted)' }}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
