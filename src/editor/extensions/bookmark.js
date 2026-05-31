// Bookmark node — a Notion-style URL embed card with a clickable header
// and an iframe body. Used for PDF links and general websites. The card has
// a fixed visual footprint (full width × 320px) so it reads as a small
// inset modal inside the document. Sites that send X-Frame-Options: DENY /
// CSP frame-ancestors will render an empty iframe — that's expected; the
// header link still opens the URL in a new tab.

import { Node, mergeAttributes } from '@tiptap/core';

export const Bookmark = Node.create({
  name: 'bookmark',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      url:   { default: '' },
      title: { default: null },
    };
  },

  parseHTML() {
    return [{
      tag: 'div[data-bookmark]',
      getAttrs: (el) => ({
        url:   el.getAttribute('data-url') || '',
        title: el.getAttribute('data-title') || null,
      }),
    }];
  },

  renderHTML({ node, HTMLAttributes }) {
    const url = node.attrs.url || '';
    const safeUrl = sanitize(url);
    const host = safeOriginLabel(safeUrl);
    return ['div',
      mergeAttributes({
        'data-bookmark': 'true',
        'data-url': safeUrl,
        'class': 'cv-tt-bookmark',
        // contenteditable false: ProseMirror won't try to edit inside the
        // iframe/header; clicks fall through to the anchor + iframe natively.
        'contenteditable': 'false',
      }, HTMLAttributes),
      // Header — a clickable link bar that opens the URL in a new tab.
      ['a', {
        class: 'cv-tt-bookmark-header',
        href: safeUrl,
        target: '_blank',
        rel: 'noopener noreferrer',
      },
        ['span', { class: 'cv-tt-bookmark-icon' }, '🔗'],
        ['span', { class: 'cv-tt-bookmark-host' }, host || safeUrl],
        ['span', { class: 'cv-tt-bookmark-external' }, '↗']],
      // Body — iframe. Hovering + wheel scroll naturally scrolls the iframe
      // contents (the iframe owns the wheel events when the pointer is over
      // it). Sandbox attributes loosen enough to let JS/forms work while
      // still constraining the embedded page.
      ['iframe', {
        class: 'cv-tt-bookmark-iframe',
        src: safeUrl,
        loading: 'lazy',
        referrerpolicy: 'no-referrer',
        sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
      }],
    ];
  },

  addCommands() {
    return {
      setBookmark: (url) => ({ commands }) => {
        if (!url) return false;
        const cleaned = sanitize(url);
        if (!cleaned) return false;
        return commands.insertContent({ type: 'bookmark', attrs: { url: cleaned } });
      },
    };
  },
});

function sanitize(url) {
  if (!url) return '';
  const u = String(url).trim();
  if (/^(https?:|blob:|data:application\/pdf)/i.test(u)) return u;
  // Bare domain like "example.com/foo" — assume https.
  if (/^[\w-]+\.[\w.-]+(\/.*)?$/i.test(u)) return 'https://' + u;
  return '';
}

function safeOriginLabel(u) {
  try { return new URL(u).host.replace(/^www\./, ''); } catch { return ''; }
}
