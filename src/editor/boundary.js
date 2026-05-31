// Shared boundary reference used by slash-menu (tippy.js) and bubble-menu
// (Tiptap BubbleMenu's internal tippy) so their popups stay inside whatever
// scrollable container hosts the editor — typically the project-detail
// overlay. Without this, popups append to `document.body` and can drift
// outside the visible modal area.
//
// Multiple editors per page would conflict; CVcraft only ever shows one at
// a time, so a singleton ref is fine.

export const editorBoundary = { current: null };

// Walk up the DOM until we find the nearest ancestor whose overflow-y is
// scrollable. Falls back to document.body.
export function findScrollAncestor(el) {
  if (!el) return document.body;
  let node = el.parentElement;
  while (node && node !== document.body) {
    const style = window.getComputedStyle(node);
    const oy = style.overflowY;
    const ox = style.overflow;
    if (oy === 'auto' || oy === 'scroll' || oy === 'overlay' ||
        ox === 'auto' || ox === 'scroll' || ox === 'overlay') {
      return node;
    }
    node = node.parentElement;
  }
  return document.body;
}
