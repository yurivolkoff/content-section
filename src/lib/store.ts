import { create } from 'zustand';
import type { MaterialType } from './types';

/** Сколько карточек показывать на первой «странице» подгрузки. */
export const PAGE_SIZE = 6;

interface ContentStoreState {
  /** Активная рубрика по типу раздела (null = все). */
  activeRubric: Record<MaterialType, string | null>;
  /** Поисковый запрос по типу раздела. */
  query: Record<MaterialType, string>;
  /** Номер «страницы» подгрузки по типу (1 = первая порция). */
  page: Record<MaterialType, number>;
  /** Закрыто ли информационное сообщение. */
  noticeDismissed: boolean;

  setRubric: (type: MaterialType, rubric: string | null) => void;
  setQuery: (type: MaterialType, query: string) => void;
  nextPage: (type: MaterialType) => void;
  resetPage: (type: MaterialType) => void;
  dismissNotice: () => void;
}

export const useContentStore = create<ContentStoreState>((set) => ({
  activeRubric: { news: null, article: null },
  query: { news: '', article: '' },
  page: { news: 1, article: 1 },
  noticeDismissed: false,

  setRubric: (type, rubric) =>
    set((s) => ({
      activeRubric: { ...s.activeRubric, [type]: rubric },
      page: { ...s.page, [type]: 1 },
    })),
  setQuery: (type, query) =>
    set((s) => ({
      query: { ...s.query, [type]: query },
      page: { ...s.page, [type]: 1 },
    })),
  nextPage: (type) =>
    set((s) => ({ page: { ...s.page, [type]: s.page[type] + 1 } })),
  resetPage: (type) =>
    set((s) => ({ page: { ...s.page, [type]: 1 } })),
  dismissNotice: () => set({ noticeDismissed: true }),
}));
