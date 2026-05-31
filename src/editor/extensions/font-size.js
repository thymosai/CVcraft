// FontSize — extends @tiptap/extension-text-style with a `fontSize` attribute
// so users can set arbitrary px sizes from the bubble toolbar.
//
// Usage:
//   editor.chain().focus().setFontSize('20').run()    // sets 20px
//   editor.chain().focus().unsetFontSize().run()
//
// Replaces the bare TextStyle in extensions.js — provides everything
// TextStyle does plus the fontSize attribute.

import TextStyle from '@tiptap/extension-text-style';

export const FontSize = TextStyle.extend({
  name: 'textStyle', // keep the same mark name so existing TextStyle features work

  addAttributes() {
    return {
      ...this.parent?.(),
      fontSize: {
        default: null,
        parseHTML: (el) => {
          const raw = el.style.fontSize;
          if (!raw) return null;
          // strip "px" / "pt" etc. — we store the bare number
          const m = String(raw).match(/(\d+(?:\.\d+)?)/);
          return m ? m[1] : raw;
        },
        renderHTML: (attrs) => {
          if (!attrs.fontSize) return {};
          return { style: `font-size: ${attrs.fontSize}px` };
        },
      },
    };
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setFontSize: (size) => ({ chain }) => {
        const val = (size === null || size === undefined || size === '') ? null : String(size).replace(/[^\d.]/g, '');
        return chain().setMark('textStyle', { fontSize: val || null }).run();
      },
      unsetFontSize: () => ({ chain }) =>
        chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});
