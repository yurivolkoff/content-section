import React from 'react';
import { Pill } from '../ui/Pill';
import { rubricLabel } from '../../lib/seed';
import { formatDate } from '../../lib/format';
import type { Material } from '../../lib/types';

export interface ArticleCardProps {
  material: Material;
  /** Hash-маршрут карточки (#/articles/slug). */
  href: string;
  onClick: (e: React.MouseEvent) => void;
  /** Чуть акцентнее — для блока «Популярные статьи». */
  emphasis?: boolean;
}

/**
 * Текст-форвард карточка статьи (без градиент-превью и без моно-иконки рубрики).
 * Тема и так названа словом в Pill — иконки были дублями/заглушками, убраны.
 * Сканируемость — через типографику: заголовок (Subtitle 1) + лид (Text 14,
 * 2 строки) + мета (рубрика Pill + «Обновлено {дата}»).
 *
 * A11y: ссылка стоит НА ЗАГОЛОВКЕ + псевдо-оверлей `::after` делает кликабельной
 * всю карточку. Рубрика-Pill — вне оверлея (декоративная, не интерактивная).
 */
export function ArticleCard({ material, href, onClick, emphasis = false }: ArticleCardProps) {
  return (
    <article className={`article-card${emphasis ? ' article-card--emphasis' : ''}`}>
      <a
        href={href}
        onClick={onClick}
        className="article-card__title type-subtitle-1 article-card__overlay-anchor"
      >
        {material.cardTitle}
      </a>

      {material.subtitle && (
        <span className="article-card__lead">{material.subtitle}</span>
      )}

      <span className="article-card__meta">
        <Pill tone="info">{rubricLabel(material.rubricId)}</Pill>
        <span className="type-caption article-card__updated">
          {material.type === 'news'
            ? formatDate(material.publishDate)
            : `Обновлено ${formatDate(material.updatedDate)}`}
        </span>
      </span>
    </article>
  );
}
