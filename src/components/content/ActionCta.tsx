import React from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { notImplemented } from '../../lib/toast';
import type { ActionCta as ActionCtaData } from '../../lib/types';

export interface ActionCtaProps {
  cta: ActionCtaData;
}

/** Деривация заголовка-призыва из глагола-инфинитива на кнопке (fallback, если
 *  у actionCta нет явного `heading`). «Передать показания» → «Передайте
 *  показания онлайн». Известные инфинитивы → повелительная форма. */
const IMPERATIVE: Record<string, string> = {
  Передать: 'Передайте',
  Оформить: 'Оформите',
  Провести: 'Проведите',
  Застраховать: 'Застрахуйте',
  Подать: 'Подайте',
  Проверить: 'Проверьте',
  Привязать: 'Привяжите',
};

function headingFromLabel(label: string): string {
  const [verb, ...rest] = label.split(' ');
  const imperative = IMPERATIVE[verb] ?? label;
  const tail = rest.join(' ');
  return tail ? `${imperative} ${tail} онлайн` : `${imperative} онлайн`;
}

/**
 * Контекстная «точка выхода» статьи на сервис. Заменяет одинаковый generic-промо:
 * конкретный заголовок-призыв от действия + кнопка с глаголом (toast в прототипе).
 */
export function ActionCta({ cta }: ActionCtaProps) {
  const heading = cta.heading ?? headingFromLabel(cta.label);
  return (
    <section className="action-cta" aria-label="Перейти к сервису">
      <span className="action-cta__icon" aria-hidden>
        <Icon name="24-status-information" size={24} />
      </span>
      <div className="action-cta__body">
        <p className="type-subtitle-1 action-cta__heading">{heading}</p>
        <p className="action-cta__text">Всё онлайн — без визитов в офис и звонков.</p>
      </div>
      <Button onClick={notImplemented}>{cta.label}</Button>
    </section>
  );
}
