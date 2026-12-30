import type { MediaAsset, Project, Store } from '../lib/types';
import { moveBy, uid } from './client';
import ProjectEditor from './ProjectEditor';
import { Button, EmptyNote, MiniButton, Pill } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onPreview: (path: string) => void;
  onPublishProject: (id: string) => void;
  upload: (file: File, kind: 'image' | 'video' | 'pdf', replaceId?: string) => Promise<MediaAsset>;
  busy?: boolean;
}

function blankProject(order: number): Project {
  return {
    id: uid('proj'),
    slug: `new-project-${Date.now().toString(36)}`,
    title: '未命名项目',
    role: '',
    date: { start: '', end: '', display: '' },
    teamType: 'independent',
    teamLabel: '独立项目',
    status: 'draft',
    oneLiner: '',
    tags: [],
    categories: [],
    coverMediaId: undefined,
    metricIds: [],
    challenge: { problem: '', goal: '', responsibility: '' },
    actions: [],
    blocks: [],
    gallery: [],
    videos: [],
    resultsText: '',
    personalContribution: '',
    teamBoundary: '',
    limitations: '',
    nextSteps: '',
    links: [],
    placements: [],
    featuredOnHome: null,
    relatedProjectIds: [],
    workOrder: order,
  };
}

export default function ProjectsPanel({ store, update, selectedId, onSelect, onPreview, onPublishProject, upload, busy }: Props) {
  const sorted = [...store.projects].sort((a, b) => a.workOrder - b.workOrder);

  if (selectedId) {
    return (
      <ProjectEditor
        store={store}
        projectId={selectedId}
        update={update}
        onBack={() => onSelect(null)}
        onDuplicate={(id) => duplicateProject(id, update, onSelect)}
        onDelete={(id) => deleteProject(id, store.projects.find((p) => p.id === id)?.title || '这个项目', update, onSelect)}
        onPreview={onPreview}
        onPublishProject={onPublishProject}
        upload={upload}
        busy={busy}
      />
    );
  }

  const newProject = () => {
    const maxOrder = Math.max(0, ...store.projects.map((p) => p.workOrder));
    const item = blankProject(maxOrder + 10);
    update((draft) => { draft.projects.push(item); });
    onSelect(item.id);
  };

  const moveProject = (index: number, delta: -1 | 1) => {
    const next = moveBy(sorted, index, delta);
    update((draft) => {
      next.forEach((project, i) => {
        const target = draft.projects.find((p) => p.id === project.id);
        if (target) target.workOrder = (i + 1) * 10;
      });
    });
  };

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Content · Projects</p>
          <h2>项目</h2>
          <p className="adm-editor-meta">共 {store.projects.length} 个项目；只有状态为“已发布”且在站点发布后才会出现在公开站点。</p>
        </div>
        <div className="adm-editor-actions">
          <Button variant="primary" onClick={newProject}>＋ 新建项目</Button>
        </div>
      </div>
      {sorted.length === 0 ? (
        <EmptyNote>还没有项目。点击“新建项目”开始，或运行 seed 导入初始内容。</EmptyNote>
      ) : (
        <div className="adm-project-list">
          {sorted.map((project, index) => (
            <div className="adm-project-row" key={project.id}>
              <div className="adm-project-order">
                <MiniButton onClick={() => moveProject(index, -1)} disabled={index === 0} aria-label="上移项目">↑</MiniButton>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <MiniButton onClick={() => moveProject(index, 1)} disabled={index === sorted.length - 1} aria-label="下移项目">↓</MiniButton>
              </div>
              <button type="button" className="adm-project-title" onClick={() => onSelect(project.id)}>
                <strong>{project.title}</strong>
                <code>{project.slug}</code>
              </button>
              <div className="adm-project-tags">
                <Pill tone={project.status === 'published' ? 'green' : 'rose'}>{project.status === 'published' ? '已发布' : '草稿'}</Pill>
                {project.featuredOnHome && <Pill tone="rose">首页精选</Pill>}
                {project.placements.some((p) => p.direction === 'ai' && p.tier === 'flagship') && <Pill tone="rose">AI 旗舰</Pill>}
                <span className="adm-project-meta">{project.role || '未填角色'} · {project.date.display || '未填时间'} · {project.metricIds.length} 个指标</span>
              </div>
              <div className="adm-project-actions">
                <Button variant="primary" className="adm-button-small" onClick={() => onSelect(project.id)}>编辑</Button>
                <Button variant="ghost" className="adm-button-small" onClick={() => onPreview(`/work/${project.slug}/?preview=1`)}>预览</Button>
                <Button variant="ghost" className="adm-button-small" onClick={() => duplicateProject(project.id, update, onSelect)}>复制</Button>
              <Button variant="danger" className="adm-button-small" onClick={() => deleteProject(project.id, project.title, update, onSelect)}>删除</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {store.trash.projects.length > 0 && (
        <div className="adm-trash">
          <h3>回收站 <span>{store.trash.projects.length}</span></h3>
          <p>删除项目先进入这里；保存草稿并发布站点后，该项目才会从公开页面移除。</p>
          {store.trash.projects.map((project) => (
            <div className="adm-trash-row" key={project.id}>
              <span>{project.title}</span>
              <code>{project.slug}</code>
              <Button
                variant="soft"
                className="adm-button-small"
                onClick={() => update((draft) => {
                  const restored = draft.trash.projects.find((p) => p.id === project.id);
                  if (!restored) return;
                  draft.trash.projects = draft.trash.projects.filter((p) => p.id !== project.id);
                  draft.projects.push(restored);
                })}
              >
                恢复
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function duplicateProject(id: string, update: (mutator: (draft: Store) => void) => void, onSelect: (id: string | null) => void) {
  let newId = '';
  update((draft) => {
    const original = draft.projects.find((p) => p.id === id);
    if (!original) return;
    const copy = structuredClone(original);
    copy.id = uid('proj');
    newId = copy.id;
    const usedSlugs = new Set(draft.projects.map((p) => p.slug));
    let base = `${original.slug}-copy`;
    while (usedSlugs.has(base)) base = `${original.slug}-copy-${Math.random().toString(36).slice(2, 5)}`;
    copy.slug = base;
    copy.title = `${original.title}（副本）`;
    copy.status = 'draft';
    copy.featuredOnHome = null;
    copy.workOrder = Math.max(0, ...draft.projects.map((p) => p.workOrder)) + 10;
    copy.placements = copy.placements.map((p) => ({ ...p, tier: p.direction === 'ai' ? 'supporting' : p.tier, order: (p.direction === 'ai' ? 999 : p.order) }));
    draft.projects.push(copy);
  });
  if (newId) onSelect(newId);
}

function deleteProject(id: string, title: string, update: (mutator: (draft: Store) => void) => void, onSelect: (id: string | null) => void) {
  if (!window.confirm(`把「${title}」移到回收站？保存草稿并发布后，公开页面才会移除它。`)) return;
  update((draft) => {
    const index = draft.projects.findIndex((p) => p.id === id);
    if (index < 0) return;
    const [removed] = draft.projects.splice(index, 1);
    draft.trash.projects.push(removed);
  });
  onSelect(null);
}
