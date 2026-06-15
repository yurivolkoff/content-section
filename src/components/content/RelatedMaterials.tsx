import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ContentCard } from './ContentCard';
import { relatedByType, materialPath, materialHref } from '../../lib/seed';
import type { Material, MaterialType } from '../../lib/types';

export interface RelatedMaterialsProps {
  /** Материал, для которого показываем связанные блоки. */
  material: Material;
}

/** Заголовки двух именованных блоков по типу открытого материала.
 *  На новости: «Статьи по теме» + «Другие новости».
 *  На статье:  «Похожие статьи» + «Новости по теме». */
const BLOCK_TITLES: Record<MaterialType, { article: string; news: string }> = {
  news: { article: 'Статьи по теме', news: 'Другие новости' },
  article: { article: 'Похожие статьи', news: 'Новости по теме' },
};

export function RelatedMaterials({ material }: RelatedMaterialsProps) {
  const titles = BLOCK_TITLES[material.type];
  const articleItems = relatedByType(material, 'article');
  const newsItems = relatedByType(material, 'news');

  // Порядок блоков: на новости сначала «Статьи по теме», затем «Другие новости».
  // На статье сначала «Похожие статьи», затем «Новости по теме».
  const blocks: { key: MaterialType; title: string; items: Material[] }[] = (
    [
      { key: 'article', title: titles.article, items: articleItems },
      { key: 'news', title: titles.news, items: newsItems },
    ] as { key: MaterialType; title: string; items: Material[] }[]
  ).filter((b) => b.items.length > 0);

  if (blocks.length === 0) return null;

  return (
    <>
      {blocks.map((block) => (
        <RelatedBlock key={block.key} title={block.title} items={block.items} />
      ))}
    </>
  );
}

function RelatedBlock({ title, items }: { title: string; items: Material[] }) {
  const navigate = useNavigate();
  return (
    <section style={{ marginTop: 48 }}>
      <h2
        style={{
          margin: '0 0 20px',
          fontSize: 28,
          lineHeight: '36px',
          letterSpacing: '-1px',
          fontWeight: 500,
          color: 'var(--color-text-primary)',
        }}
      >
        {title}
      </h2>
      <div className="content-grid">
        {items.map((m) => (
          <ContentCard
            key={m.id}
            material={m}
            href={materialHref(m)}
            onClick={(e) => {
              e.preventDefault();
              navigate(materialPath(m));
              window.scrollTo({ top: 0 });
            }}
          />
        ))}
      </div>
    </section>
  );
}
