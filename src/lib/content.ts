import { getCollection } from 'astro:content';
import type { Lang } from '../i18n/ui';
import { allLangs, splitId } from '../i18n/utils';

/** Danh sách sản phẩm của một ngôn ngữ, đã sắp xếp. */
export async function getProducts(lang: Lang) {
  const all = await getCollection('products', (e) => splitId(e.id).lang === lang);
  return all
    .map((entry) => ({ ...entry, slug: splitId(entry.id).slug }))
    .sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
}

/** getStaticPaths chung cho route <mục>/[lang]/[slug] của một collection. */
export async function pathsFor(collection: 'products' | 'docs' | 'privacy') {
  const entries = await getCollection(collection);
  return entries.map((entry) => {
    const { lang, slug } = splitId(entry.id);
    return { params: { lang, slug }, props: { entry, lang, slug } };
  });
}

/** getStaticPaths cho các trang không có slug. */
export function langPaths() {
  return allLangs.map((lang) => ({ params: { lang }, props: { lang } }));
}
