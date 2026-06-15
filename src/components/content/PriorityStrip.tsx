import React from 'react';
import { ArticleCard } from './ArticleCard';
import { materialHref } from '../../lib/seed';
import type { Material } from '../../lib/types';

export interface PriorityStripProps {
  items: Material[];
  onItemClick: (e: React.MouseEvent, m: Material) => void;
}

/**
 * «Популярные статьи» — редакционно-важные материалы (флаг priority) в ряд,
 * чуть акцентнее обычных карточек. Честная приоритизация над выгрузкой.
 */
export function PriorityStrip({ items, onItemClick }: PriorityStripProps) {
  if (items.length === 0) return null;
  return (
    <section className="priority-strip" aria-label="Популярные статьи">
      <h2 className="type-h3 priority-strip__title">Популярные статьи</h2>
      <div className="content-grid">
        {items.map((m) => (
          <ArticleCard
            key={m.id}
            material={m}
            href={materialHref(m)}
            onClick={(e) => onItemClick(e, m)}
            emphasis
          />
        ))}
      </div>
    </section>
  );
}
