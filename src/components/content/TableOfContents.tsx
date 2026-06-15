import React from 'react';
import { headingAnchorId } from '../../lib/format';
import type { BodyBlock } from '../../lib/types';

export interface TableOfContentsProps {
  blocks: BodyBlock[];
}

/** Оглавление-якоря по heading-блокам тела (только для статей).
 *  Плавный скролл к подзаголовку. Если heading меньше 3 — блок не рендерится. */
export function TableOfContents({ blocks }: TableOfContentsProps) {
  const headings = blocks
    .map((b, i) => ({ b, i }))
    .filter((x): x is { b: Extract<BodyBlock, { kind: 'heading' }>; i: number } => x.b.kind === 'heading');

  if (headings.length < 3) return null;

  function go(e: React.MouseEvent, anchorId: string) {
    e.preventDefault();
    const el = document.getElementById(anchorId);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <nav
      aria-label="Содержание статьи"
      style={{
        margin: '0 0 28px',
        padding: '16px 20px',
        background: 'var(--color-background-surface-subtle)',
        border: '1px solid var(--color-border-subtle)',
        borderRadius: 12,
      }}
    >
      <p
        style={{
          margin: '0 0 10px',
          fontSize: 14,
          fontWeight: 500,
          color: 'var(--color-text-secondary)',
        }}
      >
        В этой статье
      </p>
      <ol style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {headings.map(({ b, i }) => {
          const anchorId = headingAnchorId(b.text, i);
          return (
            <li key={i}>
              <a
                href={`#${anchorId}`}
                onClick={(e) => go(e, anchorId)}
                className="toc-link"
                style={{
                  fontSize: 16,
                  lineHeight: '24px',
                  color: 'var(--color-text-link)',
                  fontWeight: 500,
                }}
              >
                {b.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
