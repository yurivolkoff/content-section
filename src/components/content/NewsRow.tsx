import React from 'react';
import { formatDate } from '../../lib/format';
import type { Material } from '../../lib/types';

export interface NewsRowProps {
  material: Material;
  /** Hash-маршрут карточки (#/news/slug). */
  href: string;
  onClick: (e: React.MouseEvent) => void;
  /** Лид-строка (первый элемент первой группы): крупный заголовок + лид 2 строки. */
  lead?: boolean;
}

/**
 * Строка новостной ленты. A11y-паттерн: ссылка стоит НА ЗАГОЛОВКЕ + псевдо-оверлей
 * `::after` делает кликабельной всю строку (не оборачиваем весь контент в <a>).
 * Дата — Caption, вторичный цвет; заголовок — ссылка; лид — приглушённый текст.
 *
 * Вариант `lead` — заголовок Headline 3, лид в 2 строки (свежий элемент периода).
 * Обычный — заголовок Subtitle 1, лид в 1 строку.
 */
export function NewsRow({ material, href, onClick, lead = false }: NewsRowProps) {
  return (
    <div className={`news-row${lead ? ' news-row--lead' : ''}`}>
      <span className="news-row__date type-caption">{formatDate(material.publishDate)}</span>

      <a
        href={href}
        onClick={onClick}
        className={`news-row__title ${lead ? 'type-h3' : 'type-subtitle-1'} news-row__overlay-anchor`}
      >
        {material.cardTitle}
      </a>

      {material.subtitle && (
        <span className={`news-row__lead ${lead ? 'news-row__lead--2' : 'news-row__lead--1'}`}>
          {material.subtitle}
        </span>
      )}
    </div>
  );
}
