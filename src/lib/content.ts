import { getCollection } from 'astro:content';
import type { Lang } from '../i18n/ui';
import { allLangs, splitId } from '../i18n/utils';

/** Slug của các sản phẩm đang ẩn (hidden: true ở bất kỳ ngôn ngữ nào). */
async function hiddenSlugs() {
  const all = await getCollection('products');
  return new Set(all.filter((e) => e.data.hidden).map((e) => splitId(e.id).slug));
}

/** Danh sách sản phẩm đang hiển thị của một ngôn ngữ, đã sắp xếp. */
export async function getProducts(lang: Lang) {
  const hidden = await hiddenSlugs();
  const all = await getCollection('products', (e) => splitId(e.id).lang === lang);
  return all
    .map((entry) => ({ ...entry, slug: splitId(entry.id).slug }))
    .filter((p) => !hidden.has(p.slug))
    .sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
}

/** getStaticPaths chung cho route <mục>/[lang]/[slug]; bỏ qua sản phẩm đang ẩn. */
export async function pathsFor(collection: 'products' | 'docs' | 'privacy') {
  const hidden = await hiddenSlugs();
  const entries = await getCollection(collection);
  return entries
    .map((entry) => ({ entry, ...splitId(entry.id) }))
    .filter(({ slug }) => !hidden.has(slug))
    .map(({ entry, lang, slug }) => ({ params: { lang, slug }, props: { entry, lang, slug } }));
}

/** Sản phẩm có trang tài liệu / quyền riêng tư riêng hay chưa. */
export async function hasPage(collection: 'docs' | 'privacy', lang: Lang, slug: string) {
  const entries = await getCollection(collection);
  return entries.some((e) => e.id === `${lang}/${slug}`);
}

/** getStaticPaths cho các trang không có slug. */
export function langPaths() {
  return allLangs.map((lang) => ({ params: { lang }, props: { lang } }));
}
