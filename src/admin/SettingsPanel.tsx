import { useState } from 'react';
import { api } from './client';
import { AdminSection, Button, Field, TextInput } from './ui';

export default function SettingsPanel() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setMessage('');
    setError('');
    if (newPassword.length < 8) { setError('新密码至少需要 8 位。'); return; }
    if (newPassword !== confirmPassword) { setError('两次输入的新密码不一致。'); return; }
    setBusy(true);
    try {
      await api('/api/admin/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setMessage('密码已更新。下次登录请使用新密码。');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError((err as Error).message || '修改失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">System · Settings</p>
          <h2>后台设置与说明</h2>
          <p className="adm-editor-meta">单管理员账号；登录会话保存在 HttpOnly Cookie 中，后台与接口带 noindex。</p>
        </div>
      </div>

      <AdminSection title="保存、预览与发布是什么关系" eyebrow="Workflow">
        <div className="adm-help-grid">
          <div><strong>保存草稿</strong><p>只写入后台工作区。公开页面继续使用上一次发布的快照；刷新后台、换设备后仍在。</p></div>
          <div><strong>预览草稿</strong><p>仅已登录管理员可见，实时读取草稿，页面带 noindex。可切换桌面 / 手机宽度。</p></div>
          <div><strong>发布站点</strong><p>先校验，再把状态为“已发布”的项目和当前资料写入新快照；失败时旧版不受影响。</p></div>
          <div><strong>上传新素材</strong><p>上传即写入后台草稿的媒体库；只有被已发布内容引用并发布后，公开访客才能访问媒体地址。</p></div>
        </div>
      </AdminSection>

      <AdminSection title="存储与第一版限制" eyebrow="Storage" defaultOpen={false}>
        <ul className="adm-help-list">
          <li>正文工作稿：<code>data/drafts/store.json</code>；发布快照：<code>data/published/current.json</code> 与历史 releases。</li>
          <li>公开衍生媒体：<code>data/media/images</code>、<code>data/media/videos</code>、<code>data/media/resumes</code>；原图保留在私有的 <code>data/originals</code>。</li>
          <li>图片自动生成多宽度 AVIF / WebP，并去除 EXIF；保留原文件，但部署备份必须包含持久卷。</li>
          <li>视频第一版只接受已编码的 MP4 / WebM，不自动转码；超过 100 MB 时请用外部链接或后续接 S3 / R2。</li>
          <li>单机 Node 服务 + 持久卷；不要只把本目录拖到纯静态托管，否则后台无法保存上传与编辑。也不能把文件放到 Serverless 临时磁盘。</li>
          <li>后台没有多编辑者协作或实时冲突合并；如另一个窗口更新了草稿，保存时会提示刷新以避免覆盖。</li>
        </ul>
      </AdminSection>

      <AdminSection title="修改后台密码" eyebrow="Security">
        {message && <div className="adm-inline-success">{message}</div>}
        {error && <div className="adm-inline-error">{error}</div>}
        <div className="adm-form-grid">
          <Field label="当前密码">
            <TextInput type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          </Field>
          <Field label="新密码（至少 8 位）">
            <TextInput type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          </Field>
          <Field label="再次输入新密码">
            <TextInput type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
          </Field>
          <div className="adm-field-full">
            <Button variant="primary" disabled={busy} onClick={() => { void submit(); }}>{busy ? '正在更新…' : '更新密码'}</Button>
          </div>
        </div>
      </AdminSection>
    </div>
  );
}
