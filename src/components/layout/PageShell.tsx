import React from 'react';
import { TopPromoBar } from './TopPromoBar';
import { AppHeader } from './AppHeader';
import { Footer } from './Footer';

export interface PageShellProps {
  /** Контентный раздел не привязан к дому — AddressBar по умолчанию скрыт. */
  showAddressBar?: boolean;
  /** Адрес дома (нужен только если showAddressBar). */
  address?: string;
  children: React.ReactNode;
}

export function PageShell({
  showAddressBar = false,
  address,
  children,
}: PageShellProps) {
  return (
    <div className="app">
      <TopPromoBar />
      <AppHeader />
      {showAddressBar && address && <AddressLine address={address} />}
      <main className="main">
        <div className="container">{children}</div>
      </main>
      <Footer />
    </div>
  );
}

/** Лёгкая строка адреса — на случай showAddressBar (в этом разделе обычно скрыта). */
function AddressLine({ address }: { address: string }) {
  return (
    <div style={{ background: 'var(--color-neutral-200)' }}>
      <div
        className="container"
        style={{ padding: '10px 16px', fontSize: 14, fontWeight: 500 }}
      >
        {address}
      </div>
    </div>
  );
}
