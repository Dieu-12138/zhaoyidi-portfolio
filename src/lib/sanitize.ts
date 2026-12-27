import sanitizeHtml from 'sanitize-html';
import type { Store } from './types';

export const RICH_TAGS = ['p', 'br', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'a', 'blockquote'];

export function sanitizeRichHtml(input: string): string {
  return sanitizeHtml(String(input || ''), {
    allowedTags: RICH_TAGS,
    allowedAttributes: {
      a: ['href', 'title', 'target', 'rel'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesAppliedToAttributes: ['href'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    transformTags: {
      b: 'strong',
      i: 'em',
      a: (_tagName, attribs) => {
        const href = attribs.href || '';
        const external = /^https?:\/\//i.test(href);
        const nextAttribs: Record<string, string> = { href };
        if (external) {
          nextAttribs.target = '_blank';
          nextAttribs.rel = 'noopener noreferrer';
        }
        return {
          tagName: 'a',
          attribs: nextAttribs,
        };
      },
    },
  });
}

export function plain(input: unknown): string {
  return String(input ?? '').trim();
}

export function sanitizeStore(input: Store): Store {
  const store = structuredClone(input);

  for (const project of store.projects) {
    project.blocks = project.blocks.map((block) => {
      if (block.type === 'richText') return { ...block, html: sanitizeRichHtml(block.html) };
      if (block.type === 'quote') {
        return { ...block, text: plain(block.text), attribution: plain(block.attribution) };
      }
      if (block.type === 'gallery') {
        return {
          ...block,
          items: block.items.map((item) => ({
            ...item,
            caption: plain(item.caption),
            alt: plain(item.alt),
          })),
        };
      }
      if (block.type === 'image') {
        return { ...block, caption: plain(block.caption), alt: plain(block.alt) };
      }
      return block;
    });
    project.gallery = project.gallery.map((item) => ({
      ...item,
      caption: plain(item.caption),
      alt: plain(item.alt),
    }));
  }

  for (const exp of store.experiences) {
    exp.cases = exp.cases.map((item) => ({
      ...item,
      process: item.process ? sanitizeRichHtml(item.process) : '',
      context: plain(item.context),
      sourceNote: plain(item.sourceNote),
    }));
    exp.gallery = exp.gallery.map((item) => ({
      ...item,
      caption: plain(item.caption),
      alt: plain(item.alt),
    }));
  }

  return store;
}
