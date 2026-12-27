import type { Store } from '../lib/types';
import { moveBy, uid } from './client';
import MediaSelect from './MediaSelect';
import { AdminSection, Button, EmptyNote, Field, ListTextInput, MiniButton, TextArea, TextInput } from './ui';

interface Props {
  store: Store;
  update: (mutator: (draft: Store) => void) => void;
}

export default function AboutEditor({ store, update }: Props) {
  const profile = store.profile;
  return (
    <div className="adm-editor">
      <div className="adm-editor-head">
        <div>
          <p className="adm-eyebrow">Content · About</p>
          <h2>关于我</h2>
          <p className="adm-editor-meta">短介绍、工作方式、技能、教育、证书、竞赛与兴趣。不要粘贴整份简历。</p>
        </div>
      </div>

      <AdminSection title="介绍与头像" eyebrow="01 · Intro">
        <div className="adm-form-grid">
          <div className="adm-field-full">
            <Field label="头像 / 生活照（可选）" hint="只使用你自行上传的图片；未选择时关于我使用文字名片，不放占位图。">
              <MediaSelect store={store} value={profile.avatarMediaId || undefined} kinds={['image']} onChange={(id) => update((draft) => { draft.profile.avatarMediaId = id || null; })} />
            </Field>
          </div>
        </div>
        <div className="adm-repeat-list">
          {profile.aboutIntro.map((paragraph, index) => (
            <div className="adm-subcard" key={index}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">介绍段落 {index + 1}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => update((draft) => { draft.profile.aboutIntro = moveBy(draft.profile.aboutIntro, index, -1); })} disabled={index === 0}>↑</MiniButton>
                <MiniButton onClick={() => update((draft) => { draft.profile.aboutIntro = moveBy(draft.profile.aboutIntro, index, 1); })} disabled={index === profile.aboutIntro.length - 1}>↓</MiniButton>
                <MiniButton className="is-danger" onClick={() => update((draft) => { draft.profile.aboutIntro = draft.profile.aboutIntro.filter((_, i) => i !== index); })}>删除</MiniButton>
              </div>
              <TextArea rows={3} value={paragraph} onChange={(event) => update((draft) => { draft.profile.aboutIntro[index] = event.target.value; })} />
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={() => update((draft) => { draft.profile.aboutIntro.push(''); })}>＋ 添加介绍段落</Button>
      </AdminSection>

      <AdminSection title="我怎么做事情" eyebrow="02 · Working Style">
        <div className="adm-list-stack">
          {profile.workingStyle.map((item, index) => (
            <div className="adm-subcard" key={item.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">工作方式 {index + 1}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => update((draft) => { draft.profile.workingStyle = moveBy(draft.profile.workingStyle, index, -1); })} disabled={index === 0}>↑</MiniButton>
                <MiniButton onClick={() => update((draft) => { draft.profile.workingStyle = moveBy(draft.profile.workingStyle, index, 1); })} disabled={index === profile.workingStyle.length - 1}>↓</MiniButton>
                <MiniButton className="is-danger" onClick={() => update((draft) => { draft.profile.workingStyle = draft.profile.workingStyle.filter((w) => w.id !== item.id); })}>删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <Field label="标题" full>
                  <TextInput value={item.title} onChange={(event) => update((draft) => { const w = draft.profile.workingStyle.find((x) => x.id === item.id); if (w) w.title = event.target.value; })} />
                </Field>
                <Field label="说明" full>
                  <TextArea rows={2} value={item.text} onChange={(event) => update((draft) => { const w = draft.profile.workingStyle.find((x) => x.id === item.id); if (w) w.text = event.target.value; })} />
                </Field>
              </div>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={() => update((draft) => { draft.profile.workingStyle.push({ id: uid('ws'), title: '', text: '' }); })}>＋ 添加工作方式</Button>
      </AdminSection>

      <AdminSection title="技能分组" eyebrow="03 · Skills" defaultOpen={false}>
        <div className="adm-list-stack">
          {profile.skillsGroups.map((group, index) => (
            <div className="adm-subcard" key={group.id}>
              <div className="adm-item-toolbar">
                <span className="adm-item-index">分组 {index + 1}</span>
                <span className="adm-item-spacer" />
                <MiniButton onClick={() => update((draft) => { draft.profile.skillsGroups = moveBy(draft.profile.skillsGroups, index, -1); })} disabled={index === 0}>↑</MiniButton>
                <MiniButton onClick={() => update((draft) => { draft.profile.skillsGroups = moveBy(draft.profile.skillsGroups, index, 1); })} disabled={index === profile.skillsGroups.length - 1}>↓</MiniButton>
                <MiniButton className="is-danger" onClick={() => update((draft) => { draft.profile.skillsGroups = draft.profile.skillsGroups.filter((g) => g.id !== group.id); draft.directions.forEach((d) => { d.skillGroupIds = d.skillGroupIds.filter((id) => id !== group.id); }); })}>删除</MiniButton>
              </div>
              <div className="adm-form-grid">
                <Field label="分组标题" full>
                  <TextInput value={group.title} onChange={(event) => update((draft) => { const g = draft.profile.skillsGroups.find((x) => x.id === group.id); if (g) g.title = event.target.value; })} />
                </Field>
                <Field label="技能条目（逗号分隔）" full>
                  <ListTextInput value={group.items} onChange={(next) => update((draft) => { const g = draft.profile.skillsGroups.find((x) => x.id === group.id); if (g) g.items = next; })} />
                </Field>
              </div>
            </div>
          ))}
        </div>
        <Button variant="soft" onClick={() => update((draft) => { draft.profile.skillsGroups.push({ id: uid('skill'), title: '新分组', items: [] }); })}>＋ 添加技能分组</Button>
      </AdminSection>

      <AdminSection title="教育、证书、竞赛与兴趣" eyebrow="04 · More" defaultOpen={false}>
        <div className="adm-form-grid">
          <div className="adm-field-full">
            <Field label="主修课程（逗号分隔）">
              <ListTextInput value={profile.educationCourses} onChange={(next) => update((draft) => { draft.profile.educationCourses = next; })} />
            </Field>
          </div>
          <div className="adm-field-full">
            <Field label="兴趣与特长（逗号分隔）">
              <ListTextInput value={profile.interests} onChange={(next) => update((draft) => { draft.profile.interests = next; })} />
            </Field>
          </div>
        </div>
        <div className="adm-two-col-lists">
          <div>
            <h3 className="adm-subheading">证书与成绩</h3>
            {profile.certificates.length === 0 && <EmptyNote>还没有证书条目。</EmptyNote>}
            {profile.certificates.map((item, index) => (
              <div className="adm-subcard" key={`cert-${index}`}>
                <div className="adm-item-toolbar">
                  <span className="adm-item-index">证书 {index + 1}</span>
                  <span className="adm-item-spacer" />
                  <MiniButton className="is-danger" onClick={() => update((draft) => { draft.profile.certificates.splice(index, 1); })}>删除</MiniButton>
                </div>
                <div className="adm-form-grid adm-form-grid-one">
                  <Field label="名称"><TextInput value={item.name} onChange={(event) => update((draft) => { draft.profile.certificates[index].name = event.target.value; })} /></Field>
                  <Field label="说明（可选，如“面试备考中”或分数）"><TextInput value={item.detail || ''} onChange={(event) => update((draft) => { draft.profile.certificates[index].detail = event.target.value; })} /></Field>
                </div>
              </div>
            ))}
            <Button variant="soft" onClick={() => update((draft) => { draft.profile.certificates.push({ name: '', detail: '' }); })}>＋ 添加证书</Button>
          </div>
          <div>
            <h3 className="adm-subheading">学科竞赛</h3>
            {profile.competitions.length === 0 && <EmptyNote>还没有竞赛条目。</EmptyNote>}
            {profile.competitions.map((item, index) => (
              <div className="adm-subcard" key={`comp-${index}`}>
                <div className="adm-item-toolbar">
                  <span className="adm-item-index">竞赛 {index + 1}</span>
                  <span className="adm-item-spacer" />
                  <MiniButton className="is-danger" onClick={() => update((draft) => { draft.profile.competitions.splice(index, 1); })}>删除</MiniButton>
                </div>
                <div className="adm-form-grid adm-form-grid-one">
                  <Field label="名称"><TextInput value={item.name} onChange={(event) => update((draft) => { draft.profile.competitions[index].name = event.target.value; })} /></Field>
                  <Field label="说明（可选，未确认级别就不要拔高）"><TextInput value={item.detail || ''} onChange={(event) => update((draft) => { draft.profile.competitions[index].detail = event.target.value; })} /></Field>
                </div>
              </div>
            ))}
            <Button variant="soft" onClick={() => update((draft) => { draft.profile.competitions.push({ name: '', detail: '' }); })}>＋ 添加竞赛</Button>
          </div>
        </div>
      </AdminSection>
    </div>
  );
}
