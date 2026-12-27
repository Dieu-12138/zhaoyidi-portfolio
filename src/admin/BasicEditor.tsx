import type { Store } from '../lib/types';
import { AdminSection, Field, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
}

export default function BasicEditor({ store, update }: Props) {
  const { site, profile } = store;
  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Site · Profile</p>
          <h2>基本信息</h2>
          <p className="adm-editor-meta">出现在页头、页脚、关于我与简历页。公开联系方式只保留邮箱。</p>
        </div>
      </div>
      <AdminSection title="站点与联系方式" eyebrow="Site">
        <div className="adm-form-grid">
          <Field label="站点姓名">
            <TextInput value={site.name} onChange={(event) => update((draft) => { draft.site.name = event.target.value; })} />
          </Field>
          <Field label="公开联系邮箱" hint="会同步到个人资料与页脚；不会展示手机号或微信。">
            <TextInput type="email" value={site.emailPublic} onChange={(event) => update((draft) => {
              draft.site.emailPublic = event.target.value;
              draft.profile.contactEmail = event.target.value;
            })} />
          </Field>
          <Field label="浏览器标题（SEO / 分享卡片）" full>
            <TextInput value={site.title} onChange={(event) => update((draft) => { draft.site.title = event.target.value; })} />
          </Field>
          <div className="adm-field-full"><div className="adm-info-box">隐私提示：后台没有手机号、微信字段；公开 PDF 是已移除手机号的版本。若之后替换 PDF，请上传新的脱敏公开版。</div></div>
        </div>
      </AdminSection>
      <AdminSection title="个人资料" eyebrow="Profile">
        <div className="adm-form-grid">
          <Field label="显示姓名">
            <TextInput value={profile.displayName} onChange={(event) => update((draft) => { draft.profile.displayName = event.target.value; })} />
          </Field>
          <Field label="英文名 / 拼写">
            <TextInput value={profile.latinName} onChange={(event) => update((draft) => { draft.profile.latinName = event.target.value; })} />
          </Field>
          <Field label="学校">
            <TextInput value={profile.school} onChange={(event) => update((draft) => { draft.profile.school = event.target.value; })} />
          </Field>
          <Field label="专业">
            <TextInput value={profile.major} onChange={(event) => update((draft) => { draft.profile.major = event.target.value; })} />
          </Field>
          <Field label="学历 / 年级状态">
            <TextInput value={profile.degree} onChange={(event) => update((draft) => { draft.profile.degree = event.target.value; })} />
          </Field>
          <Field label="入学时间">
            <TextInput value={profile.eduStart} onChange={(event) => update((draft) => { draft.profile.eduStart = event.target.value; })} />
          </Field>
          <Field label="毕业 / 在读时间">
            <TextInput value={profile.eduEnd} onChange={(event) => update((draft) => { draft.profile.eduEnd = event.target.value; })} />
          </Field>
          <Field label="公开邮箱（与站点保持一致）">
            <TextInput type="email" value={profile.contactEmail} onChange={(event) => update((draft) => {
              draft.profile.contactEmail = event.target.value;
              draft.site.emailPublic = event.target.value;
            })} />
          </Field>
          <Field label="个人短介绍（首页关于我 / 分享摘要）" full>
            <TextArea rows={3} value={profile.shortBio} onChange={(event) => update((draft) => { draft.profile.shortBio = event.target.value; })} />
          </Field>
        </div>
      </AdminSection>
      <div className="adm-info-box">
        <strong>头像 / 生活照：</strong>当前未接入自动裁剪。你可以在「媒体库」上传图片，在「关于我」页选择为头像；不选择时关于我使用文字名片，不留占位图。
      </div>
    </div>
  );
}
