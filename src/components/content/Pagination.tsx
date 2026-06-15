import React from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';

export interface PaginationProps {
  /** Сколько уже показано. */
  shown: number;
  /** Сколько всего по текущему фильтру. */
  total: number;
  onMore: () => void;
}

export function Pagination({ shown, total, onMore }: PaginationProps) {
  const hasMore = shown < total;
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 8,
        marginTop: 32,
      }}
    >
      {hasMore && (
        <Button variant="ghost" onClick={onMore}>
          Показать ещё
          <Icon name="24-navigation-chevron-down" size={20} />
        </Button>
      )}
      <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Показано {shown} из {total}
      </span>
    </div>
  );
}
