export type ProjectHeroMediaKind = 'video' | 'image';

/** FitETF 的右侧模块展示图片，其余 AI 项目展示演示视频。 */
export function getProjectHeroMediaKind(projectId: string): ProjectHeroMediaKind {
  return projectId === 'proj-fit-etf' ? 'image' : 'video';
}
