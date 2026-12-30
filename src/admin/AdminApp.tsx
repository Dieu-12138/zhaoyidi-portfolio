import { useEffect, useState } from 'react';
import type { MediaAsset, Store, UploadJob } from '../lib/types';
import type { ValidationError } from '../lib/validate';
import { ApiError, api, formatBytes, formatLocal, uid, uploadFile } from './client';
import AboutEditor from './AboutEditor';
import BasicEditor from './BasicEditor';
import ExperiencesPanel from './ExperiencesPanel';
import HomeEditor from './HomeEditor';
import MediaLibrary from './MediaLibrary';
import MetricsPanel from './MetricsPanel';
import ProjectsPanel from './ProjectsPanel';
import ResumePanel from './ResumePanel';
import SettingsPanel from './SettingsPanel';

type Tab = 'basic' | 'home' | 'projects' | 'experiences' | 'about' | 'resume' | 'media' | 'metrics' | 'settings';
type Banner = { kind: 'success' | 'error' | 'info'; text: string; details?: ValidationError[] };
interface UploadTask {
  id: string;
  filename: string;
  kind: string;
  progress: number;
  status: 'uploading' | 'processing' | 'success' | 'failed';
  message?: string;
  bytes: number;
}

const NAV: { group: string; items: { id: Tab; icon: string; label: string }[] }[] = [
  {
    group: '内容',
    items: [
      { id: 'basic', icon: '♧', label: '基本信息' },
      { id: 'home', icon: '✦', label: '首页与方向' },
      { id: 'projects', icon: '◈', label: '项目' },
      { id: 'experiences', icon: '❖', label: '实习与教学' },
      { id: 'about', icon: '◎', label: '关于我' },
      { id: 'resume', icon: '▤', label: '简历' },
      { id: 'media', icon: '▧', label: '媒体库' },
    ],
  },
  {
    group: '数据与系统',
    items: [
      { id: 'metrics', icon: '∑', label: '数据口径' },
      { id: 'settings', icon: '⚙', label: '设置与说明' },
    ],
  },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败';
}

export default function AdminApp() {
  const [store, setStore] = useState<Store | null>(null);
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [tab, setTab] = useState<Tab>('projects');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewPath, setPreviewPath] = useState('/');
  const [previewKey, setPreviewKey] = useState(0);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await api<{ store: Store; jobs: UploadJob[] }>('/api/admin/draft');
        if (!alive) return;
        setStore(data.store);
        setJobs(data.jobs || []);
      } catch (error) {
        if (alive) setLoadError(errorMessage(error));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const update = (mutator: (draft: Store) => void) => {
    setStore((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      mutator(next);
      return next;
    });
    setDirty(true);
  };

  const showError = (error: unknown, prefix = '') => {
    const apiError = error as ApiError;
    setBanner({
      kind: 'error',
      text: `${prefix}${apiError.message || errorMessage(error)}`,
      details: apiError.details,
    });
  };

  const saveDraft = async (options: { silent?: boolean; candidate?: Store; noBusy?: boolean } = {}): Promise<Store | null> => {
    const source = options.candidate || store;
    if (!source) return null;
    if (!options.noBusy) setBusy('save');
    try {
      const data = await api<{ store: Store; jobs: UploadJob[] }>('/api/admin/draft', {
        method: 'PUT',
        body: JSON.stringify({ store: source, baseRevision: source.revision }),
      });
      setStore(data.store);
      setJobs(data.jobs || []);
      setDirty(false);
      if (!options.silent) setBanner({ kind: 'success', text: `草稿已保存 · ${formatLocal(data.store.updatedAt)}（公开页面尚未改变）` });
      return data.store;
    } catch (error) {
      showError(error, '保存失败：');
      if ((error as ApiError).status === 409) setDirty(true);
      return null;
    } finally {
      if (!options.noBusy) setBusy(null);
    }
  };

  const publishWithRevision = async (revision: number) => {
    setBusy('publish');
    try {
      const data = await api<{ ok: true; store: Store; publishedAt: string }>('/api/admin/publish', {
        method: 'POST',
        body: JSON.stringify({ baseRevision: revision }),
      });
      setStore(data.store);
      setDirty(false);
      setBanner({ kind: 'success', text: `发布成功 · ${formatLocal(data.publishedAt)}。公开页面现在使用新的发布快照。` });
    } catch (error) {
      showError(error, '发布失败：');
    } finally {
      setBusy(null);
    }
  };

  const handleSave = async () => {
    if (busy) return;
    await saveDraft();
  };

  const handlePublish = async () => {
    if (busy || !store) return;
    if (!dirty) {
      await publishWithRevision(store.revision);
      return;
    }
    const saved = await saveDraft({ silent: true });
    if (!saved) return;
    await publishWithRevision(saved.revision);
  };

  const handlePublishProject = async (projectId: string) => {
    if (busy || !store) return;
    const draft = structuredClone(store);
    const target = draft.projects.find((p) => p.id === projectId);
    if (!target) return;
    target.status = 'published';
    const saved = await saveDraft({ silent: true, candidate: draft });
    if (!saved) return;
    await publishWithRevision(saved.revision);
  };

  const openPreview = async (rawPath: string) => {
    if (busy) return;
    if (dirty) {
      const saved = await saveDraft({ silent: true });
      if (!saved) return;
    }
    try {
      const url = new URL(rawPath, window.location.origin);
      url.searchParams.delete('preview');
      url.searchParams.delete('_');
      setPreviewPath(`${url.pathname}${url.search}`);
      setPreviewKey(Date.now());
      setPreviewOpen(true);
    } catch {
      setBanner({ kind: 'error', text: '预览地址无效。' });
    }
  };

  const previewCurrent = async () => {
    if (!store) return;
    if (tab === 'projects' && activeProjectId) {
      const project = store.projects.find((p) => p.id === activeProjectId);
      if (project) return openPreview(`/work/${project.slug}/`);
    }
    if (tab === 'experiences') return openPreview('/experience/');
    if (tab === 'about') return openPreview('/about/');
    if (tab === 'resume') return openPreview('/resume/');
    if (tab === 'home') return openPreview('/ai/');
    if (tab === 'media') return openPreview('/');
    if (tab === 'metrics') return openPreview('/about/');
    return openPreview('/');
  };

  const upload = async (file: File, kind: 'image' | 'video' | 'pdf', replaceId?: string): Promise<MediaAsset> => {
    const taskId = uid('upload');
    setTasks((prev) => [{ id: taskId, filename: file.name, kind, progress: 0, status: 'uploading' as const, bytes: file.size }, ...prev].slice(0, 8));
    try {
      const data = await uploadFile(file, kind, replaceId, (progress) => {
        setTasks((prev) => prev.map((task) => task.id === taskId ? { ...task, progress, status: progress >= 100 ? 'processing' : 'uploading' } : task));
      });
      setJobs(data.jobs || []);
      setTasks((prev) => prev.map((task) => task.id === taskId ? { ...task, progress: 100, status: 'success' } : task));
      setStore((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        next.revision = data.revision;
        next.updatedAt = data.updatedAt;
        const index = next.media.findIndex((item) => item.id === data.media.id);
        if (index >= 0) next.media[index] = data.media;
        else next.media.push(data.media);
        return next;
      });
      return data.media;
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.jobs) setJobs(apiError.jobs);
      setTasks((prev) => prev.map((task) => task.id === taskId ? { ...task, status: 'failed', message: apiError.message } : task));
      setBanner({ kind: 'error', text: `上传失败：${file.name} · ${apiError.message}` });
      throw apiError;
    }
  };

  const deleteMedia = async (id: string): Promise<void> => {
    if (!store) return;
    if (dirty) {
      const saved = await saveDraft({ silent: true });
      if (!saved) throw new ApiError('删除前保存草稿失败，请先处理保存错误。');
    }
    try {
      const data = await api<{ ok: true; revision: number; updatedAt: string }>(`/api/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setStore((prev) => {
        if (!prev) return prev;
        const next = structuredClone(prev);
        next.media = next.media.filter((m) => m.id !== id);
        next.revision = data.revision;
        next.updatedAt = data.updatedAt;
        return next;
      });
      setBanner({ kind: 'success', text: '素材已删除（原文件、衍生版本与媒体库记录已清理）。' });
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try { await api('/api/admin/logout', { method: 'POST', body: '{}' }); } catch { /* ignore */ }
    window.location.href = '/admin/login';
  };

  const go = (nextTab: Tab) => {
    setTab(nextTab);
    setBanner(null);
    if (nextTab === 'projects') setActiveProjectId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (loading) {
    return (
      <div className="adm-boot">
        <div className="adm-boot-star">✦</div>
        <p>正在打开内容工作区…</p>
      </div>
    );
  }
  if (loadError || !store) {
    return (
      <div className="adm-boot">
        <div className="adm-boot-star">✦</div>
        <h1>内容后台暂时打不开</h1>
        <p>{loadError || '没有读取到内容数据。'}</p>
        <a className="adm-button adm-button-primary" href="/admin/login">重新登录</a>
      </div>
    );
  }

  const previewSrc = `${previewPath}${previewPath.includes('?') ? '&' : '?'}preview=1&_=${previewKey}`;
  const activeProject = activeProjectId ? store.projects.find((p) => p.id === activeProjectId) : null;

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <a className="adm-brand" href="/" target="_blank" rel="noopener noreferrer">
          <span className="adm-brand-name">{store.site.name} <i>✦</i></span>
          <span className="adm-brand-sub">CONTENT STUDIO</span>
        </a>
        <nav className="adm-nav" aria-label="后台导航">
          {NAV.map((group) => (
            <div className="adm-nav-group" key={group.group}>
              <span className="adm-nav-group-label">{group.group}</span>
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`adm-nav-item${tab === item.id ? ' is-active' : ''}`}
                  aria-current={tab === item.id ? 'page' : undefined}
                  onClick={() => go(item.id)}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                  {item.id === 'projects' && <em>{store.projects.length}</em>}
                  {item.id === 'media' && <em>{store.media.length}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="adm-sidebar-foot">
          <a href="/" target="_blank" rel="noopener noreferrer">打开公开站点 ↗</a>
          <span>AI 方向 · 第一阶段</span>
        </div>
      </aside>

      <div className="adm-workspace">
        <header className="adm-topbar">
          <div className="adm-topbar-title">
            <span className="adm-topbar-kicker">赵一迪 / 内容后台</span>
            <span className="adm-topbar-state">
              {busy === 'save' ? '保存中…' : busy === 'publish' ? '发布中…' : dirty ? '● 有未保存修改' : '已保存'}
            </span>
          </div>
          <div className="adm-topbar-actions">
            <button type="button" className="adm-button adm-button-ghost adm-button-small" onClick={() => { void previewCurrent(); }} disabled={Boolean(busy)}>▢ 预览草稿</button>
            <button type="button" className="adm-button adm-button-soft adm-button-small" onClick={() => { void handleSave(); }} disabled={Boolean(busy)}>{busy === 'save' ? '保存中…' : '保存草稿'}</button>
            <button type="button" className="adm-button adm-button-primary adm-button-small" onClick={() => { void handlePublish(); }} disabled={Boolean(busy)}>{busy === 'publish' ? '发布中…' : '发布站点'}</button>
            <button type="button" className="adm-logout" onClick={() => { void logout(); }}>退出</button>
          </div>
        </header>

        {banner && (
          <div className={`adm-banner adm-banner-${banner.kind}`} role={banner.kind === 'error' ? 'alert' : 'status'}>
            <div className="adm-banner-main">
              <strong>{banner.text}</strong>
              {banner.details && banner.details.length > 0 && (
                <ul>
                  {banner.details.slice(0, 7).map((item) => <li key={`${item.path}-${item.message}`}><code>{item.path}</code> — {item.message}</li>)}
                  {banner.details.length > 7 && <li>还有 {banner.details.length - 7} 项，请先修正上面这些再重试。</li>}
                </ul>
              )}
            </div>
            <button type="button" className="adm-banner-close" aria-label="关闭提示" onClick={() => setBanner(null)}>×</button>
          </div>
        )}

        <div className="adm-content">
          {tab === 'basic' && <BasicEditor store={store} update={update} />}
          {tab === 'home' && <HomeEditor store={store} update={update} />}
          {tab === 'projects' && (
            <ProjectsPanel
              store={store}
              update={update}
              selectedId={activeProjectId}
              onSelect={setActiveProjectId}
              onPreview={(path) => { void openPreview(path); }}
              onPublishProject={(id) => { void handlePublishProject(id); }}
              upload={upload}
              busy={Boolean(busy)}
            />
          )}
          {tab === 'experiences' && <ExperiencesPanel store={store} update={update} upload={upload} />}
          {tab === 'about' && <AboutEditor store={store} update={update} />}
          {tab === 'resume' && <ResumePanel store={store} update={update} upload={upload} />}
          {tab === 'media' && <MediaLibrary store={store} update={update} upload={upload} onDeleteMedia={deleteMedia} jobs={jobs} />}
          {tab === 'metrics' && <MetricsPanel store={store} update={update} />}
          {tab === 'settings' && <SettingsPanel />}
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="adm-task-tray" aria-live="polite">
          <div className="adm-task-tray-head">
            <strong>上传任务</strong>
            <button type="button" onClick={() => setTasks((prev) => prev.filter((task) => task.status === 'uploading' || task.status === 'processing'))}>清除已完成</button>
          </div>
          {tasks.slice(0, 5).map((task) => (
            <div className="adm-task" key={task.id}>
              <div className="adm-task-top">
                <span className="adm-task-name">{task.filename}</span>
                <span className={`adm-task-status is-${task.status}`}>
                  {task.status === 'uploading' ? `${task.progress}%` : task.status === 'processing' ? '处理中…' : task.status === 'success' ? '成功' : '失败'}
                </span>
              </div>
              <div className="adm-task-bar"><span style={{ width: `${task.status === 'success' ? 100 : task.progress}%` }} /></div>
              <small>{formatBytes(task.bytes)} {task.message ? `· ${task.message}` : task.status === 'success' ? '· 已写入草稿媒体库' : ''}</small>
            </div>
          ))}
        </div>
      )}

      {previewOpen && (
        <div className="adm-preview-overlay" role="dialog" aria-modal="true" aria-label="草稿预览">
          <div className="adm-preview-head">
            <div>
              <strong>草稿预览</strong>
              <span>{previewPath}</span>
            </div>
            <div className="adm-preview-tools">
              <div className="adm-preview-toggle" role="group" aria-label="预览宽度">
                <button type="button" className={previewDevice === 'desktop' ? 'is-active' : ''} aria-pressed={previewDevice === 'desktop'} onClick={() => setPreviewDevice('desktop')}>桌面</button>
                <button type="button" className={previewDevice === 'mobile' ? 'is-active' : ''} aria-pressed={previewDevice === 'mobile'} onClick={() => setPreviewDevice('mobile')}>手机</button>
              </div>
              <button type="button" className="adm-button adm-button-ghost adm-button-small" onClick={() => window.open(previewSrc, '_blank', 'noopener')}>新窗口打开 ↗</button>
              <button type="button" className="adm-preview-close" aria-label="关闭预览" onClick={() => setPreviewOpen(false)}>×</button>
            </div>
          </div>
          <div className={`adm-preview-stage is-${previewDevice}`}>
            {previewDevice === 'mobile' ? (
              <div className="adm-phone-frame">
                <iframe src={previewSrc} title="手机草稿预览" />
              </div>
            ) : (
              <iframe src={previewSrc} title="桌面草稿预览" />
            )}
          </div>
        </div>
      )}
      <span className="adm-sr-only" aria-live="polite">{activeProject ? `正在编辑 ${activeProject.title}` : ''}</span>
    </div>
  );
}
