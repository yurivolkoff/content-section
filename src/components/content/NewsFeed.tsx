import React from 'react';
import { NewsRow } from './NewsRow';
import { materialHref } from '../../lib/seed';
import type { Material } from '../../lib/types';
import type { NewsPeriodGroup } from '../../lib/seed';

export interface NewsFeedProps {
  /** Закреплённые новости (выносятся первой лид-группой). */
  pinned: Material[];
  /** Группы периодов (реверс-хронология). */
  groups: NewsPeriodGroup[];
  onItemClick: (e: React.MouseEvent, m: Material) => void;
  /**
   * Выделять первый элемент первой группы лид-строкой. На отфильтрованной ленте
   * лид не выделяем — чтобы не было «сломанного» слота.
   */
  showLead: boolean;
}

/**
 * Датированная новостная лента с группировкой по периодам (1 колонка для чистой
 * хронологии сверху-вниз). Под-заголовок периода + строки `NewsRow`.
 * Первый элемент первой группы — лид-строка (крупнее, лид 2 строки), если showLead.
 * Закреплённые новости — отдельная группа «Закреплено» сверху (лид-стиль).
 */
export function NewsFeed({ pinned, groups, onItemClick, showLead }: NewsFeedProps) {
  return (
    <div className="news-feed">
      {pinned.length > 0 && (
        <section className="news-feed__group" aria-label="Закреплённые новости">
          <h2 className="news-feed__period type-overline">Закреплено</h2>
          <div className="news-list">
            {pinned.map((m, i) => (
              <NewsRow
                key={m.id}
                material={m}
                href={materialHref(m)}
                onClick={(e) => onItemClick(e, m)}
                lead={i === 0}
              />
            ))}
          </div>
        </section>
      )}

      {groups.map((g, gi) => (
        <section key={g.key} className="news-feed__group" aria-label={g.label}>
          <h2 className="news-feed__period type-overline">{g.label}</h2>
          <div className="news-list">
            {g.items.map((m, i) => (
              <NewsRow
                key={m.id}
                material={m}
                href={materialHref(m)}
                onClick={(e) => onItemClick(e, m)}
                lead={showLead && pinned.length === 0 && gi === 0 && i === 0}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
