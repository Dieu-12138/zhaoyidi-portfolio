import fs from 'node:fs';
import { atomicWriteJson, JOBS_FILE, ensureDataDirs } from './store';
import type { UploadJob } from './types';

export function readJobs(): UploadJob[] {
  try {
    if (!fs.existsSync(JOBS_FILE)) return [];
    const jobs = JSON.parse(fs.readFileSync(JOBS_FILE, 'utf8')) as UploadJob[];
    return Array.isArray(jobs) ? jobs : [];
  } catch {
    return [];
  }
}

export function appendJob(job: Omit<UploadJob, 'id' | 'at'> & { id?: string; at?: string }): UploadJob {
  ensureDataDirs();
  const full: UploadJob = {
    id: job.id || `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: job.kind || 'file',
    filename: job.filename || '未命名文件',
    status: job.status,
    message: job.message,
    bytes: job.bytes,
    at: job.at || new Date().toISOString(),
  };
  const jobs = [full, ...readJobs()].slice(0, 50);
  atomicWriteJson(JOBS_FILE, jobs);
  return full;
}
