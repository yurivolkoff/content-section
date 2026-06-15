import React from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { notImplemented } from '../../lib/toast';

const ASSET_BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

export interface PromoBannerProps {
  variant: 'address' | 'app';
}

export function PromoBanner({ variant }: PromoBannerProps) {
  if (variant === 'address') return <AddressPromo />;
  return <AppPromo />;
}

function AddressPromo() {
  const [value, setValue] = React.useState('');
  return (
    <section
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 24,
        background: 'linear-gradient(135deg, #E8EDFF 0%, #D2DBFE 100%)',
        borderRadius: 20,
        padding: 32,
        marginTop: 40,
      }}
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2
          style={{
            margin: 0,
            fontSize: 28,
            lineHeight: '36px',
            letterSpacing: '-1px',
            fontWeight: 500,
            color: 'var(--color-text-primary)',
          }}
        >
          Узнайте всё о любом доме в России
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            notImplemented();
          }}
          style={{ display: 'flex', gap: 12, maxWidth: 520 }}
        >
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Введите адрес дома"
            aria-label="Адрес дома"
            style={{
              flex: 1,
              background: 'var(--color-background-surface)',
              border: '1px solid transparent',
              borderRadius: 12,
              padding: '14px 16px',
              fontSize: 15,
              color: 'var(--color-text-primary)',
              outline: 'none',
            }}
          />
          <Button type="submit">Найти</Button>
        </form>
      </div>
      <img
        src={`${ASSET_BASE}/assets/illustrations/promo-house.png`}
        alt=""
        aria-hidden
        width={200}
        height={198}
        style={{ flexShrink: 0, objectFit: 'contain' }}
      />
    </section>
  );
}

function AppPromo() {
  return (
    <section
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 24,
        background: 'linear-gradient(135deg, #EFE9FF 0%, #DDE5FF 100%)',
        borderRadius: 20,
        padding: 28,
        marginBlock: 24,
      }}
    >
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h3
          style={{
            margin: 0,
            fontSize: 24,
            lineHeight: '30px',
            letterSpacing: '-1px',
            fontWeight: 500,
            color: 'var(--color-text-primary)',
          }}
        >
          Госуслуги.Дом у вас в телефоне
        </h3>
        <p style={{ margin: 0, fontSize: 15, lineHeight: '22px', color: 'var(--color-text-secondary)' }}>
          Передавайте показания, оплачивайте счета и голосуйте на собраниях — всё в одном приложении.
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <Button variant="secondary" onClick={notImplemented}>
            <Icon name="24-social-apple" size={20} />
            App&nbsp;Store
          </Button>
          <Button variant="secondary" onClick={notImplemented}>
            <Icon name="24-social-googleplay" size={20} />
            Google&nbsp;Play
          </Button>
        </div>
      </div>
      <img
        src={`${ASSET_BASE}/assets/illustrations/promo-app.png`}
        alt=""
        aria-hidden
        width={188}
        height={180}
        style={{ flexShrink: 0, objectFit: 'contain' }}
      />
    </section>
  );
}
