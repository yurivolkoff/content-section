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
    <div className="material-body">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading':
            return (
              <h2
                key={i}
                id={headingAnchorId(b.text, i)}
                className="type-h4 material-body__h2"
              >
                {b.text}
              </h2>
            );
          case 'paragraph':
            return (
              <p key={i} className="material-body__p">
                {b.text}
              </p>
            );
          case 'list':
            return (
              <ul key={i} className="material-body__list">
                {b.items.map((it, j) => (
                  <li key={j} className="material-body__li">
                    <span aria-hidden className="material-body__bullet" />
                    {it}
                  </li>
                ))}
              </ul>
            );
          case 'info':
            return <InfoBlock key={i}>{b.text}</InfoBlock>;
          case 'link':
            return (
              <p key={i} className="material-body__p">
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
