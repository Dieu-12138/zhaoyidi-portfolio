import type { Block, GalleryItem, Store, VideoItem } from '../lib/types';
import { BLOCK_TYPES } from '../lib/types';
import { moveBy, uid } from './client';
import GalleryItemsEditor from './GalleryItemsEditor';
import MediaSelect from './MediaSelect';
import RichTextEditor from './RichTextEditor';
import VideoEditor from './VideoEditor';
import { Button, EmptyNote, Field, MiniButton, Select, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
}

function defaultVideo(): VideoItem {
  return { id: uid('video'), title: '', caption: '', sourceType: 'url', url: '', posterMediaId: undefined, durationLabel: '' };
}

export default function ProjectBlocksEditor({ store, blocks, onChange }: Props) {
  const firstImage = store.media.find((m) => m.kind === 'image' && m.status === 'ready');
  const firstMetric = store.metrics[0]?.id || '';

  const addBlock = (type: Block['type']) => {
    let block: Block;
    if (type === 'richText') block = { id: uid('blk'), type, html: '<p></p>' };
    else if (type === 'image') block = { id: uid('blk'), type, mediaId: firstImage?.id || '', caption: firstImage?.caption || '', alt: firstImage?.alt || '' };
    else if (type === 'gallery') block = { id: uid('blk'), type, items: [] };
    else if (type === 'video') block = { id: uid('blk'), type, video: defaultVideo() };
    else if (type === 'quote') block = { id: uid('blk'), type, text: '', attribution: '' };
    else block = { id: uid('blk'), type: 'stat', metricId: firstMetric };
    onChange([...blocks, block]);
  };

  const replaceAt = (index: number, block: Block) => onChange(blocks.map((item, i) => (i === index ? block : item)));

  const duplicateBlock = (index: number) => {
    const copy = structuredClone(blocks[index]);
    copy.id = uid('blk');
    if (copy.type === 'gallery') copy.items = copy.items.map((item) => ({ ...item, id: uid('gal') }));
    if (copy.type === 'video') copy.video = { ...copy.video, id: uid('video') };
    const next = [...blocks];
    next.splice(index + 1, 0, copy);
    onChange(next);
  };

  return (
    <div className="adm-blocks-editor">
      <div className="adm-block-add-row" aria-label="添加内容块">
        <span>添加块：</span>
        {BLOCK_TYPES.map((item) => (
          <Button key={item.id} variant="soft" className="adm-button-small" onClick={() => addBlock(item.id)}>＋ {item.label}</Button>
        ))}
      </div>
      {blocks.length === 0 && <EmptyNote>还没有正文块。可以按阅读顺序自由添加文本、单图、图组、视频、引用与数据卡。</EmptyNote>}
      <div className="adm-block-list">
        {blocks.map((block, index) => (
          <div className="adm-block-card" key={block.id}>
            <div className="adm-item-toolbar">
              <span className="adm-drag-handle is-static" aria-hidden="true">⋮⋮</span>
              <span className="adm-item-index">块 {String(index + 1).padStart(2, '0')} · {BLOCK_TYPES.find((item) => item.id === block.type)?.label}</span>
              <span className="adm-item-spacer" />
              <MiniButton onClick={() => onChange(moveBy(blocks, index, -1))} disabled={index === 0} aria-label="上移内容块">↑</MiniButton>
              <MiniButton onClick={() => onChange(moveBy(blocks, index, 1))} disabled={index === blocks.length - 1} aria-label="下移内容块">↓</MiniButton>
              <MiniButton onClick={() => duplicateBlock(index)}>复制</MiniButton>
              <MiniButton onClick={() => onChange(blocks.filter((_, i) => i !== index))} className="is-danger">删除</MiniButton>
            </div>
            <div className="adm-block-body">
              {block.type === 'richText' && (
                <RichTextEditor
                  value={block.html}
                  label={`第 ${index + 1} 个文本块`}
                  onChange={(html) => replaceAt(index, { ...block, html })}
                />
              )}
              {block.type === 'image' && (
                <div className="adm-form-grid">
                  <div className="adm-field-full">
                    <Field label="图片">
                      <MediaSelect
                        store={store}
                        value={block.mediaId || undefined}
                        kinds={['image']}
                        onChange={(mediaId) => {
                          const media = store.media.find((m) => m.id === mediaId);
                          replaceAt(index, {
                            ...block,
                            mediaId: mediaId || '',
                            alt: block.alt || media?.alt || '',
                            caption: block.caption || media?.caption || '',
                          });
                        }}
                      />
                    </Field>
                  </div>
                  <Field label="图片说明（caption，必填）" full>
                    <TextArea rows={2} value={block.caption} onChange={(event) => replaceAt(index, { ...block, caption: event.target.value })} />
                  </Field>
                  <Field label="替代文本（alt）" full>
                    <TextInput value={block.alt} onChange={(event) => replaceAt(index, { ...block, alt: event.target.value })} />
                  </Field>
                  <label className="adm-checkbox-line adm-field-full">
                    <input type="checkbox" checked={Boolean(block.decorative)} onChange={(event) => replaceAt(index, { ...block, decorative: event.target.checked })} />
                    <span>纯装饰图片，允许 alt 为空</span>
                  </label>
                </div>
              )}
              {block.type === 'gallery' && (
                <GalleryItemsEditor
                  store={store}
                  items={block.items}
                  onChange={(items: GalleryItem[]) => replaceAt(index, { ...block, items })}
                  addLabel="为这个图组添加图片"
                />
              )}
              {block.type === 'video' && (
                <VideoEditor
                  store={store}
                  video={block.video}
                  onChange={(video) => replaceAt(index, { ...block, video })}
                />
              )}
              {block.type === 'quote' && (
                <div className="adm-form-grid">
                  <Field label="引用文字（必填）" full>
                    <TextArea rows={3} value={block.text} onChange={(event) => replaceAt(index, { ...block, text: event.target.value })} />
                  </Field>
                  <Field label="出处 / 说明（可选）" full>
                    <TextInput value={block.attribution || ''} placeholder="例如：口径说明" onChange={(event) => replaceAt(index, { ...block, attribution: event.target.value })} />
                  </Field>
                </div>
              )}
              {block.type === 'stat' && (
                <Field label="引用指标（来自数据口径登记表，不在正文里另写数字）" hint="修改指标值会同步到所有引用它的地方。">
                  <Select value={block.metricId} onChange={(event) => replaceAt(index, { ...block, metricId: event.target.value })}>
                    <option value="">请选择指标</option>
                    {store.metrics.map((metric) => (
                      <option key={metric.id} value={metric.id}>{metric.value} · {metric.label}</option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
