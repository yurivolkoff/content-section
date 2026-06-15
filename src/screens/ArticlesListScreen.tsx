import React from 'react';
import { ListScreen } from './ListScreen';

export function ArticlesListScreen() {
  return (
    <ListScreen type="article" title="Статьи" searchPlaceholder="Поиск по статьям" />
  );
}
