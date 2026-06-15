import React from 'react';
import { headingAnchorId } from '../../lib/format';
import type { BodyBlock } from '../../lib/types';

export interface TableOfContentsProps {
  blocks: BodyBlock[];
  /** 'rail' — липкий левый рейл (широкий экран); 'inline' — блок в теле (узкий). */
  variant?: 'rail' | 'inline';
}

/** Оглавление по heading-блокам тела (только статьи, при heading ≥ 3).
 *  Рейл-вариант — sticky слева + подсветка текущей секции (IntersectionObserver).
 *  Inline-вариант — обычный блок в теле для узкого экрана. */
export function TableOfContents({ blocks, variant = 'inline' }: TableOfContentsProps) {
  const headings = React.useMemo(
    () =>
      blocks
        .map((b, i) => ({ b, i }))
        .filter(
          (x): x is { b: Extract<BodyBlock, { kind: 'heading' }>; i: number } =>
            x.b.kind === 'heading'
        )
        .map(({ b, i }) => ({ id: headingAnchorId(b.text, i), text: b.text })),
    [blocks]
  );

  const [activeId, setActiveId] = React.useState<string | null>(null);

  // Подсветка текущей секции — только для рейла (sticky на широком экране).
  React.useEffect(() => {
    if (variant !== 'rail' || headings.length === 0) return;
    const els = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '0px 0px -65% 0px', threshold: 0 }
    );
    els.forEach((el) => observer.observe(el));
    setActiveId(els[0].id);
    return () => observer.disconnect();
  }, [variant, headings]);

  if (headings.length < 3) return null;

  function go(e: React.MouseEvent, anchorId: string) {
    e.preventDefault();
    const el = document.getElementById(anchorId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(anchorId);
  }

  return (
    <nav aria-label="Содержание статьи" className={`toc toc--${variant}`}>
      <p className="toc__title type-caption">В этой статье</p>
      <ol className="toc__list">
        {headings.map((h) => {
          const active = variant === 'rail' && activeId === h.id;
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                onClick={(e) => go(e, h.id)}
                aria-current={active ? 'true' : undefined}
                className={`toc-link${active ? ' toc-link--active' : ''}`}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
