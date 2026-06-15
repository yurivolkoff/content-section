import React from 'react';
import { Pill } from '../ui/Pill';
import { Icon } from '../ui/Icon';
import { rubricLabel, previewGradients, rubricIcon } from '../../lib/seed';
import type { Material } from '../../lib/types';

export interface ContentCardProps {
  material: Material;
  onClick: () => void;
}

function formatDate(iso: string): string {
  const months = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
  ];
  const d = new Date(iso);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function ContentCard({ material, onClick }: ContentCardProps) {
  const isNews = material.type === 'news';
  return (
    <button type="button" onClick={onClick} className="content-card">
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
        {/* Мета: для новостей — дата + рубрика; для статей — только рубрика */}
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <Pill tone="info">{rubricLabel(material.rubricId)}</Pill>
          {isNews && (
            <span
              style={{
                fontSize: 12,
                lineHeight: '16px',
                color: 'var(--color-text-muted)',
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
      </span>
    </button>
  );
}
