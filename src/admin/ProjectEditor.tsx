import { useState } from 'react';
import type { ActionItem, Block, GalleryItem, LinkItem, MediaAsset, Metric, Project, Store, VideoItem } from '../lib/types';
import { WORK_CATEGORIES } from '../lib/types';
import { getProjectHeroMediaKind } from '../lib/project-hero-media';
import { moveBy, uid } from './client';
import GalleryItemsEditor from './GalleryItemsEditor';
import MediaSelect from './MediaSelect';
import ProjectBlocksEditor from './ProjectBlocksEditor';
import VideoEditor from './VideoEditor';
import { AdminSection, Button, EmptyNote, Field, ListTextInput, MiniButton, Select, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  projectId: string;
  update: (mutator: (draft: Store) => void) => void;
  onBack: () => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onPreview: (path: string) => void;
  onPublishProject: (id: string) => void;
  upload: (file: File, kind: 'image' | 'video' | 'pdf', replaceId?: string) => Promise<MediaAsset>;
  busy?: boolean;
}

function MetricFields({ metric, onPatch }: { metric: Metric; onPatch: (patch: Partial<Metric>) => void }) {
  return (
    <div className="adm-form-grid adm-metric-inline">
      <Field label="显示值">
        <TextInput value={metric.value} onChange={(event) => onPatch({ value: event.target.value })} />
      </Field>
      <Field label="含义 / 指标名">
        <TextInput value={metric.label} onChange={(event) => onPatch({ label: event.target.value })} />
      </Field>
      <Field label="短口径（卡片上显示）" full>
        <TextInput value={metric.summary} onChange={(event) => onPatch({ summary: event.target.value })} />
      </Field>
      <Field label="完整口径（详情页与数据口径说明显示，必填）" full>
        <TextArea rows={3} value={metric.note} onChange={(event) => onPatch({ note: event.target.value })} />
      </Field>
      <Field label="归属">
        <TextInput value={metric.attribution} onChange={(event) => onPatch({ attribution: event.target.value })} />
      </Field>
      <Field label="来源定位">
        <TextInput value={metric.sourceRef} onChange={(event) => onPatch({ sourceRef: event.target.value })} />
      </Field>
    </div>
  );
}

export default function ProjectEditor({
  store,
  projectId,
  update,
  onBack,
  onDuplicate,
  onDelete,
  onPreview,
  onPublishProject,
  upload,
  busy = false,
}: Props) {
  const [heroBusy, setHeroBusy] = useState(false);
  const [heroError, setHeroError] = useState('');
  const project = store.projects.find((item) => item.id === projectId);
  if (!project) {
    return (
      <div className="adm-editor">
        <EmptyNote>项目不存在，可能已被删除。</EmptyNote>
        <Button onClick={onBack}>返回项目列表</Button>
      </div>
    );
  }

  const patch = (fn: (target: Project) => void) => update((draft) => {
    const target = draft.projects.find((item) => item.id === project.id);
    if (target) fn(target);
  });

  const heroMediaKind = getProjectHeroMediaKind(project.id);
  const heroKindLabel = heroMediaKind === 'video' ? '演示视频' : '展示图片';
  const heroMedia = project.heroMediaId ? store.media.find((item) => item.id === project.heroMediaId) : undefined;

  const handleHeroUpload = async (file: File | undefined) => {
    if (!file) return;
    const valid = heroMediaKind === 'video'
      ? file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name)
      : file.type.startsWith('image/') || /\.(jpe?g|png|webp|avif)$/i.test(file.name);
    if (!valid) {
      setHeroError(heroMediaKind === 'video' ? '请选择 MP4 / WebM 视频文件。' : '请选择图片文件（JPG / PNG / WebP / AVIF）。');
      return;
    }
    setHeroBusy(true);
    setHeroError('');
    try {
      const media = await upload(file, heroMediaKind);
      patch((p) => { p.heroMediaId = media.id; });
    } catch (error) {
      setHeroError((error as Error).message || '上传失败');
    } finally {
      setHeroBusy(false);
    }
  };

  const patchMetric = (metricId: string, changes: Partial<Metric>) => update((draft) => {
    const metric = draft.metrics.find((item) => item.id === metricId);
    if (metric) Object.assign(metric, changes);
  });

  const addMetricSlot = () => {
    if (project.metricIds.length >= 3) {
      window.alert('首页 / 首屏最多展示 3 个关键指标。请先移除一个再添加。');
      return;
    }
    const unused = store.metrics.find((metric) => !project.metricIds.includes(metric.id))?.id || '';
    patch((p) => { p.metricIds.push(unused); });
  };

  const createMetric = () => {
    if (project.metricIds.length >= 3) {
      window.alert('这个项目已经有 3 个关键指标了。请先移除一个。');
      return;
    }
    const id = uid('metric');
    update((draft) => {
      draft.metrics.push({
        id,
        value: '待补充',
        label: '新指标',
        summary: '待补充短口径',
        note: '请在这里写清数字的样本、范围、归属和限制。',
        attribution: '待确认归属',
        sourceRef: '待补充来源',
      });
      const target = draft.projects.find((item) => item.id === project.id);
      target?.metricIds.push(id);
    });
  };

  const addAction = () => {
    if (project.actions.length >= 4) {
      window.alert('关键动作建议保持在 2–4 个。如果还需要更多内容，请放在正文块里。');
      return;
    }
    patch((p) => { p.actions.push({ id: uid('act'), title: '', text: '' }); });
  };

  const duplicateAction = (index: number) => {
    const copy = { ...project.actions[index], id: uid('act') };
    patch((p) => { p.actions.splice(index + 1, 0, copy); });
  };

  const addVideo = () => {
    const video: VideoItem = { id: uid('video'), title: '', caption: '', sourceType: 'url', url: '', posterMediaId: undefined, durationLabel: '' };
    patch((p) => { p.videos.push(video); });
  };

  const addLink = () => {
    const link: LinkItem = { id: uid('link'), kind: 'demo', label: '', url: '' };
    patch((p) => { p.links.push(link); });
  };

  const aiPlacement = project.placements.find((item) => item.direction === 'ai');
  const setAiPlacement = (enabled: boolean) => {
    patch((p) => {
      if (enabled) {
        if (!p.placements.some((item) => item.direction === 'ai')) {
          const maxOrder = Math.max(0, ...p.placements.filter((item) => item.direction === 'ai').map((item) => item.order));
          p.placements.push({ direction: 'ai', tier: 'supporting', order: maxOrder + 10 });
        }
      } else {
        p.placements = p.placements.filter((item) => item.direction !== 'ai');
      }
    });
  };

  const homeFeatured = project.featuredOnHome;
  const homeOrderDefault = Math.max(0, ...store.projects.map((p) => p.featuredOnHome?.order || 0)) + 10;
  const selectedMetrics = [...new Set(project.metricIds)]
    .map((id) => store.metrics.find((metric) => metric.id === id))
    .filter((metric): metric is Metric => Boolean(metric));

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <button type="button" className="adm-back-link" onClick={onBack}>← 返回项目列表</button>
          <h2>{project.title || '未命名项目'}</h2>
          <p className="adm-editor-meta">
            <code>{project.slug}</code>
            <span>·</span>
            <span>{project.status === 'published' ? '公开快照仍使用上次发布版本' : '草稿，不在公开站展示'}</span>
          </p>
        </div>
        <div className="adm-editor-actions">
          <Button variant="ghost" onClick={() => onPreview(`/work/${project.slug}/?preview=1`)}>预览草稿</Button>
          <Button variant="ghost" onClick={() => onDuplicate(project.id)} disabled={busy}>复制</Button>
          <Button variant="danger" onClick={() => onDelete(project.id)} disabled={busy}>删除</Button>
          <Button variant="primary" onClick={() => onPublishProject(project.id)} disabled={busy}>
            {busy ? '处理中…' : '发布此项目'}
          </Button>
        </div>
      </div>
      <p className="adm-editor-tip">“发布此项目”会把项目状态设为已发布、保存草稿并发布整个站点；未完成的内容请先只点顶部的“保存草稿”。</p>

      <AdminSection title="基本信息" eyebrow="01 · Basic">
        <div className="adm-form-grid">
          <Field label="项目标题（2–48 字符）" full>
            <TextInput value={project.title} onChange={(event) => patch((p) => { p.title = event.target.value; })} />
          </Field>
          <Field label="slug（小写字母、数字、连字符，全站唯一）">
            <TextInput value={project.slug} onChange={(event) => patch((p) => { p.slug = event.target.value; })} />
          </Field>
          <Field label="角色 / 身份">
            <TextInput value={project.role} placeholder="例如：独立开发者" onChange={(event) => patch((p) => { p.role = event.target.value; })} />
          </Field>
          <Field label="时间显示">
            <TextInput value={project.date.display} placeholder="例如：2026.12" onChange={(event) => patch((p) => { p.date.display = event.target.value; })} />
          </Field>
          <Field label="开始时间（内部记录）">
            <TextInput value={project.date.start} placeholder="2026-12" onChange={(event) => patch((p) => { p.date.start = event.target.value; })} />
          </Field>
          <Field label="结束时间（内部记录）">
            <TextInput value={project.date.end} placeholder="2026-12" onChange={(event) => patch((p) => { p.date.end = event.target.value; })} />
          </Field>
          <Field label="项目归属">
            <Select value={project.teamType} onChange={(event) => patch((p) => { p.teamType = event.target.value as Project['teamType']; })}>
              <option value="independent">独立项目</option>
              <option value="team">团队项目</option>
            </Select>
          </Field>
          <Field label="归属说明（显示在 Hero）" full>
            <TextInput value={project.teamLabel} placeholder="例如：项目团队 · 个人负责数据工程" onChange={(event) => patch((p) => { p.teamLabel = event.target.value; })} />
          </Field>
          <Field label="一句话价值（12–96 字符，卡片与 Hero 共用同一句）" full>
            <TextArea rows={2} value={project.oneLiner} onChange={(event) => patch((p) => { p.oneLiner = event.target.value; })} />
          </Field>
          <Field label="标签（用逗号分隔，最多 8 个）">
            <ListTextInput value={project.tags} onChange={(next) => patch((p) => { p.tags = next.slice(0, 8); })} placeholder="例如：DeepSeek Harness 插件，CUA" />
          </Field>
          <Field label="封面图片（可选；替换只换这一个引用）">
            <MediaSelect store={store} value={project.coverMediaId} kinds={['image']} onChange={(id) => patch((p) => { p.coverMediaId = id; })} />
          </Field>
          <div className="adm-field-full">
            <span className="adm-field-label">作品分类（筛选器使用）</span>
            <div className="adm-check-grid">
              {WORK_CATEGORIES.map((category) => (
                <label key={category.id} className="adm-checkbox-line">
                  <input
                    type="checkbox"
                    checked={project.categories.includes(category.id)}
                    onChange={(event) => patch((p) => {
                      if (event.target.checked) p.categories = [...new Set([...p.categories, category.id])];
                      else p.categories = p.categories.filter((item) => item !== category.id);
                    })}
                  />
                  <span>{category.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </AdminSection>

      <AdminSection title="右侧展示模块" eyebrow="01B · Side Media" defaultOpen>
        <p className="adm-section-help">
          {heroMediaKind === 'video'
            ? '显示在项目详情页首屏右侧。上传 MP4 / WebM 演示视频，访客点击播放按钮即可观看。'
            : '显示在项目详情页首屏右侧。这个项目的模块类型是展示图片，请上传一张项目图片。'}
        </p>
        <div className="adm-form-grid">
          <div className="adm-field-full">
            <Field label={heroKindLabel}>
              <MediaSelect store={store} value={project.heroMediaId} kinds={[heroMediaKind]} onChange={(id) => patch((p) => { p.heroMediaId = id; })} />
            </Field>
          </div>
          <div className="adm-field-full adm-upload-row">
            <label className="adm-button adm-button-primary adm-button-small adm-file-button">
              {heroBusy ? '上传中…' : heroMedia ? `替换${heroKindLabel}` : `上传${heroKindLabel}`}
              <input
                type="file"
                accept={heroMediaKind === 'video' ? 'video/mp4,video/webm,.mp4,.webm' : 'image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif'}
                disabled={heroBusy}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.currentTarget.value = '';
                  void handleHeroUpload(file);
                }}
              />
            </label>
            {heroMedia && (
              <Button variant="ghost" className="adm-button-small" onClick={() => patch((p) => { p.heroMediaId = undefined; })}>清除右侧媒体</Button>
            )}
            <span className="adm-field-hint">上传成功后记得保存草稿 / 发布站点。</span>
          </div>
          {heroError && <div className="adm-inline-error adm-field-full">{heroError}</div>}
        </div>
      </AdminSection>

      <AdminSection title="业绩数字" eyebrow="02 · Key Results">
        <p className="adm-section-help">最多 3 个。每个数字只在指标登记表中维护一次；此处修改会同步到首页、卡片、详情页与数据口径说明。</p>
        <div className="adm-metric-slots">
          {[0, 1, 2].map((slot) => {
            const metricId = project.metricIds[slot];
            if (!metricId && slot >= project.metricIds.length) return null;
            return (
              <div className="adm-metric-slot" key={slot}>
                <div className="adm-inline-row">
                  <span className="adm-inline-index">指标 {slot + 1}</span>
                  <Select
                    value={metricId || ''}
                    onChange={(event) => patch((p) => {
                      if (!event.target.value) p.metricIds.splice(slot, 1);
                      else p.metricIds[slot] = event.target.value;
                    })}
                  >
                    <option value="">未选择</option>
                    {store.metrics.map((metric) => (
                      <option key={metric.id} value={metric.id}>{metric.value} · {metric.label}</option>
                    ))}
                  </Select>
                  <Button variant="soft" className="adm-button-small" onClick={() => patch((p) => { p.metricIds.splice(slot, 1); })}>移除</Button>
                </div>
              </div>
            );
          })}
          {project.metricIds.length === 0 && <EmptyNote>还没有绑定关键结果。可以从指标登记表选择，或新建一个。</EmptyNote>}
        </div>
        <div className="adm-inline-actions">
          <Button variant="soft" onClick={addMetricSlot}>＋ 添加指标位</Button>
          <Button variant="soft" onClick={createMetric}>＋ 新建指标</Button>
        </div>
        {selectedMetrics.map((metric) => (
          <details className="adm-metric-detail" key={metric.id}>
            <summary>编辑指标：{metric.value} · {metric.label}</summary>
            <MetricFields metric={metric} onPatch={(changes) => patchMetric(metric.id, changes)} />
          </details>
        ))}
      </AdminSection>

      <AdminSection title="背景与目标" eyebrow="03 · Context">
        <div className="adm-form-grid">
          <Field label="问题 / 背景" full>
            <TextArea rows={3} value={project.challenge.problem} onChange={(event) => patch((p) => { p.challenge.problem = event.target.value; })} />
          </Field>
          <Field label="目标">
            <TextArea rows={4} value={project.challenge.goal} onChange={(event) => patch((p) => { p.challenge.goal = event.target.value; })} />
          </Field>
          <Field label="我的责任">
            <TextArea rows={4} value={project.challenge.responsibility} onChange={(event) => patch((p) => { p.challenge.responsibility = event.target.value; })} />
          </Field>
        </div>
      </AdminSection>

      <AdminSection title="关键动作" eyebrow="04 · Actions">
        <p className="adm-section-help">发布需要 2–4 个动作。每个动作只写标题 + 具体做法 / 取舍，详细证据放在正文块与图组里。</p>
        <div className="adm-list-stack">
          {project.actions.map((action, index) => (
            <div className="adm-subcard" key={action.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">动作 {String(index + 1).padStart(2, '0')}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => patch((p) => { p.actions = moveBy(p.actions, index, -1); })} disabled={index === 0} aria-label="上移动作">↑</MiniButton>
                <MiniButton onClick={() => patch((p) => { p.actions = moveBy(p.actions, index, 1); })} disabled={index === project.actions.length - 1} aria-label="下移动作">↓</MiniButton>
                <MiniButton onClick={() => duplicateAction(index)}>复制</MiniButton>
                <MiniButton className="is-danger" onClick={() => patch((p) => { p.actions = p.actions.filter((item) => item.id !== action.id); })}>删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <Field label="动作标题" full>
                  <TextInput value={action.title} onChange={(event) => patch((p) => { const a = p.actions.find((item) => item.id === action.id); if (a) a.title = event.target.value; })} />
                </Field>
                <Field label="做法 / 取舍" full>
                  <TextArea rows={3} value={action.text} onChange={(event) => patch((p) => { const a = p.actions.find((item) => item.id === action.id); if (a) a.text = event.target.value; })} />
                </Field>
                <div className="adm-field-full">
                  <Field label="关联图片或视频（可选）" hint="图片显示为可放大图；视频以点击后加载的播放器呈现。为空不占位。">
                    <MediaSelect
                      store={store}
                      value={action.mediaId}
                      kinds={['image', 'video']}
                      onChange={(id) => patch((p) => { const a = p.actions.find((item) => item.id === action.id); if (a) a.mediaId = id; })}
                    />
                  </Field>
                </div>
              </div>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={addAction}>＋ 添加动作</Button>
      </AdminSection>

      <AdminSection title="正文内容块" eyebrow="05 · Blocks" defaultOpen={false}>
        <p className="adm-section-help">正文块显示在关键动作之后、演示与证据之前。可添加文本、单图、图组、视频、引用、数据卡，并上移、下移、复制、删除。</p>
        <ProjectBlocksEditor store={store} blocks={project.blocks} onChange={(blocks: Block[]) => patch((p) => { p.blocks = blocks; })} />
      </AdminSection>

      <AdminSection title="证据图组" eyebrow="06 · Gallery" defaultOpen={false}>
        <p className="adm-section-help">集中展示在「演示与证据」，可拖动排序、填写说明与 alt。素材没有上传时此节在前台自动隐藏。</p>
        <GalleryItemsEditor store={store} items={project.gallery} onChange={(items: GalleryItem[]) => patch((p) => { p.gallery = items; })} />
      </AdminSection>

      <AdminSection title="视频" eyebrow="07 · Videos" defaultOpen={false}>
        <p className="adm-section-help">支持已上传的 MP4 / WebM，或粘贴外部视频链接。默认不自动加载，点击后才播放。</p>
        <div className="adm-list-stack">
          {project.videos.map((video, index) => (
            <div className="adm-subcard" key={video.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">视频 {String(index + 1).padStart(2, '0')}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => patch((p) => { p.videos = moveBy(p.videos, index, -1); })} disabled={index === 0}>↑</MiniButton>
                <MiniButton onClick={() => patch((p) => { p.videos = moveBy(p.videos, index, 1); })} disabled={index === project.videos.length - 1}>↓</MiniButton>
                <MiniButton className="is-danger" onClick={() => patch((p) => { p.videos = p.videos.filter((item) => item.id !== video.id); })}>删除</MiniButton>
              </div>
              <VideoEditor
                store={store}
                video={video}
                onChange={(next) => patch((p) => { const i = p.videos.findIndex((item) => item.id === next.id); if (i >= 0) p.videos[i] = next; })}
              />
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={addVideo}>＋ 添加视频</Button>
      </AdminSection>

      <AdminSection title="结果、边界与复盘" eyebrow="08 · Results" defaultOpen={false}>
        <div className="adm-form-grid">
          <Field label="结果与验证说明" full>
            <TextArea rows={3} value={project.resultsText} onChange={(event) => patch((p) => { p.resultsText = event.target.value; })} />
          </Field>
          <Field label="个人贡献">
            <TextArea rows={4} value={project.personalContribution} onChange={(event) => patch((p) => { p.personalContribution = event.target.value; })} />
          </Field>
          <Field label="团队边界 / 归属">
            <TextArea rows={4} value={project.teamBoundary} onChange={(event) => patch((p) => { p.teamBoundary = event.target.value; })} />
          </Field>
          <Field label="限制与反思" full>
            <TextArea rows={4} value={project.limitations} onChange={(event) => patch((p) => { p.limitations = event.target.value; })} />
          </Field>
          <Field label="下一步（可选；资料未提供时留空，不在正文编造）" full>
            <TextArea rows={3} value={project.nextSteps} onChange={(event) => patch((p) => { p.nextSteps = event.target.value; })} />
          </Field>
        </div>
      </AdminSection>

      <AdminSection title="链接" eyebrow="09 · Links" defaultOpen={false}>
        <p className="adm-section-help">为空时前台完全不显示按钮。演示链接可另填 iframe 地址；不填时只显示普通外链。</p>
        <div className="adm-list-stack">
          {project.links.map((link) => (
            <div className="adm-subcard" key={link.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">链接</span>
                <span className="adm-item-spacer" />
                <MiniButton className="is-danger" onClick={() => patch((p) => { p.links = p.links.filter((item) => item.id !== link.id); })}>删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <Field label="类型">
                  <Select value={link.kind} onChange={(event) => patch((p) => { const l = p.links.find((item) => item.id === link.id); if (l) l.kind = event.target.value as LinkItem['kind']; })}>
                    <option value="demo">演示</option><option value="repo">仓库</option><option value="article">原文</option><option value="video">视频</option><option value="other">链接</option>
                  </Select>
                </Field>
                <Field label="按钮文字">
                  <TextInput value={link.label} onChange={(event) => patch((p) => { const l = p.links.find((item) => item.id === link.id); if (l) l.label = event.target.value; })} />
                </Field>
                <Field label="跳转地址（https://… 或站内 /…）" full>
                  <TextInput value={link.url} onChange={(event) => patch((p) => { const l = p.links.find((item) => item.id === link.id); if (l) l.url = event.target.value; })} />
                </Field>
                <Field label="可选：点击加载的 iframe 地址（仅 https）" hint="填写后在「演示与证据」出现“加载演示”入口，用户点击前不会请求该地址。" full>
                  <TextInput
                    value={link.embed?.src || ''}
                    placeholder="不填则只显示普通外链"
                    onChange={(event) => patch((p) => {
                      const l = p.links.find((item) => item.id === link.id);
                      if (!l) return;
                      const src = event.target.value.trim();
                      if (!src) delete l.embed;
                      else l.embed = { ...(l.embed || {}), src, title: l.embed?.title || l.label };
                    })}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={addLink}>＋ 添加链接</Button>
      </AdminSection>

      <AdminSection title="排序、精选与发布设置" eyebrow="10 · Placement" defaultOpen={false}>
        <div className="adm-form-grid">
          <Field label="项目状态">
            <Select value={project.status} onChange={(event) => patch((p) => { p.status = event.target.value as Project['status']; })}>
              <option value="draft">草稿（只出现在后台草稿预览）</option>
              <option value="published">已发布（下次发布站点后公开）</option>
            </Select>
          </Field>
          <Field label="全局作品排序（数字越小越靠前）">
            <TextInput type="number" value={project.workOrder} onChange={(event) => patch((p) => { p.workOrder = Number(event.target.value) || 0; })} />
          </Field>
          <div className="adm-field-full">
            <span className="adm-field-label">AI 方向首页展示</span>
            <div className="adm-form-grid adm-form-grid-inline">
              <label className="adm-checkbox-line">
                <input type="checkbox" checked={Boolean(aiPlacement)} onChange={(event) => setAiPlacement(event.target.checked)} />
                <span>在 AI 方向展示</span>
              </label>
              {aiPlacement && (
                <>
                  <Select value={aiPlacement.tier} aria-label="展示层级" onChange={(event) => patch((p) => { const a = p.placements.find((item) => item.direction === 'ai'); if (a) a.tier = event.target.value as typeof a.tier; })}>
                    <option value="flagship">旗舰</option><option value="secondary">重点</option><option value="supporting">补充</option>
                  </Select>
                  <TextInput type="number" aria-label="方向内排序" value={aiPlacement.order} onChange={(event) => patch((p) => { const a = p.placements.find((item) => item.direction === 'ai'); if (a) a.order = Number(event.target.value) || 0; })} />
                </>
              )}
            </div>
            <p className="adm-field-hint">内容与教育方向页面将在下一阶段上线；当前只配置 AI 方向。</p>
          </div>
          <div className="adm-field-full">
            <span className="adm-field-label">首页精选</span>
            <div className="adm-inline-row">
              <label className="adm-checkbox-line">
                <input
                  type="checkbox"
                  checked={Boolean(homeFeatured)}
                  onChange={(event) => patch((p) => { p.featuredOnHome = event.target.checked ? { order: p.featuredOnHome?.order || homeOrderDefault } : null; })}
                />
                <span>在首页「代表作品」显示（最多取前 4 个）</span>
              </label>
              {homeFeatured && (
                <TextInput type="number" aria-label="首页精选排序" value={homeFeatured.order} onChange={(event) => patch((p) => { if (p.featuredOnHome) p.featuredOnHome.order = Number(event.target.value) || 0; })} />
              )}
            </div>
          </div>
          <div className="adm-field-full">
            <span className="adm-field-label">相关项目（手动维护；上一个 / 下一个按当前方向顺序自动生成）</span>
            <div className="adm-check-grid">
              {store.projects.filter((p) => p.id !== project.id).map((p) => (
                <label className="adm-checkbox-line" key={p.id}>
                  <input
                    type="checkbox"
                    checked={project.relatedProjectIds.includes(p.id)}
                    onChange={(event) => patch((target) => {
                      if (event.target.checked) target.relatedProjectIds = [...new Set([...target.relatedProjectIds, p.id])];
                      else target.relatedProjectIds = target.relatedProjectIds.filter((id) => id !== p.id);
                    })}
                  />
                  <span>{p.title}</span>
                </label>
              ))}
            </div>
          </div>
          <Field label="SEO 标题（可选，留空使用项目名）">
            <TextInput value={project.seo?.title || ''} onChange={(event) => patch((p) => { p.seo = { ...(p.seo || {}), title: event.target.value }; })} />
          </Field>
          <Field label="SEO 描述（可选，留空使用一句话价值）">
            <TextInput value={project.seo?.description || ''} onChange={(event) => patch((p) => { p.seo = { ...(p.seo || {}), description: event.target.value }; })} />
          </Field>
        </div>
      </AdminSection>

      <div className="adm-editor-bottom-actions">
        <Button variant="ghost" onClick={onBack}>返回项目列表</Button>
        <Button variant="primary" onClick={() => onPublishProject(project.id)} disabled={busy}>{busy ? '处理中…' : '保存并发布此项目'}</Button>
      </div>
    </div>
  );
}
