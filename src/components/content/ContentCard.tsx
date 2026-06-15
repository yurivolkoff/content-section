import React from 'react';
import { Pill } from '../ui/Pill';
import { Icon } from '../ui/Icon';
import { rubricLabel, previewGradients, rubricIcon } from '../../lib/seed';
import { formatDate } from '../../lib/format';
import type { Material } from '../../lib/types';

export interface ContentCardProps {
  material: Material;
  /** Hash-маршрут карточки (#/news/slug или #/articles/slug). */
  href: string;
  onClick: (e: React.MouseEvent) => void;
}

export function ContentCard({ material, href, onClick }: ContentCardProps) {
  const isNews = material.type === 'news';
  return (
    <a href={href} onClick={onClick} className="content-card">
      {/* Плейсхолдер-превью: CSS-градиент + иконка рубрики (не реальная картинка) */}
      <span
        aria-hidden
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: 160,
          background: previewGradients[material.previewPlaceholder],
          color: 'var(--color-accent-700)',
        }}
      >
        <Icon name={rubricIcon[material.rubricId] ?? '24-actions-book'} size={40} />
      </span>

      <span
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: 20,
        }}
      >
        {/* Мета: новость — рубрика + дата публикации; статья — только рубрика (без даты).
            Контраст мета-текста ≥ 4.5:1 — text-secondary (#5E6984 на белом ≈ 5.3:1). */}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Pill tone="info">{rubricLabel(material.rubricId)}</Pill>
          {isNews && (
            <span
              style={{
                fontSize: 13,
                lineHeight: '16px',
                color: 'var(--color-text-secondary)',
              }}
            >
              {formatDate(material.publishDate)}
            </span>
          )}
        </span>

        {/* Заголовок — Subtitle 1 (20/24/500) */}
        <span
          style={{
            fontSize: 20,
            lineHeight: '24px',
            fontWeight: 500,
            color: 'var(--color-text-primary)',
          }}
        >
          {material.cardTitle}
        </span>

        {/* Лид — короткий подзаголовок (и у новости, и у статьи) */}
        {material.subtitle && (
          <span
            style={{
              fontSize: 14,
              lineHeight: '20px',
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
