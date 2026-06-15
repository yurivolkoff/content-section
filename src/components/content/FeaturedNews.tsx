import React from 'react';
import { Pill } from '../ui/Pill';
import { Icon } from '../ui/Icon';
import { rubricLabel, previewGradients, rubricIcon } from '../../lib/seed';
import { formatDate } from '../../lib/format';
import type { Material } from '../../lib/types';

export interface FeaturedNewsProps {
  material: Material;
  /** Hash-маршрут карточки (#/news/slug). */
  href: string;
  onClick: (e: React.MouseEvent) => void;
}

/**
 * Ведущая новость — крупный медийный блок (лид). Наследует паттерн с Главной н/а:
 * увеличенная иллюстрация-плейсхолдер слева + рубрика, дата, H2-заголовок и лид справа.
 * Кликабелен на карточку новости целиком (a11y: ссылка <a href>).
 */
export function FeaturedNews({ material, href, onClick }: FeaturedNewsProps) {
  return (
    <a href={href} onClick={onClick} className="featured-news">
      {/* Крупный плейсхолдер-превью: CSS-градиент + иконка рубрики (крупнее, чем в строках) */}
      <span
        aria-hidden
        className="featured-news__media"
        style={{
          background: previewGradients[material.previewPlaceholder],
          color: 'var(--color-accent-700)',
        }}
      >
        <Icon name={rubricIcon[material.rubricId] ?? '24-actions-book'} size={64} />
      </span>

      <span className="featured-news__body">
        {/* Мета: рубрика + дата публикации (контраст ≥ 4.5:1 — text-secondary). */}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <Pill tone="info">{rubricLabel(material.rubricId)}</Pill>
          <span
            style={{
              fontSize: 13,
              lineHeight: '16px',
              color: 'var(--color-text-secondary)',
            }}
          >
            {formatDate(material.publishDate)}
          </span>
        </span>

        {/* Заголовок — Headline 3 (32/40/500), крупнее карточки. */}
        <h2
          style={{
            margin: '12px 0 0',
            fontSize: 32,
            lineHeight: '40px',
            letterSpacing: '-1px',
            fontWeight: 500,
            color: 'var(--color-text-primary)',
          }}
        >
          {material.cardTitle}
        </h2>

        {/* Лид */}
        {material.subtitle && (
          <span
            style={{
              marginTop: 12,
              fontSize: 16,
              lineHeight: '24px',
              color: 'var(--color-text-secondary)',
            }}
          >
            {material.subtitle}
          </span>
        )}
      </span>
    </a>
  );
}
