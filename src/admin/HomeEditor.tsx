import type { DirectionConfig, Store } from '../lib/types';
import { AdminSection, EmptyNote, Field, Select, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
}

export default function HomeEditor({ store, update }: Props) {
  const home = store.site.home;
  const ai = store.directions.find((d) => d.id === 'ai');
  const otherDirections = store.directions.filter((d) => d.id !== 'ai').sort((a, b) => a.order - b.order);
  const featured = [...store.projects].sort((a, b) => a.workOrder - b.workOrder);
  const maxHomeOrder = Math.max(0, ...store.projects.map((p) => p.featuredOnHome?.order || 0));

  const patchAi = (fn: (direction: DirectionConfig) => void) => update((draft) => {
    const direction = draft.directions.find((d) => d.id === 'ai');
    if (direction) fn(direction);
  });

  const patchDirection = (id: string, fn: (direction: DirectionConfig) => void) => update((draft) => {
    const direction = draft.directions.find((d) => d.id === id);
    if (direction) fn(direction);
  });

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Content · Home</p>
          <h2>首页与方向首页</h2>
          <p className="adm-editor-meta">首页主文案、AI 方向首屏、三个方向入口卡与首页精选。</p>
        </div>
      </div>

      <AdminSection title="首页 Hero" eyebrow="01 · Hero">
        <div className="adm-form-grid">
          <Field label="眉题">
            <TextInput value={home.heroEyebrow} onChange={(event) => update((draft) => { draft.site.home.heroEyebrow = event.target.value; })} />
          </Field>
          <Field label="主按钮文字">
            <TextInput value={home.primaryLabel} onChange={(event) => update((draft) => { draft.site.home.primaryLabel = event.target.value; })} />
          </Field>
          <Field label="主按钮链接">
            <TextInput value={home.primaryHref} onChange={(event) => update((draft) => { draft.site.home.primaryHref = event.target.value; })} />
          </Field>
          <Field label="次按钮文字">
            <TextInput value={home.secondaryLabel} onChange={(event) => update((draft) => { draft.site.home.secondaryLabel = event.target.value; })} />
          </Field>
          <Field label="次按钮链接">
            <TextInput value={home.secondaryHref} onChange={(event) => update((draft) => { draft.site.home.secondaryHref = event.target.value; })} />
          </Field>
          <Field label="首页主标题" full>
            <TextArea rows={2} value={home.heroTitle} onChange={(event) => update((draft) => { draft.site.home.heroTitle = event.target.value; })} />
          </Field>
          <Field label="首页短介绍（2–3 行）" full>
            <TextArea rows={3} value={home.heroIntro} onChange={(event) => update((draft) => { draft.site.home.heroIntro = event.target.value; })} />
          </Field>
          <Field label="代表作品区标题">
            <TextInput value={home.featuredTitle} onChange={(event) => update((draft) => { draft.site.home.featuredTitle = event.target.value; })} />
          </Field>
          <Field label="方向区标题">
            <TextInput value={home.directionsTitle} onChange={(event) => update((draft) => { draft.site.home.directionsTitle = event.target.value; })} />
          </Field>
          <Field label="首页中间引语" full>
            <TextArea rows={2} value={home.closingQuote} onChange={(event) => update((draft) => { draft.site.home.closingQuote = event.target.value; })} />
          </Field>
          <Field label="简历区说明" full>
            <TextArea rows={2} value={home.closingNote} onChange={(event) => update((draft) => { draft.site.home.closingNote = event.target.value; })} />
          </Field>
          <Field label="简历旁文字链接">
            <TextInput value={home.closingLinkLabel} onChange={(event) => update((draft) => { draft.site.home.closingLinkLabel = event.target.value; })} />
          </Field>
          <Field label="简历旁文字链接地址">
            <TextInput value={home.closingLinkHref} onChange={(event) => update((draft) => { draft.site.home.closingLinkHref = event.target.value; })} />
          </Field>
        </div>
      </AdminSection>

      {ai && (
        <AdminSection title="AI 方向首页（当前已上线）" eyebrow="02 · Direction / AI">
          <div className="adm-form-grid">
            <Field label="方向小标签">
              <TextInput value={ai.eyebrow} onChange={(event) => patchAi((d) => { d.eyebrow = event.target.value; })} />
            </Field>
            <Field label="方向简历">
              <Select value={ai.resumeId} onChange={(event) => patchAi((d) => { d.resumeId = event.target.value; })}>
                {store.resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.title}</option>)}
              </Select>
            </Field>
            <Field label="方向 H1" full>
              <TextArea rows={2} value={ai.heroTitle} onChange={(event) => patchAi((d) => { d.heroTitle = event.target.value; })} />
            </Field>
            <Field label="方向短介绍" full>
              <TextArea rows={3} value={ai.heroIntro} onChange={(event) => patchAi((d) => { d.heroIntro = event.target.value; })} />
            </Field>
            {[0, 1, 2].map((slot) => (
              <Field key={slot} label={`首屏证据 ${slot + 1}`}>
                <Select
                  value={ai.heroMetricIds[slot] || ''}
                  onChange={(event) => patchAi((d) => {
                    if (event.target.value) d.heroMetricIds[slot] = event.target.value;
                    else d.heroMetricIds.splice(slot, 1);
                  })}
                >
                  <option value="">空</option>
                  {store.metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.value} · {metric.label}</option>)}
                </Select>
              </Field>
            ))}
            <div className="adm-field-full">
              <span className="adm-field-label">关联经历（用于 AI 方向页底部）</span>
              <div className="adm-check-grid">
                {store.experiences.map((exp) => (
                  <label className="adm-checkbox-line" key={exp.id}>
                    <input
                      type="checkbox"
                      checked={ai.relatedExperienceIds.includes(exp.id)}
                      onChange={(event) => patchAi((d) => {
                        if (event.target.checked) d.relatedExperienceIds = [...new Set([...d.relatedExperienceIds, exp.id])];
                        else d.relatedExperienceIds = d.relatedExperienceIds.filter((id) => id !== exp.id);
                      })}
                    />
                    <span>{exp.org}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="adm-field-full">
              <span className="adm-field-label">方向页显示的能力分组</span>
              <div className="adm-check-grid">
                {store.profile.skillsGroups.map((group) => (
                  <label className="adm-checkbox-line" key={group.id}>
                    <input
                      type="checkbox"
                      checked={ai.skillGroupIds.includes(group.id)}
                      onChange={(event) => patchAi((d) => {
                        if (event.target.checked) d.skillGroupIds = [...new Set([...d.skillGroupIds, group.id])];
                        else d.skillGroupIds = d.skillGroupIds.filter((id) => id !== group.id);
                      })}
                    />
                    <span>{group.title}</span>
                  </label>
                ))}
              </div>
            </div>
            <Field label="AI 方向 SEO 标题" full>
              <TextInput value={ai.seoTitle} onChange={(event) => patchAi((d) => { d.seoTitle = event.target.value; })} />
            </Field>
            <Field label="AI 方向 SEO 描述" full>
              <TextArea rows={2} value={ai.seoDescription} onChange={(event) => patchAi((d) => { d.seoDescription = event.target.value; })} />
            </Field>
          </div>
        </AdminSection>
      )}

      <AdminSection title="三个方向入口卡" eyebrow="03 · Entry Cards" defaultOpen={false}>
        <p className="adm-section-help">内容与教育方向首页模板尚未上线；这里仍可编辑它们在总览首页的入口文案与先导证据。它们分别指向简历与教学经历，不会产生死链。</p>
        {[ai, ...otherDirections].filter(Boolean).map((direction) => direction && (
          <details className="adm-metric-detail" key={direction.id}>
            <summary>{direction.cardTitle} {direction.available ? '（已上线）' : '（入口卡）'}</summary>
            <div className="adm-form-grid">
              <Field label="卡片标题" full>
                <TextInput value={direction.cardTitle} onChange={(event) => patchDirection(direction.id, (d) => { d.cardTitle = event.target.value; })} />
              </Field>
              <Field label="一句话定位" full>
                <TextArea rows={2} value={direction.cardLine} onChange={(event) => patchDirection(direction.id, (d) => { d.cardLine = event.target.value; })} />
              </Field>
              <Field label="补充小字" full>
                <TextInput value={direction.cardNote || ''} onChange={(event) => patchDirection(direction.id, (d) => { d.cardNote = event.target.value; })} />
              </Field>
              <Field label="入口卡先导指标">
                <Select value={direction.proofMetricId} onChange={(event) => patchDirection(direction.id, (d) => { d.proofMetricId = event.target.value; })}>
                  {store.metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.value} · {metric.label}</option>)}
                </Select>
              </Field>
              <Field label="CTA 文字">
                <TextInput value={direction.ctaLabel} onChange={(event) => patchDirection(direction.id, (d) => { d.ctaLabel = event.target.value; })} />
              </Field>
              <Field label="CTA 地址">
                <TextInput value={direction.ctaHref} onChange={(event) => patchDirection(direction.id, (d) => { d.ctaHref = event.target.value; })} />
              </Field>
            </div>
          </details>
        ))}
      </AdminSection>

      <AdminSection title="首页精选作品" eyebrow="04 · Featured" defaultOpen={false}>
        <p className="adm-section-help">首页最多取排序最靠前的 4 个；取消勾选即从首页移除，但不会删除项目。</p>
        {featured.length === 0 && <EmptyNote>还没有项目。</EmptyNote>}
        <div className="adm-choice-list">
          {featured.map((project) => {
            const featuredOnHome = project.featuredOnHome;
            return (
              <div className="adm-choice-row" key={project.id}>
                {featuredOnHome ? <span className="adm-choice-star" aria-hidden="true">✦</span> : <span className="adm-choice-star is-empty" aria-hidden="true">·</span>}
                <label className="adm-checkbox-line">
                  <input
                    type="checkbox"
                    checked={Boolean(featuredOnHome)}
                    onChange={(event) => update((draft) => {
                      const target = draft.projects.find((p) => p.id === project.id);
                      if (target) target.featuredOnHome = event.target.checked ? { order: target.featuredOnHome?.order || maxHomeOrder + 10 } : null;
                    })}
                  />
                  <span>{project.title} {project.status === 'draft' && <small>（草稿，不会出现在公开首页）</small>}</span>
                </label>
                <span className="adm-item-spacer" />
                {featuredOnHome && (
                  <label className="adm-inline-order">
                    <span>顺序</span>
                    <TextInput
                      type="number"
                      value={featuredOnHome.order}
                      onChange={(event) => update((draft) => {
                        const target = draft.projects.find((p) => p.id === project.id);
                        if (target?.featuredOnHome) target.featuredOnHome.order = Number(event.target.value) || 0;
                      })}
                    />
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </AdminSection>
    </div>
  );
}
