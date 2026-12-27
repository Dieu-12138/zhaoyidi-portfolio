import { useState } from 'react';
import type { Experience, Store } from '../lib/types';
import { uid } from './client';
import ExperienceEditor from './ExperienceEditor';
import { Button, EmptyNote, Pill } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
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

export default function ExperiencesPanel({ store, update }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
