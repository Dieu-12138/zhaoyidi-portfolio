import { useState } from 'react';
import type { Experience, MediaAsset, Store } from '../lib/types';
import { uid } from './client';
import ExperienceEditor from './ExperienceEditor';
import MediaSelect from './MediaSelect';
import { AdminSection, Button, EmptyNote, Pill } from './ui';
import { EXPERIENCE_PRODUCT_SLIDES } from '../lib/experience-product';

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
  const [imageBusy, setImageBusy] = useState<string | null>(null);
  const [imageErrors, setImageErrors] = useState<Record<string, string>>({});
  const heroId = store.site.experienceHeroMediaId || null;
  const productIds = EXPERIENCE_PRODUCT_SLIDES.map((_, index) => store.site.experienceProductMediaIds?.[index] || null);

  const setSlotImage = (key: string, mediaId?: string) => {
    update((draft) => {
      if (key === 'hero') {
        draft.site.experienceHeroMediaId = mediaId || null;
        return;
      }
      const index = Number(key.replace('product-', ''));
      const ids = EXPERIENCE_PRODUCT_SLIDES.map((_, slot) => draft.site.experienceProductMediaIds?.[slot] || null);
      ids[index] = mediaId || null;
      draft.site.experienceProductMediaIds = ids;
    });
  };

  const handleSlotUpload = async (key: string, file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|avif)$/i.test(file.name)) {
      setImageErrors((prev) => ({ ...prev, [key]: '请选择图片文件（JPG / PNG / WebP / AVIF）。' }));
      return;
    }
    setImageBusy(key);
    setImageErrors((prev) => ({ ...prev, [key]: '' }));
    try {
      const media = await upload(file, 'image');
      setSlotImage(key, media.id);
    } catch (error) {
      setImageErrors((prev) => ({ ...prev, [key]: (error as Error).message || '上传失败' }));
    } finally {
      setImageBusy(null);
    }
  };

  const renderImageSlot = (key: string, label: string, mediaId: string | null) => {
    const media = mediaId ? store.media.find((item) => item.id === mediaId) : undefined;
    return (
      <div className="adm-showcase-slot" key={key}>
        <div className="adm-showcase-slot-head">
          <strong>{label}</strong>
          {media && <span>{media.originalName}</span>}
        </div>
        <MediaSelect
          store={store}
          value={mediaId || undefined}
          onChange={(id) => setSlotImage(key, id)}
          kinds={['image']}
          emptyLabel="未选择（不显示）"
        />
        <div className="adm-showcase-slot-actions">
          <label className="adm-button adm-button-primary adm-button-small adm-file-button">
            {imageBusy === key ? '上传中…' : media ? '上传并替换' : '上传图片'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
              disabled={imageBusy === key}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.currentTarget.value = '';
                void handleSlotUpload(key, file);
              }}
            />
          </label>
          {media && (
            <Button variant="ghost" className="adm-button-small" onClick={() => setSlotImage(key)}>清除这个位置</Button>
          )}
        </div>
        {imageErrors[key] && <div className="adm-inline-error">{imageErrors[key]}</div>}
      </div>
    );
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
      <AdminSection title="经历页图片展示" eyebrow="00 · Experience Images" defaultOpen>
        <p className="adm-section-help">首屏只放一张主图，显示在 /experience/ 右侧；主图下方有“查看该实习相关的产品图片”链接，点击进入四张图的产品详情页。详情页固定四张，按从左到右、从上到下为 01 卡片翻转、02 删除单词、03 添加单词、04 搜索单词；每个位置都可以上传、替换或清除。</p>
        <div className="adm-showcase-group">
          <h3 className="adm-subheading">首屏主图</h3>
          <div className="adm-showcase-grid adm-showcase-grid-single">
            {renderImageSlot('hero', '首屏主图', heroId)}
          </div>
        </div>
        <div className="adm-showcase-group">
          <h3 className="adm-subheading">产品图片详情页（01 → 04）</h3>
          <div className="adm-showcase-grid is-four">
            {EXPERIENCE_PRODUCT_SLIDES.map((slide, index) => renderImageSlot(`product-${index}`, `${slide.number} ${slide.title}`, productIds[index]))}
          </div>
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
