import { defaultLang, languages, ui, type Lang, type UIKey } from './ui';

/*
 * Cấu trúc đường dẫn thống nhất: /<mục>/<ngôn ngữ>/<slug>/
 *   /products/vi/            /products/en/chvault/
 *   /docs/vi/chvault/        /support/en/
 *   /privacy/vi/chvault/     /privacy/en/
 * Trang "/" chuyển hướng sang /products/vi/.
 */

export const sections = ['products', 'docs', 'support', 'privacy'] as const;
export type Section = (typeof sections)[number];

export const allLangs = Object.keys(languages) as Lang[];

export function isLang(value: string | undefined): value is Lang {
  return !!value && value in languages;
}

export function useTranslations(lang: Lang) {
  return function t(key: UIKey, vars: Record<string, string> = {}): string {
    let text: string = ui[lang][key] ?? ui[defaultLang][key];
    for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, v);
    return text;
  };
}

/** Tạo đường dẫn: url('privacy', 'en', 'chvault') -> "/privacy/en/chvault/" */
export function url(section: Section, lang: Lang, slug?: string): string {
  return slug ? `/${section}/${lang}/${slug}/` : `/${section}/${lang}/`;
}

/** Đổi ngôn ngữ của một pathname, giữ nguyên trang: "/docs/vi/chvault/" -> "/docs/en/chvault/" */
export function switchLang(pathname: string, lang: Lang): string {
  const parts = pathname.split('/');
  if (isLang(parts[2])) {
    parts[2] = lang;
    return parts.join('/');
  }
  return url('products', lang);
}

/** Mục (section) của pathname hiện tại: "/docs/vi/x/" -> "docs" */
export function sectionOf(pathname: string): Section | undefined {
  const s = pathname.split('/')[1];
  return (sections as readonly string[]).includes(s) ? (s as Section) : undefined;
}

/** Tách entry id "vi/chvault" thành { lang, slug }. */
export function splitId(id: string): { lang: Lang; slug: string } {
  const [lang, ...rest] = id.split('/');
  return { lang: isLang(lang) ? lang : defaultLang, slug: rest.join('/') };
}
