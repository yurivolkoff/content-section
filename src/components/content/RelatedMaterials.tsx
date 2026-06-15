import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ContentCard } from './ContentCard';
import { getById } from '../../lib/seed';

export interface RelatedMaterialsProps {
  ids: string[];
}

export function RelatedMaterials({ ids }: RelatedMaterialsProps) {
  const navigate = useNavigate();
  const items = ids.map(getById).filter((m): m is NonNullable<typeof m> => Boolean(m)).slice(0, 3);

  // empty related → скрыть блок
  if (items.length === 0) return null;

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
        Материалы по теме
      </h2>
      <div className="content-grid">
        {items.map((m) => (
          <ContentCard
            key={m.id}
            material={m}
            onClick={() => {
              navigate(`/${m.type === 'news' ? 'news' : 'articles'}/${m.slug}`);
              window.scrollTo({ top: 0 });
            }}
          />
        ))}
      </div>
    </section>
  );
}
