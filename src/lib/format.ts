/* Форматирование и склонения — общие хелперы прототипа. */

const MONTHS_GENITIVE = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

/** Дата в формате «16 июня 2026» (месяц словом, без «г.»).
 *  Парсим как локальную полночь, чтобы не было сдвига дня из-за UTC. */
export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]} ${d.getFullYear()}`;
}

/** Короткая дата «16 июня» (без года) — для компактных строк ленты. */
export function formatDateShort(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]}`;
}

/**
 * Русская плюрализация по числу.
 * forms = [одна (1), две-четыре (2-4), пять (0, 5+)].
 * Пример: plural(2, ['статья', 'статьи', 'статей']) → «статьи».
 */
export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100;
  const tail = abs % 10;
  if (abs > 10 && abs < 20) return forms[2];
  if (tail > 1 && tail < 5) return forms[1];
  if (tail === 1) return forms[0];
  return forms[2];
}

/** Стабильный id-якорь для heading-блока тела (по индексу — без коллизий). */
export function headingAnchorId(_text: string, index: number): string {
  return `section-${index}`;
}

/** Готовые наборы форм для частых слов раздела. */
export const PLURAL_FORMS = {
  article: ['статья', 'статьи', 'статей'] as [string, string, string],
  news: ['новость', 'новости', 'новостей'] as [string, string, string],
  material: ['материал', 'материала', 'материалов'] as [string, string, string],
};
