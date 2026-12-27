import { useState } from 'react';
import type { Metric, Store } from '../lib/types';
import { uid } from './client';
import { Button, EmptyNote, Field, MiniButton, Pill, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
}

export function metricUsage(store: Store, metricId: string): string[] {
  const usages: string[] = [];
  for (const direction of store.directions) {
    if (direction.heroMetricIds.includes(metricId)) usages.push(`方向首屏 · ${direction.shortLabel}`);
    if (direction.proofMetricId === metricId) usages.push(`首页入口卡 · ${direction.shortLabel}`);
  }
  for (const project of store.projects) {
    if (project.metricIds.includes(metricId)) usages.push(`项目指标 · ${project.title}`);
    for (const block of project.blocks) if (block.type === 'stat' && block.metricId === metricId) usages.push(`正文数据卡 · ${project.title}`);
  }
  for (const exp of store.experiences) {
    if (exp.metricIds.includes(metricId)) usages.push(`经历指标 · ${exp.org}`);
    for (const item of exp.cases) if (item.metricId === metricId) usages.push(`教学案例 · ${item.title || exp.org}`);
  }
  return usages;
}

export default function MetricsPanel({ store, update }: Props) {
  const [query, setQuery] = useState('');
  const [showUnusedOnly, setShowUnusedOnly] = useState(false);
  const metrics = store.metrics.filter((metric) => {
    const usage = metricUsage(store, metric.id);
    if (showUnusedOnly && usage.length) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return `${metric.value} ${metric.label} ${metric.note} ${metric.sourceRef} ${metric.id}`.toLowerCase().includes(q);
  });

  const patchMetric = (id: string, changes: Partial<Metric>) => update((draft) => {
    const target = draft.metrics.find((m) => m.id === id);
    if (target) Object.assign(target, changes);
  });

  const createMetric = () => {
    const id = uid('metric');
    update((draft) => {
      draft.metrics.push({
        id,
        value: '待补充',
        label: '新指标',
        summary: '待补充短口径',
        note: '请写清样本、范围、归属和限制。',
        attribution: '待确认归属',
        sourceRef: '待补充来源',
      });
    });
    setQuery('');
    setShowUnusedOnly(false);
  };

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Data · Metrics</p>
          <h2>数据口径登记表</h2>
          <p className="adm-editor-meta">所有公开结果数字的唯一来源。共 {store.metrics.length} 项；首页、方向页、卡片、项目详情与经历页都只引用这里。</p>
        </div>
        <div className="adm-editor-actions"><Button variant="primary" onClick={createMetric}>＋ 新建指标</Button></div>
      </div>
      <div className="adm-info-box">
        修改某一项的 <code>value</code> 或口径后，所有引用它的页面会同步使用新值；如果它被某个方向首屏、项目或教学案例引用，不能直接删除。不要把四项教学结果合成均值：当前口径口径本身就是按原始结果分别保存。
      </div>
      <div className="adm-toolbar-line">
        <TextInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索指标值、含义、口径或来源…" />
        <label className="adm-checkbox-line"><input type="checkbox" checked={showUnusedOnly} onChange={(event) => setShowUnusedOnly(event.target.checked)} /><span>只看未被引用的指标</span></label>
        <span className="adm-project-meta">显示 {metrics.length} / {store.metrics.length}</span>
      </div>
      {metrics.length === 0 && <EmptyNote>没有符合搜索条件的指标。</EmptyNote>}
      <div className="adm-metric-registry">
        {metrics.map((metric) => {
          const usage = metricUsage(store, metric.id);
          return (
            <details className="adm-metric-registry-item" key={metric.id}>
              <summary>
                <span className="adm-metric-registry-value">{metric.value}</span>
                <span className="adm-metric-registry-main">
                  <strong>{metric.label}</strong>
                  <small>{metric.summary}</small>
                </span>
                <span className="adm-metric-registry-usage">
                  {usage.length ? <Pill tone="rose">{usage.length} 处引用</Pill> : <Pill>未引用</Pill>}
                </span>
                <span className="adm-section-chevron" aria-hidden="true">⌄</span>
              </summary>
              <div className="adm-metric-registry-body">
                <div className="adm-form-grid">
                  <Field label="指标 ID（只读，用于引用）">
                    <TextInput value={metric.id} readOnly className="is-readonly" />
                  </Field>
                  <Field label="显示值">
                    <TextInput value={metric.value} onChange={(event) => patchMetric(metric.id, { value: event.target.value })} />
                  </Field>
                  <Field label="含义 / 指标名">
                    <TextInput value={metric.label} onChange={(event) => patchMetric(metric.id, { label: event.target.value })} />
                  </Field>
                  <Field label="归属" hint="个人交付 / 项目团队 / 公开样本 / 本人自述等">
                    <TextInput value={metric.attribution} onChange={(event) => patchMetric(metric.id, { attribution: event.target.value })} />
                  </Field>
                  <Field label="短口径（卡片显示）" full>
                    <TextInput value={metric.summary} onChange={(event) => patchMetric(metric.id, { summary: event.target.value })} />
                  </Field>
                  <Field label="完整口径（详情与数据口径说明显示，必填）" full>
                    <TextArea rows={4} value={metric.note} onChange={(event) => patchMetric(metric.id, { note: event.target.value })} />
                  </Field>
                  <Field label="来源定位">
                    <TextInput value={metric.sourceRef} onChange={(event) => patchMetric(metric.id, { sourceRef: event.target.value })} />
                  </Field>
                  <Field label="来源原文 / 复核摘录（可选）">
                    <TextInput value={metric.sourceQuote || ''} onChange={(event) => patchMetric(metric.id, { sourceQuote: event.target.value })} />
                  </Field>
                  <Field label="记录日期（可选）">
                    <TextInput value={metric.snapshotDate || ''} placeholder="2026-12-27" onChange={(event) => patchMetric(metric.id, { snapshotDate: event.target.value })} />
                  </Field>
                </div>
                <div className="adm-metric-usage-line">
                  <strong>引用位置：</strong>
                  {usage.length ? usage.map((u) => <span key={u}>{u}</span>) : <span>目前没有页面引用这个指标。</span>}
                </div>
                <div className="adm-inline-actions">
                  <MiniButton
                    className="is-danger"
                    disabled={usage.length > 0 || Boolean(metric.derived)}
                    title={usage.length ? '仍被页面引用，不能删除' : metric.derived ? '派生汇总项不可删除' : ''}
                    onClick={() => {
                      if (usage.length) return;
                      if (!window.confirm(`删除指标「${metric.label}」？`)) return;
                      update((draft) => { draft.metrics = draft.metrics.filter((m) => m.id !== metric.id); });
                    }}
                  >删除此指标</MiniButton>
                  {metric.derived && <Pill tone="rose">派生项</Pill>}
                </div>
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
