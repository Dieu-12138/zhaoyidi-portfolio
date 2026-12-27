import type { MediaAsset, Store, UploadJob } from '../lib/types';
import type { ValidationError } from '../lib/validate';

export class ApiError extends Error {
  status: number;
  details?: ValidationError[];
  jobs?: UploadJob[];
  usage?: { label: string; href: string }[];
  constructor(message: string, options: { status?: number; details?: ValidationError[]; jobs?: UploadJob[]; usage?: { label: string; href: string }[] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status || 0;
    this.details = options.details;
    this.jobs = options.jobs;
    this.usage = options.usage;
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      credentials: 'same-origin',
      ...init,
      headers: {
        ...(init?.body ? { 'content-type': 'application/json' } : {}),
        ...(init?.headers || {}),
      },
    });
  } catch {
    throw new ApiError('无法连接服务器，请检查服务是否正在运行。');
  }
  let data: Record<string, unknown> = {};
  const text = await response.text();
  try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
  if (!response.ok) {
    if (response.status === 401) {
      // 会话过期：回到登录页，保留站内提示由页面显示。
      window.location.href = '/admin/login';
    }
    throw new ApiError(String(data.error || `请求失败（${response.status}）`), {
      status: response.status,
      details: data.details as ValidationError[] | undefined,
      jobs: data.jobs as UploadJob[] | undefined,
      usage: data.usage as { label: string; href: string }[] | undefined,
    });
  }
  return data as T;
}

export function uid(prefix = 'id'): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj?.randomUUID) return `${prefix}-${cryptoObj.randomUUID().slice(0, 8)}`;
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function cloneStore(store: Store): Store {
  return structuredClone(store);
}

export function splitList(value: string): string[] {
  return value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
}

export function slugFromTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `project-${Date.now().toString(36)}`;
}

interface UploadResponse {
  ok: true;
  media: MediaAsset;
  revision: number;
  updatedAt: string;
  jobs: UploadJob[];
}

function xhrUpload(
  file: File,
  kind: 'image' | 'video' | 'pdf',
  replaceId: string | undefined,
  onProgress?: (percent: number) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const params = new URLSearchParams({ kind });
    if (replaceId) params.set('replaceId', replaceId);
    xhr.open('POST', `/api/admin/upload?${params.toString()}`);
    xhr.withCredentials = true;
    xhr.responseType = 'text';
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)));
    };
    xhr.onerror = () => reject(new ApiError('网络中断，上传没有完成。请重试。'));
    xhr.onabort = () => reject(new ApiError('上传已取消。'));
    xhr.onload = () => {
      let data: Record<string, unknown> = {};
      try { data = JSON.parse(xhr.responseText || '{}'); } catch { data = {}; }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ ...(data as unknown as UploadResponse), ok: true });
      } else {
        reject(new ApiError(String(data.error || `上传失败（${xhr.status}）`), {
          status: xhr.status,
          jobs: data.jobs as UploadJob[] | undefined,
        }));
      }
    };
    const form = new FormData();
    form.append('file', file, file.name);
    xhr.send(form);
  });
}

export async function uploadFile(
  file: File,
  kind: 'image' | 'video' | 'pdf',
  replaceId?: string,
  onProgress?: (percent: number) => void,
): Promise<UploadResponse> {
  try {
    const result = await xhrUpload(file, kind, replaceId, onProgress);
    onProgress?.(100);
    return result;
  } catch (error) {
    // 网络/浏览器端失败在服务端也留一条可刷新查看的失败记录。
    const apiError = error instanceof ApiError ? error : new ApiError((error as Error).message || '上传失败');
    if (!apiError.jobs) {
      try {
        const res = await fetch('/api/admin/jobs', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ kind, filename: file.name, message: apiError.message }),
        });
        if (res.ok) {
          const data = await res.json() as { jobs?: UploadJob[] };
          apiError.jobs = data.jobs;
        }
      } catch { /* 离线时只能显示当前错误 */ }
    }
    throw apiError;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function formatLocal(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(date).replaceAll('/', '-');
}

export function humanKind(kind: string): string {
  return kind === 'image' ? '图片' : kind === 'video' ? '视频' : kind === 'pdf' ? 'PDF' : kind;
}

export function humanStatus(status: string): string {
  return status === 'published' ? '已发布' : status === 'draft' ? '草稿' : status === 'ready' ? '可用' : status === 'failed' ? '失败' : status === 'processing' ? '处理中' : status;
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function moveBy<T>(list: T[], index: number, delta: -1 | 1): T[] {
  return moveItem(list, index, index + delta);
}
