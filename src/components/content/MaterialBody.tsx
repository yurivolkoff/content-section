import React from 'react';
import { InfoBlock } from '../ui/InfoBlock';
import { PromoBanner } from './PromoBanner';
import { notImplemented } from '../../lib/toast';
import { headingAnchorId } from '../../lib/format';
import type { BodyBlock } from '../../lib/types';

export interface MaterialBodyProps {
  blocks: BodyBlock[];
}

export function MaterialBody({ blocks }: MaterialBodyProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading':
            return (
              <h2
                key={i}
                id={headingAnchorId(b.text, i)}
                style={{
                  margin: '12px 0 0',
                  fontSize: 28,
                  lineHeight: '36px',
                  letterSpacing: '-1px',
                  fontWeight: 500,
                  color: 'var(--color-text-primary)',
                  scrollMarginTop: 24,
                }}
              >
                {b.text}
              </h2>
            );
          case 'paragraph':
            return (
              <p
                key={i}
                style={{
                  margin: 0,
                  fontSize: 16,
                  lineHeight: '24px',
                  color: 'var(--color-text-primary)',
                }}
              >
                {b.text}
              </p>
            );
          case 'list':
            return (
              <ul
                key={i}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  paddingLeft: 0,
                }}
              >
                {b.items.map((it, j) => (
                  <li
                    key={j}
                    style={{
                      position: 'relative',
                      paddingLeft: 24,
                      fontSize: 16,
                      lineHeight: '24px',
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    <span
                      aria-hidden
                      style={{
                        position: 'absolute',
                        left: 6,
                        top: 9,
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'var(--color-action-primary)',
                      }}
                    />
                    {it}
                  </li>
                ))}
              </ul>
            );
          case 'info':
            return <InfoBlock key={i}>{b.text}</InfoBlock>;
          case 'link':
            return (
              <p key={i} style={{ margin: 0, fontSize: 16, lineHeight: '24px' }}>
                {b.text}{' '}
                <button type="button" className="body-link" onClick={notImplemented}>
                  {b.label}
                </button>
              </p>
            );
          case 'app-promo':
            return <PromoBanner key={i} variant="app" />;
          default:
            return null;
        }
      })}
    </div>
  );
}
