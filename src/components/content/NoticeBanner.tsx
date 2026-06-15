import React from 'react';
import { Icon } from '../ui/Icon';

export interface NoticeBannerProps {
  text: string;
  onDismiss: () => void;
}

export function NoticeBanner({ text, onDismiss }: NoticeBannerProps) {
  return (
    <div
      role="status"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 12,
        background: 'var(--color-accent-50)',
        /* Несущий бордер ≥3:1 (accent-300) — баннер читается как контейнер. */
        border: '1px solid var(--color-accent-300)',
        borderRadius: 12,
        padding: '14px 16px',
        marginBottom: 24,
      }}
    >
      <Icon
        name="24-status-information"
        size={24}
        style={{ color: 'var(--color-action-primary)', flexShrink: 0, marginTop: 1 }}
      />
      <span
        style={{
          flex: 1,
          fontSize: 14,
          lineHeight: '20px',
          color: 'var(--color-text-primary)',
        }}
      >
        {text}
      </span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Скрыть сообщение"
        className="icon-btn"
        style={{ color: 'var(--color-text-secondary)', flexShrink: 0 }}
      >
        <Icon name="24-actions-close" size={20} />
      </button>
    </div>
  );
}
