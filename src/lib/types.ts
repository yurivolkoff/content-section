/* Контент-модель раздела ГИС ЖКХ (неавторизованная зона).
   Поля приближены к CMS-модели портала: материал = новость | статья. */

export type MaterialType = 'news' | 'article';

/** Аудитория материала (для будущей фильтрации; в прототипе — справочно). */
export type Audience = 'residents' | 'organizations' | 'all';

/** Тематическая рубрика. */
export interface Rubric {
  id: string;
  label: string;
}

/** Блоки тела материала. */
export type BodyBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'info'; text: string }
  | { kind: 'link'; text: string; label: string }
  | { kind: 'app-promo' };

/** Контекстная кнопка-выход на сервис («точка выхода» статьи). */
export interface ActionCta {
  /** Текст кнопки — глагол в инфинитиве («Передать показания»). */
  label: string;
  /** Заголовок-призыв от действия («Передайте показания онлайн»). Конкретный,
   *  без местоимений-пустышек. Если не задан — выводится из label. */
  heading?: string;
}

export interface Material {
  id: string;
  slug: string;
  type: MaterialType;
  title: string;
  /** Заголовок-превью карточки (короткий). */
  cardTitle: string;
  /** H1 страницы материала (может совпадать с title). */
  h1: string;
  /** Лид/подзаголовок под H1. */
  subtitle: string;
  rubricId: string;
  audience: Audience;
  /** ISO-дата публикации (для новостей). */
  publishDate: string;
  /** ISO-дата обновления. */
  updatedDate: string;
  body: BodyBlock[];
  /** Вариант плейсхолдер-превью (CSS-градиент + иконка). */
  previewPlaceholder: PreviewVariant;
  /** id связанных материалов («Материалы по теме»). */
  relatedIds: string[];
  /** Статья выводится в блоке «Популярные статьи» (витрина-хаб). */
  priority?: boolean;
  /** Новость выносится лид-строкой вверх ленты независимо от периода. */
  pinned?: boolean;
  /** Контекстная кнопка-выход на сервис (вместо generic-промо). */
  actionCta?: ActionCta;
  /** id статьи-гайда для моста «Как это сделать: …» в новости. */
  guideId?: string;
}

/** Палитра плейсхолдер-превью карточек (без реальных картинок). */
export type PreviewVariant = 'blue' | 'green' | 'amber' | 'magenta' | 'violet' | 'teal';

/** Информационное сообщение (3-й тип контента) — баннер сверху раздела. */
export interface Notice {
  id: string;
  text: string;
  /** Период показа (для справки; в прототипе всегда активно). */
  activeFrom: string;
  activeTo: string;
}
