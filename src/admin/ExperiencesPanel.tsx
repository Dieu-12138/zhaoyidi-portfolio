import { useState } from 'react';
import type { Experience, MediaAsset, Store } from '../lib/types';
import { uid } from './client';
import ExperienceEditor from './ExperienceEditor';
import MediaSelect from './MediaSelect';
import { AdminSection, Button, EmptyNote, Pill } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
  upload: (file: File, kind: 'image' | 'video' | 'pdf', replaceId?: string) => Promise<MediaAsset>;
}

function blankExperience(): Experience {
  return {
    id: uid('exp'),
    slug: `experience-${Date.now().toString(36)}`,
    org: '未命名经历',
    role: '',
    date: { start: '', end: '', display: '' },
    directions: ['media'],
    background: '',
    tasks: '',
    actions: [],
    metricIds: [],
    outputs: '',
    personalContribution: '',
    teamBoundary: '',
    limitations: '',
    nextSteps: '',
    tools: [],
    gallery: [],
    cases: [],
    relatedProjectIds: [],
  };
}

export default function ExperiencesPanel({ store, update, upload }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showcaseBusy, setShowcaseBusy] = useState<number | null>(null);
  const [showcaseErrors, setShowcaseErrors] = useState<Record<number, string>>({});
  const showcaseIds = [0, 1, 2].map((index) => store.site.experienceShowcaseMediaIds?.[index] || null);

  const setShowcaseId = (index: number, mediaId?: string) => {
    update((draft) => {
      const ids = [0, 1, 2].map((slot) => draft.site.experienceShowcaseMediaIds?.[slot] || null);
      ids[index] = mediaId || null;
      draft.site.experienceShowcaseMediaIds = ids;
    });
  };

  const handleShowcaseUpload = async (index: number, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setShowcaseErrors((prev) => ({ ...prev, [index]: '请选择图片文件（JPG / PNG / WebP / AVIF）。' }));
      return;
    }
    setShowcaseBusy(index);
    setShowcaseErrors((prev) => ({ ...prev, [index]: '' }));
    try {
      const media = await upload(file, 'image');
      setShowcaseId(index, media.id);
    } catch (error) {
      setShowcaseErrors((prev) => ({ ...prev, [index]: (error as Error).message || '上传失败' }));
    } finally {
      setShowcaseBusy(null);
    }
  };

  if (selectedId) {
    return <ExperienceEditor store={store} experienceId={selectedId} update={update} onBack={() => setSelectedId(null)} />;
  }
  const create = () => {
    const item = blankExperience();
    update((draft) => { draft.experiences.push(item); });
    setSelectedId(item.id);
  };
  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Content · Experience</p>
          <h2>实习与教学经历</h2>
          <p className="adm-editor-meta">这些内容同时出现在 /experience/ 与相关项目的摘要里；数字必须引用同一份指标登记表。</p>
        </div>
        <div className="adm-editor-actions"><Button variant="primary" onClick={create}>＋ 新建经历</Button></div>
      </div>
      <AdminSection title="首屏项目展示图片" eyebrow="00 · Hero Showcase" defaultOpen>
        <p className="adm-section-help">上传或从媒体库选择三张图片，会显示在 /experience/ 首屏右侧；按从左到右、从上到下展示。没有选择的位置不显示，三道位置都可以随时更换或清除。</p>
        <div className="adm-showcase-grid">
          {[0, 1, 2].map((index) => {
            const mediaId = showcaseIds[index];
            const media = mediaId ? store.media.find((item) => item.id === mediaId) : undefined;
            return (
              <div className="adm-showcase-slot" key={index}>
                <div className="adm-showcase-slot-head">
                  <strong>展示图片 {index + 1}</strong>
                  {media && <span>{media.originalName}</span>}
                </div>
                <MediaSelect
                  store={store}
                  value={mediaId || undefined}
                  onChange={(id) => setShowcaseId(index, id)}
                  kinds={['image']}
                  emptyLabel="未选择（不显示）"
                />
                <div className="adm-showcase-slot-actions">
                  <label className="adm-button adm-button-primary adm-button-small adm-file-button">
                    {showcaseBusy === index ? '上传中…' : media ? '上传并替换' : '上传图片'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
                      disabled={showcaseBusy === index}
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.currentTarget.value = '';
                        void handleShowcaseUpload(index, file);
                      }}
                    />
                  </label>
                  {media && (
                    <Button variant="ghost" className="adm-button-small" onClick={() => setShowcaseId(index)}>清除这个位置</Button>
                  )}
                </div>
                {showcaseErrors[index] && <div className="adm-inline-error">{showcaseErrors[index]}</div>}
              </div>
            );
          })}
        </div>
      </AdminSection>
      {store.experiences.length === 0 && <EmptyNote>还没有实习或教学经历。</EmptyNote>}
      <div className="adm-project-list">
        {store.experiences.map((exp) => (
          <div className="adm-project-row" key={exp.id}>
            <div className="adm-project-order"><span>{exp.directions.map((d) => d === 'teaching' ? '教育' : d === 'media' ? '内容' : 'AI').join(' / ') || '—'}</span></div>
            <button type="button" className="adm-project-title" onClick={() => setSelectedId(exp.id)}>
              <strong>{exp.org}</strong>
              <code>{exp.slug}</code>
            </button>
            <div className="adm-project-tags">
              <Pill tone="rose">{exp.role || '未填角色'}</Pill>
              <span className="adm-project-meta">{exp.date.display || '未填时间'} · {exp.metricIds.length} 个指标 · {exp.cases.length} 个教学案例</span>
            </div>
            <div className="adm-project-actions">
              <Button variant="primary" className="adm-button-small" onClick={() => setSelectedId(exp.id)}>编辑</Button>
              <Button
                variant="danger"
                className="adm-button-small"
                onClick={() => {
                  if (!window.confirm(`删除经历「${exp.org}」？保存并发布后才会从公开页移除。`)) return;
                  update((draft) => { draft.experiences = draft.experiences.filter((e) => e.id !== exp.id); });
                }}
              >删除</Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
