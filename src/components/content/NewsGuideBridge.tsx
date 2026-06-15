import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { materialPath, materialHref } from '../../lib/seed';
import type { Material } from '../../lib/types';

export interface NewsGuideBridgeProps {
  /** Статья-гайд, на которую ведёт мост из новости. */
  guide: Material;
}

/**
 * Мост «как это сделать» из новости в вечнозелёный гайд. Новость анонсирует
 * изменение, гайд инструктирует — связываем их явной контекстной ссылкой.
 */
export function NewsGuideBridge({ guide }: NewsGuideBridgeProps) {
  const navigate = useNavigate();
  return (
    <aside className="guide-bridge">
      <span className="guide-bridge__icon" aria-hidden>
        <Icon name="24-actions-book" size={24} />
      </span>
      <span className="guide-bridge__label">Как это сделать</span>
      <a
        href={materialHref(guide)}
        className="guide-bridge__link"
        onClick={(e) => {
          e.preventDefault();
          navigate(materialPath(guide));
          window.scrollTo({ top: 0 });
        }}
      >
        {guide.cardTitle} →
      </a>
    </aside>
  );
}
