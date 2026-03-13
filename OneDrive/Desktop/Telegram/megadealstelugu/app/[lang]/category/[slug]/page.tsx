// Server component — required for static export
import { Lang } from '@/lib/translations'
import CategoryClient from './CategoryClient'

// Pre-generates all category pages at build time
export function generateStaticParams() {
  const langs = ['en', 'te']
  const slugs = ['mobiles', 'laptops', 'audio', 'tvs', 'fashion', 'home', 'grocery', 'gaming', 'health', 'cameras']
  return langs.flatMap(lang => slugs.map(slug => ({ lang, slug })))
}

export default function CategoryPage({ params: { lang, slug } }: { params: { lang: Lang; slug: string } }) {
  return <CategoryClient lang={lang} slug={slug} />
}
