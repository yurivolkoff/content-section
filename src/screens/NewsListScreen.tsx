import React from 'react';
import { ListScreen } from './ListScreen';

export function NewsListScreen() {
  return (
    <ListScreen type="news" title="Новости" searchPlaceholder="Поиск по новостям" />
  );
}
