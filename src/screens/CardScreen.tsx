import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { BackLink } from '../components/ui/BackLink';
import { Button } from '../components/ui/Button';
import { Pill } from '../components/ui/Pill';
import { Icon } from '../components/ui/Icon';
import { MaterialBody } from '../components/content/MaterialBody';
import { TableOfContents } from '../components/content/TableOfContents';
import { PromoBanner } from '../components/content/PromoBanner';
import { RelatedMaterials } from '../components/content/RelatedMaterials';
import { getMaterial, rubricLabel } from '../lib/seed';
import { formatDate } from '../lib/format';
import { notImplemented } from '../lib/toast';
import type { MaterialType } from '../lib/types';

export interface CardScreenProps {
  type: MaterialType;
}

export function CardScreen({ type }: CardScreenProps) {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const material = getMaterial(type, slug);

  const sectionPath = type === 'news' ? '/news' : '/articles';
  const sectionLabel = type === 'news' ? 'Новости' : 'Статьи';

  if (!material) {
    return <NotFound sectionPath={sectionPath} sectionLabel={sectionLabel} onHome={() => navigate('/news')} />;
  }

  const isNews = type === 'news';

  return (
    <PageShell>
      <div className="container container--reading" style={{ padding: 0 }}>
        <Breadcrumbs
          items={[
            { label: 'Главная', onClick: notImplemented },
            { label: sectionLabel, onClick: () => navigate(sectionPath) },
            { label: material.cardTitle },
          ]}
        />
        <BackLink onClick={() => navigate(sectionPath)} label={`Назад к разделу «${sectionLabel}»`} />

        <h1
          style={{
            margin: '16px 0 12px',
            fontSize: 40,
            lineHeight: '44px',
            letterSpacing: '-1px',
            fontWeight: 500,
            color: 'var(--color-text-primary)',
          }}
        >
          {material.h1}
        </h1>

        {/* Мета: рубрика (Pill) + дата.
            Новость — дата публикации. Статья — «Обновлено {дата}» (без даты публикации).
            Контраст мета-текста ≥ 4.5:1: text-secondary (#5E6984 на белом ≈ 5.3:1). */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <Pill tone="info">{rubricLabel(material.rubricId)}</Pill>
          <span style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>
            {isNews ? formatDate(material.publishDate) : `Обновлено ${formatDate(material.updatedDate)}`}
          </span>
        </div>

        {material.subtitle && (
          <p
            style={{
              margin: '0 0 28px',
              fontSize: 20,
              lineHeight: '28px',
              color: 'var(--color-text-secondary)',
            }}
          >
            {material.subtitle}
          </p>
        )}

        {/* Оглавление-якоря — только для статей и только если heading ≥ 3 */}
        {!isNews && <TableOfContents blocks={material.body} />}

        <MaterialBody blocks={material.body} />
      </div>

      {/* Полноширинные промо + связанные материалы (два именованных блока) */}
      <PromoBanner variant="address" />
      <RelatedMaterials material={material} />
    </PageShell>
  );
}

function NotFound({
  sectionPath,
  sectionLabel,
  onHome,
}: {
  sectionPath: string;
  sectionLabel: string;
  onHome: () => void;
}) {
  const navigate = useNavigate();
  return (
    <PageShell>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 16,
          padding: '96px 24px',
          background: 'var(--color-background-surface)',
          border: '1px solid var(--color-border-subtle)',
          borderRadius: 16,
        }}
      >
        <Icon name="24-status-information" size={48} style={{ color: 'var(--color-text-muted)' }} />
        <h1 style={{ margin: 0, fontSize: 28, lineHeight: '36px', letterSpacing: '-1px', fontWeight: 500 }}>
          Материал не найден
        </h1>
        <p style={{ margin: 0, fontSize: 16, color: 'var(--color-text-secondary)', maxWidth: 420 }}>
          Возможно, материал удалили или ссылка неверная. Вернитесь к списку и выберите другой.
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <Button onClick={() => navigate(sectionPath)}>К разделу «{sectionLabel}»</Button>
          <Button variant="secondary" onClick={onHome}>
            На главную
          </Button>
        </div>
      </div>
    </PageShell>
  );
}
