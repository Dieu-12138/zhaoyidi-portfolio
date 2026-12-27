import { useState } from 'react';
import type { MediaAsset, Store } from '../lib/types';
import { DIRECTION_LABELS } from '../lib/types';
import { formatBytes, formatLocal } from './client';
import { AdminSection, Button, Field, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
  upload: (file: File, kind: 'image' | 'video' | 'pdf', replaceId?: string) => Promise<MediaAsset>;
}

export default function ResumePanel({ store, update, upload }: Props) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const order = { ai: 0, media: 1, teaching: 2 };
  const resumes = [...store.resumes].sort((a, b) => order[a.direction] - order[b.direction]);

  const handleFile = async (resumeId: string, file: File | undefined) => {
    if (!file) return;
    setErrors((prev) => ({ ...prev, [resumeId]: '' }));
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setErrors((prev) => ({ ...prev, [resumeId]: '请选择 PDF 文件。' }));
      return;
    }
    try {
      const resume = store.resumes.find((item) => item.id === resumeId);
      if (!resume) return;
      const media = await upload(file, 'pdf', resume.mediaId || undefined);
      update((draft) => {
        const target = draft.resumes.find((item) => item.id === resumeId);
        if (target) target.mediaId = media.id;
      });
      setErrors((prev) => ({ ...prev, [resumeId]: '' }));
    } catch (error) {
      setErrors((prev) => ({ ...prev, [resumeId]: (error as Error).message || '上传失败' }));
    }
  };

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Content · Resume</p>
          <h2>简历</h2>
          <p className="adm-editor-meta">三个方向各一份 PDF。上传/替换只影响这一个简历文件；未上传时公开页显示“待上传”且没有下载按钮。</p>
        </div>
      </div>
      <div className="adm-info-box">
        <strong>公开版本提醒：</strong>当前三份是从最新量化终稿移除手机号的公开版，只保留邮箱。替换时请上传同样已脱敏的 PDF；后台不会自动识别 PDF 中的个人敏感信息。
      </div>
      {resumes.map((resume) => {
        const media = resume.mediaId ? store.media.find((m) => m.id === resume.mediaId) : undefined;
        return (
          <AdminSection key={resume.id} title={`${DIRECTION_LABELS[resume.direction]} · ${resume.title}`} eyebrow={resume.direction.toUpperCase()} defaultOpen>
            <div className="adm-form-grid">
              <Field label="简历说明（公开页显示）" full>
                <TextArea rows={2} value={resume.description} onChange={(event) => update((draft) => { const r = draft.resumes.find((item) => item.id === resume.id); if (r) r.description = event.target.value; })} />
              </Field>
              <div className="adm-field-full">
                <div className="adm-resume-file">
                  {media ? (
                    <>
                      <div className="adm-resume-file-icon">PDF</div>
                      <div>
                        <strong>{media.originalName}</strong>
                        <span>{formatBytes(media.bytes)} · 更新于 {formatLocal(media.updatedAt)} · 版本 v{media.version}</span>
                      </div>
                      <a className="adm-button adm-button-ghost adm-button-small" href={`/media/${media.filePath}`} target="_blank" rel="noopener noreferrer">查看当前 PDF ↗</a>
                    </>
                  ) : (
                    <div className="adm-resume-file-missing">这个方向尚未上传简历，公开页显示“待上传”。</div>
                  )}
                </div>
              </div>
              <div className="adm-field-full adm-upload-row">
                <label className="adm-button adm-button-primary adm-button-small adm-file-button">
                  {media ? '替换 PDF' : '上传 PDF'}
                  <input type="file" accept="application/pdf,.pdf" onChange={(event) => { void handleFile(resume.id, event.target.files?.[0]); event.currentTarget.value = ''; }} />
                </label>
                {media && (
                  <Button variant="danger" className="adm-button-small" onClick={() => {
                    if (window.confirm('从该简历位移除文件？原文件仍留在媒体库，可在媒体库中删除（如未被使用）。')) {
                      update((draft) => { const r = draft.resumes.find((item) => item.id === resume.id); if (r) r.mediaId = null; });
                    }
                  }}>移除简历文件</Button>
                )}
                <span className="adm-field-hint">支持 PDF，最大 10 MB。上传成功后可点顶部“保存草稿 / 发布站点”。</span>
              </div>
              {errors[resume.id] && <div className="adm-inline-error adm-field-full">{errors[resume.id]}</div>}
            </div>
          </AdminSection>
        );
      })}
    </div>
  );
}
