// Image upload ProseMirror plugin + paste/drop handlers — modeled on novel's
// `packages/headless/src/plugins/upload-images.tsx`.
//
// CVcraft is fully client-side: there is no /api/upload endpoint. We read the
// dropped/pasted file with FileReader and embed it as a data URL. The
// placeholder decoration is kept so future users can swap in a real backend
// upload by replacing the body of `runUpload`.

import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

const uploadKey = new PluginKey('upload-image');

export function UploadImagesPlugin({ imageClass } = {}) {
  return new Plugin({
    key: uploadKey,
    state: {
      init() { return DecorationSet.empty; },
      apply(tr, set) {
        set = set.map(tr.mapping, tr.doc);
        const action = tr.getMeta(uploadKey);
        if (action && action.add) {
          const { id, pos, src } = action.add;
          const placeholder = document.createElement('div');
          placeholder.setAttribute('class', 'cv-tt-image-uploading');
          const img = document.createElement('img');
          if (imageClass) img.setAttribute('class', imageClass);
          img.src = src;
          placeholder.appendChild(img);
          const deco = Decoration.widget(pos + 1, placeholder, { id });
          set = set.add(tr.doc, [deco]);
        } else if (action && action.remove) {
          set = set.remove(set.find(undefined, undefined, (spec) => spec.id === action.remove.id));
        }
        return set;
      },
    },
    props: {
      decorations(state) { return this.getState(state); },
    },
  });
}

function findPlaceholder(state, id) {
  const set = uploadKey.getState(state);
  const found = set.find(undefined, undefined, (spec) => spec.id === id);
  return found.length ? found[0].from : null;
}

// runUpload — swap the body for a real backend upload if you ever add one.
// Returns a Promise that resolves to a URL (data: URL today).
function runUpload(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('이미지를 읽지 못했습니다.'));
    reader.readAsDataURL(file);
  });
}

function validate(file) {
  if (!file.type.startsWith('image/')) {
    console.warn('이미지 형식만 지원합니다:', file.type);
    return false;
  }
  if (file.size / 1024 / 1024 > 20) {
    console.warn('이미지 크기 20MB 초과:', file.size);
    return false;
  }
  return true;
}

export function uploadImage(file, view, pos) {
  if (!validate(file)) return;

  const id = Symbol('upload');
  const reader = new FileReader();
  reader.onload = (readerEvent) => {
    const tr = view.state.tr;
    if (!tr.selection.empty) tr.deleteSelection();
    tr.setMeta(uploadKey, {
      add: { id, pos, src: readerEvent.target.result },
    });
    view.dispatch(tr);

    runUpload(file)
      .then((url) => {
        const placeholderPos = findPlaceholder(view.state, id);
        if (placeholderPos == null) return;
        const node = view.state.schema.nodes.image.create({ src: url });
        view.dispatch(
          view.state.tr
            .replaceWith(placeholderPos, placeholderPos, node)
            .setMeta(uploadKey, { remove: { id } }),
        );
      })
      .catch(() => {
        view.dispatch(view.state.tr.setMeta(uploadKey, { remove: { id } }));
      });
  };
  reader.readAsDataURL(file);
}

export function handleImagePaste(view, event) {
  const files = event.clipboardData && event.clipboardData.files;
  if (!files || !files.length) return false;
  const file = files[0];
  if (!file.type.startsWith('image/')) return false;
  event.preventDefault();
  const pos = view.state.selection.from;
  uploadImage(file, view, pos);
  return true;
}

export function handleImageDrop(view, event, moved) {
  if (moved) return false;
  const files = event.dataTransfer && event.dataTransfer.files;
  if (!files || !files.length) return false;
  const file = files[0];
  if (!file.type.startsWith('image/')) return false;
  event.preventDefault();
  const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
  const pos = (coords && coords.pos) || 0;
  uploadImage(file, view, pos);
  return true;
}
