import React from 'react';
import { NewsRow } from './NewsRow';
import { materialHref } from '../../lib/seed';
import type { Material } from '../../lib/types';

export interface NewsListProps {
  items: Material[];
  onItemClick: (e: React.MouseEvent, m: Material) => void;
}

/**
 * Лента заголовков новостей — компактные строки «дата + заголовок» с разделителями.
 * Две колонки на десктопе (схлопывается до одной на узких экранах через CSS).
 */
export function NewsList({ items, onItemClick }: NewsListProps) {
  return (
    <div className="news-list">
      {items.map((m) => (
        <NewsRow
          key={m.id}
          material={m}
          href={materialHref(m)}
          onClick={(e) => onItemClick(e, m)}
        />
      ))}
    </div>
  );
}
