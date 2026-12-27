import { useState } from 'react';
import type { GalleryItem, Store } from '../lib/types';
import { moveBy, moveItem, uid } from './client';
import MediaSelect from './MediaSelect';
import { Button, EmptyNote, MiniButton, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  addLabel?: string;
  emptyHint?: string;
}

export default function GalleryItemsEditor({
  store,
  items,
  onChange,
  addLabel = '添加一张图片',
  emptyHint = '还没有图片。上传并选择图片后，填写这张图的说明与替代文本。',
}: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const images = store.media.filter((m) => m.kind === 'image' && m.status === 'ready');

  const addItem = () => {
    const first = images[0];
    onChange([
      ...items,
      {
        id: uid('gal'),
        mediaId: first?.id || '',
        caption: first?.caption || '',
        alt: first?.alt || '',
        decorative: false,
      },
    ]);
  };

  const patchItem = (index: number, patch: Partial<GalleryItem>) => {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const chooseMedia = (index: number, mediaId: string | undefined) => {
    const media = store.media.find((m) => m.id === mediaId);
    const current = items[index];
    patchItem(index, {
      mediaId: mediaId || '',
      alt: current.alt || media?.alt || '',
      caption: current.caption || media?.caption || '',
    });
  };

  const duplicateItem = (index: number) => {
    const copy = { ...items[index], id: uid('gal') };
    const next = [...items];
    next.splice(index + 1, 0, copy);
    onChange(next);
  };

  return (
    <div className="adm-gallery-editor">
      {!images.length && <EmptyNote>媒体库里还没有可用图片。请先到「媒体库」上传，再回来选择。</EmptyNote>}
      {items.length === 0 ? (
        <EmptyNote>{emptyHint}</EmptyNote>
      ) : (
        <div className="adm-gallery-list">
          {items.map((item, index) => (
            <div
              className={`adm-gallery-item${dragIndex === index ? ' is-dragging' : ''}`}
              key={item.id}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const raw = event.dataTransfer.getData('text/plain');
                const from = raw ? Number(raw) : dragIndex;
                if (from !== null && Number.isFinite(from)) onChange(moveItem(items, from, index));
                setDragIndex(null);
              }}
            >
              <div className="adm-item-toolbar">
                <span
                  className="adm-drag-handle"
                  draggable
                  title="拖动排序"
                  aria-label="拖动排序"
                  onDragStart={(event) => {
                    setDragIndex(index);
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', String(index));
                  }}
                  onDragEnd={() => setDragIndex(null)}
                >
                  ⋮⋮
                </span>
                <span className="adm-item-index">图片 {String(index + 1).padStart(2, '0')}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => onChange(moveBy(items, index, -1))} disabled={index === 0} aria-label="上移图片">↑</MiniButton>
                <MiniButton onClick={() => onChange(moveBy(items, index, 1))} disabled={index === items.length - 1} aria-label="下移图片">↓</MiniButton>
                <MiniButton onClick={() => duplicateItem(index)}>复制</MiniButton>
                <MiniButton onClick={() => onChange(items.filter((_, i) => i !== index))} className="is-danger">删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <label className="adm-field adm-field-full">
                  <span className="adm-field-label">图片</span>
                  <MediaSelect store={store} value={item.mediaId || undefined} onChange={(id) => chooseMedia(index, id)} kinds={['image']} />
                </label>
                <label className="adm-field adm-field-full">
                  <span className="adm-field-label">图片说明（caption）</span>
                  <TextArea
                    rows={2}
                    value={item.caption}
                    placeholder="这张图具体展示了什么？不要只写“图片 1”。发布前必填。"
                    onChange={(event) => patchItem(index, { caption: event.target.value })}
                  />
                </label>
                <label className="adm-field adm-field-full">
                  <span className="adm-field-label">替代文本（alt）</span>
                  <TextInput
                    value={item.alt}
                    placeholder="为读屏用户描述图中可见内容；纯装饰图可勾选下方选项。"
                    onChange={(event) => patchItem(index, { alt: event.target.value })}
                  />
                </label>
                <label className="adm-checkbox-line adm-field-full">
                  <input
                    type="checkbox"
                    checked={Boolean(item.decorative)}
                    onChange={(event) => patchItem(index, { decorative: event.target.checked })}
                  />
                  <span>这张图是纯装饰图，允许 alt 为空</span>
                </label>
              </div>
            </div>
          ))}
        </div>
      )}
      <Button variant="soft" onClick={addItem} className="adm-add-inline">＋ {addLabel}</Button>
    </div>
  );
}
