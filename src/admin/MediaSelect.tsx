import { Select } from './ui';
import type { MediaKind, Store } from '../lib/types';
import { formatBytes, formatLocal } from './client';
import { imageUrl, mediaFileUrl } from '../lib/media-utils';

interface Props {
  store: Store;
  value: string | undefined;
  onChange: (id: string | undefined) => void;
  kinds?: MediaKind[];
  allowEmpty?: boolean;
  emptyLabel?: string;
  showPreview?: boolean;
}

export default function MediaSelect({
  store,
  value,
  onChange,
  kinds = ['image'],
  allowEmpty = true,
  emptyLabel = '未选择',
  showPreview = true,
}: Props) {
  const media = store.media.find((item) => item.id === value);
  const options = store.media
    .filter((item) => item.status === 'ready' && kinds.includes(item.kind))
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const preview = media && media.kind === 'image' ? imageUrl(media, 480) : '';
  const fileUrl = media ? mediaFileUrl(media) : '';

  return (
    <div className="adm-media-select-wrap">
      <Select
        value={value || ''}
        onChange={(event) => onChange(event.target.value || undefined)}
        aria-label="选择媒体"
      >
        {allowEmpty && <option value="">{emptyLabel}</option>}
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.originalName} · {formatBytes(item.bytes)} · {formatLocal(item.updatedAt)}
          </option>
        ))}
      </Select>
      {showPreview && media && (
        <div className="adm-media-preview">
          {preview ? (
            <img src={preview} alt="" />
          ) : (
            <span className="adm-media-file-badge">{media.kind === 'video' ? '▶ 视频' : media.kind === 'pdf' ? 'PDF' : '文件'}</span>
          )}
          <div>
            <strong>{media.originalName}</strong>
            <span>
              {media.kind === 'image' && media.width ? `${media.width}×${media.height} · ` : ''}
              {formatBytes(media.bytes)}
            </span>
            {fileUrl && <a href={fileUrl} target="_blank" rel="noopener noreferrer">新窗口查看 ↗</a>}
          </div>
        </div>
      )}
    </div>
  );
}
