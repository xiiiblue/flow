import type { MarkdownInstance } from 'astro';
import source from '../data/source.json';

const chapters = import.meta.glob<MarkdownInstance<Record<string, string>>>('./read/*.md', { eager: true });

// 只为已公开的正文建索引。锚点直接使用Astro生成的标题标识。
export function GET() {
  const sections = source.pages.flatMap(({ slug, title }) => {
    const chapter = chapters['./read/' + slug + '.md'];
    const headings = chapter.getHeadings().filter(h => h.depth <= 2);
    const parts = chapter.rawContent().split(/^#{1,2} .+$/gm).slice(1);
    if (parts.length !== headings.length) throw new Error('手册标题数量不一致 ' + slug);
    return headings.map(({ depth, text, slug: id }, i) => ({
      chapter: title,
      title: text,
      href: import.meta.env.BASE_URL + 'read/' + slug + '/' + (depth === 1 ? '' : '#' + id),
      body: parts[i].replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[-|>#*`\s]+/g, ' ').trim(),
    }));
  });
  return Response.json(sections);
}
