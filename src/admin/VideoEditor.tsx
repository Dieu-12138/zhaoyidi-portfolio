import type { Store, VideoItem } from '../lib/types';
import MediaSelect from './MediaSelect';
import { Field, Select, TextInput } from './ui';

interface Props {
  store: Store;
  video: VideoItem;
  onChange: (next: VideoItem) => void;
}

export default function VideoEditor({ store, video, onChange }: Props) {
  const patch = (value: Partial<VideoItem>) => onChange({ ...video, ...value });
  return (
    <div className="adm-form-grid">
      <Field label="视频标题">
        <TextInput value={video.title || ''} placeholder="例如：插件刷新后的自动运行录屏" onChange={(event) => patch({ title: event.target.value })} />
      </Field>
      <Field label="来源">
        <Select
          value={video.sourceType}
          onChange={(event) => patch({ sourceType: event.target.value as VideoItem['sourceType'] })}
        >
          <option value="media">上传的视频文件</option>
          <option value="url">外部视频链接</option>
        </Select>
      </Field>
      <div className="adm-field-full">
        {video.sourceType === 'media' ? (
          <Field label="视频文件" hint="请先在「媒体库」上传 MP4 / WebM，再在这里选择。">
            <MediaSelect store={store} value={video.mediaId} onChange={(id) => patch({ mediaId: id })} kinds={['video']} />
          </Field>
        ) : (
          <Field label="外部视频链接" hint="直接 MP4 / WebM 可以点击后播放；B站、YouTube 等页面会显示为“在新窗口观看”。">
            <TextInput value={video.url || ''} placeholder="https://…" onChange={(event) => patch({ url: event.target.value })} />
          </Field>
        )}
      </div>
      <div className="adm-field-full">
        <Field label="视频封面（poster，可选）" hint="未上传 poster 时，前台显示为带标题和播放按钮的紧凑卡片，不出现空视频框。">
          <MediaSelect store={store} value={video.posterMediaId} onChange={(id) => patch({ posterMediaId: id })} kinds={['image']} />
        </Field>
      </div>
      <Field label="时长标注（可选）">
        <TextInput value={video.durationLabel || ''} placeholder="例如：00:42" onChange={(event) => patch({ durationLabel: event.target.value })} />
      </Field>
      <Field label="视频说明（必填）" full>
        <TextInput value={video.caption} placeholder="这段视频展示了什么？发布前必填。" onChange={(event) => patch({ caption: event.target.value })} />
      </Field>
    </div>
  );
}
