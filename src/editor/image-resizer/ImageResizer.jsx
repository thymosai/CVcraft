// ImageResizer — Notion-style corner-drag resizer for selected images.
// Direct port of novel's `extensions/image-resizer.tsx` with two changes:
//   1. We accept the Tiptap editor as a prop rather than using
//      `useCurrentEditor()` (because we mount the ImageResizer outside the
//      EditorProvider tree).
//   2. Width/height get committed back to the image node via setImage so
//      they survive document persistence — UpdatedImage adds those attrs
//      in extensions.js.

import React, { useEffect, useReducer } from 'react';
import Moveable from 'react-moveable';

export function ImageResizer({ editor }) {
  // Force re-render whenever the selection / doc changes so the resizer
  // appears as soon as an image becomes selected.
  const [, force] = useReducer((x) => x + 1, 0);
  useEffect(() => {
    if (!editor) return;
    const f = () => force();
    editor.on('selectionUpdate', f);
    editor.on('transaction', f);
    return () => {
      editor.off('selectionUpdate', f);
      editor.off('transaction', f);
    };
  }, [editor]);

  if (!editor || editor.isDestroyed) return null;
  if (!editor.isActive('image')) return null;

  const target = typeof document !== 'undefined'
    ? document.querySelector('.ProseMirror-selectednode')
    : null;
  if (!target) return null;

  const commit = () => {
    const img = document.querySelector('.ProseMirror-selectednode');
    if (!(img instanceof HTMLImageElement)) return;
    const selection = editor.state.selection;
    const width  = Number(img.style.width.replace('px', ''))  || img.naturalWidth  || null;
    const height = Number(img.style.height.replace('px', '')) || img.naturalHeight || null;
    editor.commands.setImage({ src: img.src, width, height });
    editor.commands.setNodeSelection(selection.from);
  };

  return (
    <Moveable
      target={target}
      container={null}
      origin={false}
      edge={false}
      throttleDrag={0}
      keepRatio={true}
      resizable={true}
      throttleResize={0}
      renderDirections={['w', 'e', 'sw', 'se']}
      onResize={({ target, width, height, delta }) => {
        if (delta[0]) target.style.width  = `${width}px`;
        if (delta[1]) target.style.height = `${height}px`;
      }}
      onResizeEnd={commit}
      scalable={true}
      throttleScale={0}
      onScale={({ target, transform }) => { target.style.transform = transform; }}
    />
  );
}
