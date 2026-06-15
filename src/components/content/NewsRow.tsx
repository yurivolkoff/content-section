import React from 'react';
import { formatDate } from '../../lib/format';
import type { Material } from '../../lib/types';

export interface NewsRowProps {
  material: Material;
  /** Hash-маршрут карточки (#/news/slug). */
  href: string;
  onClick: (e: React.MouseEvent) => void;
}

/**
 * Компактная строка новостной ленты (наследует паттерн «дата + заголовок» с Главной н/а):
 * дата сверху (Caption, вторичный цвет) + заголовок-ссылка под ней. Без иллюстрации и без
 * рубрики-Pill — как на Главной. Разделители-линии между строками — на уровне `.news-list`.
 */
export function NewsRow({ material, href, onClick }: NewsRowProps) {
  return (
    <a href={href} onClick={onClick} className="news-row">
      {/* Дата — Caption 12 (12/16), вторичный цвет (контраст ≥ 4.5:1). */}
      <span
        style={{
          fontSize: 12,
          lineHeight: '16px',
          color: 'var(--color-text-secondary)',
        }}
      >
        {formatDate(material.publishDate)}
      </span>

      {/* Заголовок-ссылка — Subtitle 1 (20/24/500). */}
      <span
        className="news-row__title"
        style={{
          fontSize: 20,
          lineHeight: '24px',
          fontWeight: 500,
          color: 'var(--color-text-primary)',
        }}
      >
        {material.cardTitle}
      </span>
    </a>
  );
}
