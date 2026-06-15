import React from 'react';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';

export interface SearchFieldProps {
  value: string;
  placeholder: string;
  onSubmit: (value: string) => void;
}

/** Поле поиска: TextInput с иконкой + кнопка «Найти». */
export function SearchField({ value, placeholder, onSubmit }: SearchFieldProps) {
  const [draft, setDraft] = React.useState(value);

  // синхронизируем при внешнем сбросе
  React.useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(draft.trim());
      }}
      style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}
    >
      <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
        <Icon
          name="search"
          size={20}
          style={{
            position: 'absolute',
            left: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--color-text-muted)',
            pointerEvents: 'none',
          }}
        />
        <input
          type="search"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          style={{
            width: '100%',
            background: 'var(--color-background-surface)',
            border: '1px solid var(--color-border-default)',
            borderRadius: 12,
            padding: '12px 14px 12px 44px',
            fontSize: 15,
            color: 'var(--color-text-primary)',
            outline: 'none',
          }}
        />
      </div>
      <Button type="submit">Найти</Button>
    </form>
  );
}
