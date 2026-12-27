import { useMemo, useRef, useState } from 'react';
import type { MediaAsset, Store, UploadJob } from '../lib/types';
import { ApiError, formatBytes, formatLocal, humanKind, humanStatus } from './client';
import { imageUrl, mediaFileUrl } from '../lib/media-utils';
import { usageByMedia } from '../lib/usage';
import { Button, EmptyNote, Field, Pill, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
  upload: (file: File, kind: 'image' | 'video' | 'pdf', replaceId?: string) => Promise<MediaAsset>;
  onDeleteMedia: (id: string) => Promise<void>;
  jobs: UploadJob[];
}

const ACCEPT: Record<'image' | 'video' | 'pdf', string> = {
  image: 'image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif',
  video: 'video/mp4,video/webm,.mp4,.webm',
  pdf: 'application/pdf,.pdf',
};

export default function MediaLibrary({ store, update, upload, onDeleteMedia, jobs }: Props) {
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'pdf' | 'unused'>('all');
  const [error, setError] = useState('');
  const [deleteError, setDeleteError] = useState<{ id: string; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const usage = useMemo(() => usageByMedia(store), [store]);
  const media = [...store.media].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const filtered = media.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'unused') return !(usage.get(item.id)?.length);
    return item.kind === filter;
  });

  const patchMedia = (id: string, changes: Partial<MediaAsset>) => update((draft) => {
    const target = draft.media.find((m) => m.id === id);
    if (target) Object.assign(target, changes);
  });

  const runUpload = async (files: FileList | File[], kind: 'image' | 'video' | 'pdf', replaceId?: string) => {
    setError('');
    const list = Array.from(files);
    if (!list.length) return;
    for (const file of list) {
      try {
        await upload(file, kind, replaceId);
      } catch (err) {
        setError(`${file.name}：${(err as Error).message || '上传失败'}`);
        break;
      }
    }
  };

  const handleDelete = async (item: MediaAsset) => {
    if (!window.confirm(`确认删除素材「${item.originalName}」？删除原文件和所有衍生版本，不可恢复。`)) return;
    setError('');
    setDeleteError(null);
    setBusyId(item.id);
    try {
      await onDeleteMedia(item.id);
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.usage?.length) {
        const message = `不能删除：素材仍被使用 → ${apiErr.usage.map((u) => u.label).join('；')}`;
        setError(message);
        setDeleteError({ id: item.id, text: message });
      } else {
        setError(apiErr.message || '删除失败');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Assets · Media Library</p>
          <h2>媒体库</h2>
          <p className="adm-editor-meta">上传图片、MP4 / WebM 视频与 PDF 简历。原图保存在私有目录，网页只显示去 EXIF 的 WebP / AVIF 衍生图。</p>
        </div>
        <div className="adm-editor-actions">
          <input ref={imageInput} type="file" accept={ACCEPT.image} multiple hidden onChange={(event) => { void runUpload(event.target.files || [], 'image'); event.currentTarget.value = ''; }} />
          <input ref={videoInput} type="file" accept={ACCEPT.video} hidden onChange={(event) => { void runUpload(event.target.files || [], 'video'); event.currentTarget.value = ''; }} />
          <input ref={pdfInput} type="file" accept={ACCEPT.pdf} hidden onChange={(event) => { void runUpload(event.target.files || [], 'pdf'); event.currentTarget.value = ''; }} />
          <Button variant="primary" onClick={() => imageInput.current?.click()}>＋ 上传图片</Button>
          <Button variant="soft" onClick={() => videoInput.current?.click()}>＋ 上传视频</Button>
          <Button variant="soft" onClick={() => pdfInput.current?.click()}>＋ 上传 PDF</Button>
        </div>
      </div>
      <div className="adm-info-box">
        <strong>上传限制：</strong>图片 JPG / PNG / WebP / AVIF，单张 ≤20 MB；视频 MP4 / WebM，单个 ≤100 MB；PDF ≤10 MB。大视频请改用外部视频链接或后续对象存储。第一版不做自动转码。
      </div>
      {error && <div className="adm-inline-error" role="alert">{error}</div>}

      <div className="adm-toolbar-line">
        <div className="adm-filter-pills" role="group" aria-label="筛选媒体">
          {[
            ['all', `全部 ${media.length}`],
            ['image', `图片 ${media.filter((m) => m.kind === 'image').length}`],
            ['video', `视频 ${media.filter((m) => m.kind === 'video').length}`],
            ['pdf', `PDF ${media.filter((m) => m.kind === 'pdf').length}`],
            ['unused', `未引用 ${media.filter((m) => !(usage.get(m.id)?.length)).length}`],
          ].map(([key, label]) => (
            <button key={key} type="button" className={`adm-filter-pill${filter === key ? ' is-active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key as typeof filter)}>{label}</button>
          ))}
        </div>
        <span className="adm-project-meta">删除被使用的素材会被阻止，并显示引用位置。</span>
      </div>

      {filtered.length === 0 && <EmptyNote>没有符合条件的素材。可以点击右上角按钮上传。</EmptyNote>}
      <div className="adm-media-grid">
        {filtered.map((item) => {
          const usages = usage.get(item.id) || [];
          const thumb = item.kind === 'image' ? imageUrl(item, 480) : '';
          const fileUrl = mediaFileUrl(item);
          const inputAccept = ACCEPT[item.kind];
          return (
            <article className="adm-media-card" key={item.id}>
              <div className="adm-media-card-preview">
                {thumb ? <img src={thumb} alt={item.alt || ''} loading="lazy" /> : <span className="adm-media-file-badge">{item.kind === 'pdf' ? 'PDF' : '▶'}</span>}
                <div className="adm-media-card-status">
                  <Pill tone={item.kind === 'image' ? 'rose' : item.kind === 'video' ? 'green' : 'neutral'}>{humanKind(item.kind)}</Pill>
                  {item.status !== 'ready' && <Pill tone="red">{humanStatus(item.status)}</Pill>}
                </div>
              </div>
              <div className="adm-media-card-body">
                <h3>{item.originalName}</h3>
                <p className="adm-media-card-meta">
                  {item.width && item.height ? `${item.width}×${item.height} · ` : ''}{formatBytes(item.bytes)} · 更新于 {formatLocal(item.updatedAt)}
                  {item.version > 1 ? ` · v${item.version}` : ''}
                </p>
                <code className="adm-media-id">{item.id}</code>
                <div className="adm-usage-box">
                  <strong>被使用于</strong>
                  {usages.length ? (
                    <ul>
                      {usages.map((u) => <li key={`${u.field}-${u.label}`}><a href={u.href} target="_blank" rel="noopener noreferrer">{u.label} ↗</a></li>)}
                    </ul>
                  ) : (
                    <p>尚未被任何内容引用</p>
                  )}
                </div>
                {item.kind === 'image' && (
                  <div className="adm-form-grid">
                    <div className="adm-field-full">
                      <Field label="默认替代文本（alt）" hint="用于未单独填写 alt 的引用；纯装饰图可留空。">
                        <TextInput value={item.alt || ''} onChange={(event) => patchMedia(item.id, { alt: event.target.value })} />
                      </Field>
                    </div>
                    <div className="adm-field-full">
                      <Field label="默认图片说明（caption）">
                        <TextArea rows={2} value={item.caption || ''} onChange={(event) => patchMedia(item.id, { caption: event.target.value })} />
                      </Field>
                    </div>
                    <label className="adm-checkbox-line adm-field-full">
                      <input type="checkbox" checked={Boolean(item.decorative)} onChange={(event) => patchMedia(item.id, { decorative: event.target.checked })} />
                      <span>默认是纯装饰图</span>
                    </label>
                  </div>
                )}
                <div className="adm-media-card-actions">
                  {fileUrl && <a className="adm-mini-button" href={fileUrl} target="_blank" rel="noopener noreferrer">新窗口查看 ↗</a>}
                  <label className="adm-mini-button adm-file-replace">
                    {item.kind === 'image' ? '替换图片' : item.kind === 'video' ? '替换视频' : '替换 PDF'}
                    <input
                      type="file"
                      accept={inputAccept}
                      onChange={(event) => { void runUpload(event.target.files || [], item.kind, item.id); event.currentTarget.value = ''; }}
                    />
                  </label>
                  <Button variant="danger" className="adm-button-small" disabled={busyId === item.id} onClick={() => { void handleDelete(item); }}>{busyId === item.id ? '删除中…' : '删除'}</Button>
                </div>
                {deleteError?.id === item.id && <div className="adm-inline-error" role="alert">{deleteError.text}</div>}
                <p className="adm-media-replace-note">替换只更新这个素材的文件与尺寸；正文、alt、caption、排序和引用 ID 不变。</p>
              </div>
            </article>
          );
        })}
      </div>

      <section className="adm-jobs">
        <h3>上传任务记录</h3>
        <p>成功与失败都会留在这里；刷新后台后仍可看到。浏览器断网时失败记录可能仅保留在当前会话中。</p>
        {jobs.length === 0 ? <EmptyNote>还没有上传记录。</EmptyNote> : (
          <ul>
            {jobs.slice(0, 12).map((job) => (
              <li key={job.id}>
                <Pill tone={job.status === 'success' ? 'green' : job.status === 'failed' ? 'red' : 'neutral'}>{job.status === 'success' ? '成功' : job.status === 'failed' ? '失败' : '处理中'}</Pill>
                <strong>{job.filename}</strong>
                <span>{job.message}</span>
                <time>{formatLocal(job.at)}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
