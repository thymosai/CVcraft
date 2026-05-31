// Legacy entry point. The real editor lives in src/editor/.
// We keep the `BlockEditor` name so project-detail.jsx does not have to
// change its import. The new editor stores content as a Tiptap JSON doc.

import React from 'react';
import { NotionEditor } from './editor/index.jsx';

export function BlockEditor({ initialContent, onChange, editable = true }) {
  return (
    <NotionEditor
      initialContent={initialContent}
      onChange={onChange}
      editable={editable}
    />
  );
}
