// Convert legacy CVcraft `rows[].blocks[]` into a Tiptap JSON document.
// Returns an object shaped like { type:'doc', content:[...] } that
// useEditor({ content }) accepts directly.
//
// Lossy by design: inline B/I/U/links and CVcraft's exotic blocks (callout)
// are downgraded to plain text. Per the project decision, staying close to
// Notion semantics is more important than preserving every CVcraft markup.

function htmlToText(html) {
  if (!html) return '';
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || '';
}

function textNode(text) {
  return text ? [{ type: 'text', text }] : [];
}

function paragraph(text) {
  return { type: 'paragraph', content: textNode(text) };
}

function listItem(text) {
  return { type: 'listItem', content: [paragraph(text)] };
}

function migrateBlock(b, out) {
  switch (b.type) {
    case 'heading': {
      const level = Math.min(3, Math.max(1, b.level || 1));
      out.push({ type: 'heading', attrs: { level }, content: textNode(htmlToText(b.text)) });
      break;
    }
    case 'text':
      out.push(paragraph(htmlToText(b.text)));
      break;
    case 'quote':
      out.push({ type: 'blockquote', content: [paragraph(htmlToText(b.text))] });
      break;
    case 'list':
      out.push({
        type: 'bulletList',
        content: (b.items || []).map((item) => listItem(htmlToText(item))),
      });
      break;
    case 'numbered_list':
      out.push({
        type: 'orderedList',
        content: (b.items || []).map((item) => listItem(htmlToText(item))),
      });
      break;
    case 'todo':
      out.push({
        type: 'taskList',
        content: (b.items || []).map((item) => ({
          type: 'taskItem',
          attrs: { checked: !!(item && item.done) },
          content: [paragraph(htmlToText(item && item.text))],
        })),
      });
      break;
    case 'code':
      out.push({
        type: 'codeBlock',
        attrs: { language: b.lang || null },
        content: b.code ? [{ type: 'text', text: b.code }] : [],
      });
      break;
    case 'image':
      if (b.src) out.push({ type: 'image', attrs: { src: b.src, alt: b.caption || null } });
      break;
    case 'divider':
      out.push({ type: 'horizontalRule' });
      break;
    case 'callout':
      out.push({ type: 'blockquote', content: [paragraph(htmlToText(b.text))] });
      break;
    default:
      // Unknown legacy types: drop silently.
      break;
  }
}

export function migrateRowsToTiptap(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    return { type: 'doc', content: [{ type: 'paragraph' }] };
  }
  const content = [];
  for (const row of rows) {
    for (const b of (row && row.blocks) || []) migrateBlock(b, content);
  }
  if (!content.length) content.push({ type: 'paragraph' });
  return { type: 'doc', content };
}

// Backwards-compat alias used by the previous BlockNote-era code path.
// project-detail.jsx still imports this name.
export const migrateRowsToBlockNote = migrateRowsToTiptap;
