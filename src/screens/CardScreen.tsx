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
import { ActionCta } from '../components/content/ActionCta';
import { NewsGuideBridge } from '../components/content/NewsGuideBridge';
import { RelatedMaterials } from '../components/content/RelatedMaterials';
import { getMaterial, getById, rubricLabel } from '../lib/seed';
import { formatDate } from '../lib/format';
import { notImplemented } from '../lib/toast';
import type { BodyBlock, MaterialType } from '../lib/types';

export interface CardScreenProps {
  type: MaterialType;
}

function headingCount(blocks: BodyBlock[]): number {
  return blocks.filter((b) => b.kind === 'heading').length;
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
  const hasToc = !isNews && headingCount(material.body) >= 3;
  const guide = isNews && material.guideId ? getById(material.guideId) : undefined;

  return (
    <PageShell>
      {/* Grid-режим (240px + тело) включается только при наличии ToC. Без ToC —
          одноколоночный поток в узком container--reading (≤760px), иначе тело
          зажималось бы в 240px-трек (баг новости/короткой статьи). */}
      <div
        className={`container container--reading reading-shell${hasToc ? ' reading-shell--toc' : ''}`}
        style={{ padding: 0 }}
      >
        {/* Липкий левый рейл-ToC (только статья, ≥3 заголовка, широкий экран). */}
        {hasToc && (
          <aside className="reading-rail">
            <TableOfContents blocks={material.body} variant="rail" />
          </aside>
        )}

        <div className="reading-main">
          <Breadcrumbs
            items={[
              { label: 'Главная', onClick: notImplemented },
              { label: sectionLabel, onClick: () => navigate(sectionPath) },
              { label: material.cardTitle },
            ]}
          />
          <BackLink onClick={() => navigate(sectionPath)} label={`Назад к разделу «${sectionLabel}»`} />

          <h1 className="type-h2 reading__h1">{material.h1}</h1>

          {/* Мета: рубрика (Pill) + дата. Новость — дата публикации; статья — «Обновлено».
              Контраст мета-текста ≥ 4.5:1 — text-secondary. */}
          <div className="reading__meta">
            <Pill tone="info">{rubricLabel(material.rubricId)}</Pill>
            <span className="reading__meta-date">
              {isNews ? formatDate(material.publishDate) : `Обновлено ${formatDate(material.updatedDate)}`}
            </span>
          </div>

          {material.subtitle && <p className="reading__lead">{material.subtitle}</p>}

          {/* ToC в теле — только на узком экране (рейл скрыт CSS-медиа). */}
          {hasToc && (
            <div className="reading-toc-inline">
              <TableOfContents blocks={material.body} variant="inline" />
            </div>
          )}

          <MaterialBody blocks={material.body} />

          {/* Единственная точка выхода на странице чтения: мост в гайд (новость)
              или контекстная кнопка на сервис (статья). Генерик-промо убрано —
              чтобы не конкурировало с контекстным выходом. */}
          {isNews && guide && <NewsGuideBridge guide={guide} />}
          {!isNews && material.actionCta && <ActionCta cta={material.actionCta} />}
        </div>
      </div>

      {/* Именованные related-блоки («Статьи по теме» и т.п.) — навигация, не промо. */}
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
      <div className="state-block state-block--tall">
        <Icon name="24-status-information" size={48} style={{ color: 'var(--color-text-muted)' }} />
        <h1 className="type-h4 state-block__title">Материал не найден</h1>
        <p className="state-block__text" style={{ maxWidth: 420 }}>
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
