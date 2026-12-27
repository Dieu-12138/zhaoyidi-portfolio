import type { ActionItem, Experience, GalleryItem, Store, TeachingCase } from '../lib/types';
import { DIRECTION_LABELS } from '../lib/types';
import { moveBy, uid } from './client';
import GalleryItemsEditor from './GalleryItemsEditor';
import MediaSelect from './MediaSelect';
import RichTextEditor from './RichTextEditor';
import { AdminSection, Button, EmptyNote, Field, ListTextInput, MiniButton, Select, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  experienceId: string;
  update: (mutator: (draft: Store) => void) => void;
  onBack: () => void;
}

export default function ExperienceEditor({ store, experienceId, update, onBack }: Props) {
  const exp = store.experiences.find((item) => item.id === experienceId);
  if (!exp) {
    return (
      <div className="adm-editor">
        <EmptyNote>经历不存在。</EmptyNote>
        <Button onClick={onBack}>返回</Button>
      </div>
    );
  }

  const patch = (fn: (target: Experience) => void) => update((draft) => {
    const target = draft.experiences.find((item) => item.id === experienceId);
    if (target) fn(target);
  });

  const addAction = () => patch((e) => { e.actions.push({ id: uid('act'), title: '', text: '' }); });
  const addCase = () => patch((e) => {
    const firstMetric = store.metrics[0]?.id || '';
    e.cases.push({ id: uid('case'), title: '', setting: '', subject: '', metricId: firstMetric, context: '', process: '', sourceNote: '' });
  });
  const addMetricSlot = () => {
    const firstUnused = store.metrics.find((m) => !exp.metricIds.includes(m.id))?.id || '';
    patch((e) => { e.metricIds.push(firstUnused); });
  };

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <button type="button" className="adm-back-link" onClick={onBack}>← 返回经历列表</button>
          <h2>{exp.org || '未命名经历'}</h2>
          <p className="adm-editor-meta"><code>{exp.slug}</code><span>·</span><span>{exp.role || '未填角色'} · {exp.date.display || '未填时间'}</span></p>
        </div>
        <div className="adm-editor-actions">
          <Button variant="ghost" onClick={() => window.open('/experience/?preview=1', '_blank', 'noopener')}>新窗口预览</Button>
        </div>
      </div>

      <AdminSection title="基本信息" eyebrow="01 · Basic">
        <div className="adm-form-grid">
          <Field label="机构 / 经历名称" full>
            <TextInput value={exp.org} onChange={(event) => patch((e) => { e.org = event.target.value; })} />
          </Field>
          <Field label="角色">
            <TextInput value={exp.role} onChange={(event) => patch((e) => { e.role = event.target.value; })} />
          </Field>
          <Field label="slug（锚点，小写字母/数字/连字符）">
            <TextInput value={exp.slug} onChange={(event) => patch((e) => { e.slug = event.target.value; })} />
          </Field>
          <Field label="时间显示">
            <TextInput value={exp.date.display} onChange={(event) => patch((e) => { e.date.display = event.target.value; })} />
          </Field>
          <Field label="开始时间（内部）">
            <TextInput value={exp.date.start} onChange={(event) => patch((e) => { e.date.start = event.target.value; })} />
          </Field>
          <Field label="结束时间（内部）">
            <TextInput value={exp.date.end} onChange={(event) => patch((e) => { e.date.end = event.target.value; })} />
          </Field>
          <Field label="工具 / 关键词（逗号分隔）" full>
            <ListTextInput value={exp.tools} onChange={(next) => patch((e) => { e.tools = next; })} />
          </Field>
          <div className="adm-field-full">
            <span className="adm-field-label">关联方向</span>
            <div className="adm-check-grid">
              {(Object.keys(DIRECTION_LABELS) as (keyof typeof DIRECTION_LABELS)[]).map((key) => (
                <label className="adm-checkbox-line" key={key}>
                  <input
                    type="checkbox"
                    checked={exp.directions.includes(key)}
                    onChange={(event) => patch((e) => {
                      if (event.target.checked) e.directions = [...new Set([...e.directions, key])];
                      else e.directions = e.directions.filter((item) => item !== key);
                    })}
                  />
                  <span>{DIRECTION_LABELS[key]}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </AdminSection>

      <AdminSection title="背景、任务与具体动作" eyebrow="02 · Story">
        <div className="adm-form-grid">
          <Field label="背景" full>
            <TextArea rows={3} value={exp.background} onChange={(event) => patch((e) => { e.background = event.target.value; })} />
          </Field>
          <Field label="我的任务" full>
            <TextArea rows={3} value={exp.tasks} onChange={(event) => patch((e) => { e.tasks = event.target.value; })} />
          </Field>
        </div>
        <h3 className="adm-subheading">具体动作</h3>
        <div className="adm-list-stack">
          {exp.actions.map((action, index) => (
            <div className="adm-subcard" key={action.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">动作 {String(index + 1).padStart(2, '0')}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => patch((e) => { e.actions = moveBy(e.actions, index, -1); })} disabled={index === 0}>↑</MiniButton>
                <MiniButton onClick={() => patch((e) => { e.actions = moveBy(e.actions, index, 1); })} disabled={index === exp.actions.length - 1}>↓</MiniButton>
                <MiniButton className="is-danger" onClick={() => patch((e) => { e.actions = e.actions.filter((item) => item.id !== action.id); })}>删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <Field label="动作标题" full>
                  <TextInput value={action.title} onChange={(event) => patch((e) => { const a = e.actions.find((item) => item.id === action.id); if (a) a.title = event.target.value; })} />
                </Field>
                <Field label="做法 / 说明" full>
                  <TextArea rows={3} value={action.text} onChange={(event) => patch((e) => { const a = e.actions.find((item) => item.id === action.id); if (a) a.text = event.target.value; })} />
                </Field>
                <div className="adm-field-full">
                  <Field label="关联图片或视频（可选）">
                    <MediaSelect store={store} value={action.mediaId} kinds={['image', 'video']} onChange={(id) => patch((e) => { const a = e.actions.find((item) => item.id === action.id); if (a) a.mediaId = id; })} />
                  </Field>
                </div>
              </div>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={addAction}>＋ 添加动作</Button>
      </AdminSection>

      <AdminSection title="结果指标与个人边界" eyebrow="03 · Results">
        <p className="adm-section-help">实习与教学经历同样只引用指标登记表，不在这里另写一套数字。</p>
        <div className="adm-metric-slots">
          {exp.metricIds.map((metricId, index) => (
            <div className="adm-inline-row" key={`${metricId}-${index}`}>
              <span className="adm-inline-index">指标 {index + 1}</span>
              <Select value={metricId} onChange={(event) => patch((e) => { e.metricIds[index] = event.target.value; })}>
                <option value="">请选择指标</option>
                {store.metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.value} · {metric.label}</option>)}
              </Select>
              <Button variant="soft" className="adm-button-small" onClick={() => patch((e) => { e.metricIds.splice(index, 1); })}>移除</Button>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={addMetricSlot}>＋ 添加指标位</Button>
        <div className="adm-form-grid" style={{ marginTop: 18 }}>
          <Field label="代表产出说明" full>
            <TextArea rows={3} value={exp.outputs} onChange={(event) => patch((e) => { e.outputs = event.target.value; })} />
          </Field>
          <Field label="个人贡献" full>
            <TextArea rows={3} value={exp.personalContribution} onChange={(event) => patch((e) => { e.personalContribution = event.target.value; })} />
          </Field>
          <Field label="边界与口径" full>
            <TextArea rows={3} value={exp.teamBoundary} onChange={(event) => patch((e) => { e.teamBoundary = event.target.value; })} />
          </Field>
          <Field label="限制与说明" full>
            <TextArea rows={3} value={exp.limitations} onChange={(event) => patch((e) => { e.limitations = event.target.value; })} />
          </Field>
          <Field label="下一步（可选）" full>
            <TextArea rows={2} value={exp.nextSteps || ''} onChange={(event) => patch((e) => { e.nextSteps = event.target.value; })} />
          </Field>
        </div>
      </AdminSection>

      <AdminSection title="图组与教学案例" eyebrow="04 · Evidence" defaultOpen={false}>
        <h3 className="adm-subheading">经历图组</h3>
        <GalleryItemsEditor store={store} items={exp.gallery} onChange={(items: GalleryItem[]) => patch((e) => { e.gallery = items; })} />
        <h3 className="adm-subheading" style={{ marginTop: 24 }}>教学案例（仅教学经历需要）</h3>
        <div className="adm-list-stack">
          {exp.cases.map((item, index) => (
            <div className="adm-subcard" key={item.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">案例 {String(index + 1).padStart(2, '0')}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => patch((e) => { e.cases = moveBy(e.cases, index, -1); })} disabled={index === 0}>↑</MiniButton>
                <MiniButton onClick={() => patch((e) => { e.cases = moveBy(e.cases, index, 1); })} disabled={index === exp.cases.length - 1}>↓</MiniButton>
                <MiniButton className="is-danger" onClick={() => patch((e) => { e.cases = e.cases.filter((c) => c.id !== item.id); })}>删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <Field label="案例标题">
                  <TextInput value={item.title} onChange={(event) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.title = event.target.value; })} />
                </Field>
                <Field label="场景 / 班型">
                  <TextInput value={item.setting} onChange={(event) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.setting = event.target.value; })} />
                </Field>
                <Field label="学科">
                  <TextInput value={item.subject} onChange={(event) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.subject = event.target.value; })} />
                </Field>
                <Field label="关联指标（原始前后分与满分制放在指标口径里）">
                  <Select value={item.metricId} onChange={(event) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.metricId = event.target.value; })}>
                    <option value="">请选择指标</option>
                    {store.metrics.map((metric) => <option key={metric.id} value={metric.id}>{metric.value} · {metric.label}</option>)}
                  </Select>
                </Field>
                <Field label="案例背景（可选）" full>
                  <TextArea rows={2} value={item.context || ''} onChange={(event) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.context = event.target.value; })} />
                </Field>
                <Field label="来源说明（必填）" full>
                  <TextArea rows={2} value={item.sourceNote} onChange={(event) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.sourceNote = event.target.value; })} />
                </Field>
                <div className="adm-field-full">
                  <span className="adm-field-label">已提供的具体教学过程（没有资料就留空，不补写方法）</span>
                  <RichTextEditor
                    value={item.process || ''}
                    onChange={(html) => patch((e) => { const c = e.cases.find((x) => x.id === item.id); if (c) c.process = html; })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={addCase}>＋ 添加教学案例</Button>
      </AdminSection>

      <AdminSection title="相关项目与 SEO" eyebrow="05 · Links" defaultOpen={false}>
        <div className="adm-form-grid">
          <div className="adm-field-full">
            <span className="adm-field-label">相关项目</span>
            <div className="adm-check-grid">
              {store.projects.map((project) => (
                <label className="adm-checkbox-line" key={project.id}>
                  <input
                    type="checkbox"
                    checked={exp.relatedProjectIds.includes(project.id)}
                    onChange={(event) => patch((e) => {
                      if (event.target.checked) e.relatedProjectIds = [...new Set([...e.relatedProjectIds, project.id])];
                      else e.relatedProjectIds = e.relatedProjectIds.filter((id) => id !== project.id);
                    })}
                  />
                  <span>{project.title}</span>
                </label>
              ))}
            </div>
          </div>
          <Field label="SEO 标题（可选，留空使用默认）" full>
            <TextInput value={exp.seo?.title || ''} onChange={(event) => patch((e) => { e.seo = { ...(e.seo || {}), title: event.target.value }; })} />
          </Field>
          <Field label="SEO 描述（可选）" full>
            <TextArea rows={2} value={exp.seo?.description || ''} onChange={(event) => patch((e) => { e.seo = { ...(e.seo || {}), description: event.target.value }; })} />
          </Field>
        </div>
      </AdminSection>
    </div>
  );
}
