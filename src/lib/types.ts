export type DirectionKey = 'ai' | 'media' | 'teaching';
export type ProjectStatus = 'draft' | 'published';
export type Tier = 'flagship' | 'secondary' | 'supporting';
export type MediaKind = 'image' | 'video' | 'pdf';

export interface DateRange {
  start: string;
  end: string;
  display: string;
}

export interface MediaVariant {
  width: number;
  height: number;
  bytes: number;
  path: string;
}

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  originalName: string;
  mime: string;
  bytes: number;
  version: number;
  status: 'ready' | 'processing' | 'failed';
  error?: string;
  width?: number;
  height?: number;
  pageCount?: number;
  alt?: string;
  caption?: string;
  decorative?: boolean;
  avif?: MediaVariant[];
  webp?: MediaVariant[];
  filePath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Metric {
  id: string;
  value: string;
  label: string;
  summary: string;
  note: string;
  attribution: string;
  sourceRef: string;
  sourceQuote?: string;
  snapshotDate?: string;
  derived?: boolean;
}

export interface GalleryItem {
  id: string;
  mediaId: string;
  caption: string;
  alt: string;
  decorative?: boolean;
}

export interface VideoItem {
  id: string;
  title?: string;
  caption: string;
  sourceType: 'media' | 'url';
  mediaId?: string;
  url?: string;
  posterMediaId?: string;
  durationLabel?: string;
}

export type Block =
  | { id: string; type: 'richText'; html: string }
  | { id: string; type: 'image'; mediaId: string; caption: string; alt: string; decorative?: boolean }
  | { id: string; type: 'gallery'; items: GalleryItem[] }
  | { id: string; type: 'video'; video: VideoItem }
  | { id: string; type: 'quote'; text: string; attribution?: string }
  | { id: string; type: 'stat'; metricId: string };

export interface ActionItem {
  id: string;
  title: string;
  text: string;
  mediaId?: string;
}

export interface LinkItem {
  id: string;
  kind: 'demo' | 'repo' | 'article' | 'video' | 'other';
  label: string;
  url: string;
  embed?: {
    src: string;
    title?: string;
    aspectRatio?: string;
  };
}

export interface ProjectPlacement {
  direction: DirectionKey;
  tier: Tier;
  order: number;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  role: string;
  date: DateRange;
  teamType: 'independent' | 'team';
  teamLabel: string;
  status: ProjectStatus;
  oneLiner: string;
  tags: string[];
  categories: string[];
  coverMediaId?: string;
  /** 项目详情页首屏右侧的演示视频或展示图片。 */
  heroMediaId?: string;
  metricIds: string[];
  challenge: {
    problem: string;
    goal: string;
    responsibility: string;
  };
  actions: ActionItem[];
  blocks: Block[];
  gallery: GalleryItem[];
  videos: VideoItem[];
  resultsText: string;
  personalContribution: string;
  teamBoundary: string;
  limitations: string;
  nextSteps: string;
  links: LinkItem[];
  placements: ProjectPlacement[];
  featuredOnHome?: { order: number } | null;
  relatedProjectIds: string[];
  workOrder: number;
  seo?: {
    title?: string;
    description?: string;
    ogMediaId?: string;
  };
}

export interface TeachingCase {
  id: string;
  title: string;
  setting: string;
  subject: string;
  metricId: string;
  context?: string;
  process?: string;
  sourceNote: string;
}

export interface Experience {
  id: string;
  slug: string;
  org: string;
  role: string;
  date: DateRange;
  directions: DirectionKey[];
  background: string;
  tasks: string;
  actions: ActionItem[];
  metricIds: string[];
  outputs: string;
  personalContribution: string;
  teamBoundary: string;
  limitations: string;
  nextSteps?: string;
  tools: string[];
  gallery: GalleryItem[];
  cases: TeachingCase[];
  relatedProjectIds: string[];
  seo?: {
    title?: string;
    description?: string;
  };
}

export interface DirectionConfig {
  id: DirectionKey;
  order: number;
  label: string;
  shortLabel: string;
  navLabel: string;
  available: boolean;
  eyebrow: string;
  heroTitle: string;
  heroIntro: string;
  cardTitle: string;
  cardLine: string;
  cardNote?: string;
  proofMetricId: string;
  ctaLabel: string;
  ctaHref: string;
  heroMetricIds: string[];
  resumeId: string;
  relatedExperienceIds: string[];
  skillGroupIds: string[];
  seoTitle: string;
  seoDescription: string;
}

export interface ResumeItem {
  id: string;
  direction: DirectionKey;
  title: string;
  mediaId: string | null;
  description: string;
}

export interface SkillGroup {
  id: string;
  title: string;
  items: string[];
}

export interface Profile {
  displayName: string;
  latinName: string;
  school: string;
  major: string;
  degree: string;
  eduStart: string;
  eduEnd: string;
  shortBio: string;
  aboutIntro: string[];
  workingStyle: { id: string; title: string; text: string }[];
  skillsGroups: SkillGroup[];
  educationCourses: string[];
  certificates: { name: string; detail?: string }[];
  competitions: { name: string; detail?: string }[];
  interests: string[];
  contactEmail: string;
  avatarMediaId: string | null;
}

export interface SiteConfig {
  name: string;
  title: string;
  emailPublic: string;
  /** 实习经历页首屏的一张主图，可留空。 */
  experienceHeroMediaId?: string | null;
  /** 产品图片详情页四张截图，按 01→04 固定顺序，可留空。 */
  experienceProductMediaIds?: (string | null)[];
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroIntro: string;
    primaryLabel: string;
    primaryHref: string;
    secondaryLabel: string;
    secondaryHref: string;
    featuredTitle: string;
    directionsTitle: string;
    closingQuote: string;
    closingNote: string;
    closingLinkLabel: string;
    closingLinkHref: string;
  };
}

export interface Store {
  schemaVersion: number;
  revision: number;
  updatedAt: string;
  publishedAt?: string;
  site: SiteConfig;
  profile: Profile;
  directions: DirectionConfig[];
  metrics: Metric[];
  projects: Project[];
  experiences: Experience[];
  resumes: ResumeItem[];
  media: MediaAsset[];
  trash: {
    projects: Project[];
  };
}

export interface MediaUsage {
  id: string;
  label: string;
  href: string;
  field: string;
}

export interface UploadJob {
  id: string;
  kind: string;
  filename: string;
  status: 'processing' | 'success' | 'failed';
  message?: string;
  bytes?: number;
  at: string;
}

export const DIRECTION_LABELS: Record<DirectionKey, string> = {
  ai: 'AI 应用开发',
  media: '新媒体与内容运营',
  teaching: '初高中数学与教育',
};

export const WORK_CATEGORIES: { id: string; label: string }[] = [
  { id: 'automation', label: '自动化与工具' },
  { id: 'interaction', label: '交互与应用' },
  { id: 'data', label: '数据与模型' },
  { id: 'learning', label: '学习产品' },
];

export const BLOCK_TYPES: { id: Block['type']; label: string }[] = [
  { id: 'richText', label: '文本' },
  { id: 'image', label: '单图' },
  { id: 'gallery', label: '图组' },
  { id: 'video', label: '视频' },
  { id: 'quote', label: '引用' },
  { id: 'stat', label: '数据卡' },
];

export const TIER_LABELS: Record<Tier, string> = {
  flagship: '旗舰',
  secondary: '重点',
  supporting: '补充',
};
