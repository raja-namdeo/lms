export interface Exam {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  target_date: string;
  badge: string;
  order_index: number;
}

export interface Paper {
  id: string;
  exam_id: string;
  code: string;
  title: string;
  description: string;
  order_index: number;
}

export interface ContentBlock {
  id: string;
  chapter_id: string;
  block_type:
    | 'markdown'
    | 'takeaways'
    | 'comparison'
    | 'timeline'
    | 'prelims'
    | 'mains'
    | 'glossary'
    | 'image'
    | 'map'
    | 'chart';
  title: string;
  body: string;
  meta: Record<string, any>;
  order_index: number;
  updated_at?: number;
}

export interface ChapterMeta {
  id: string;
  exam_id: string;
  paper_id: string;
  paper_title: string;
  subject: string;
  unit: string;
  slug: string;
  title: string;
  subtitle: string;
  era_tag: string;
  order_index: number;
  subject_order: number;
  unit_order: number;
  is_stub: number;
  is_foundation: number;
  is_verified?: number;
  verified_by?: string;
  updated_at: number;
}

export interface Chapter extends ChapterMeta {
  blocks: ContentBlock[];
}

export interface ProfilePrefs {
  theme?: 'ivory' | 'sepia' | 'dark';
  font?: 'serif' | 'sans';
  fontSize?: number;
  width?: 'normal' | 'wide';
  highlight?: boolean;
}

export interface Profile {
  id: string;
  name: string;
  role: 'admin' | 'learner';
  avatar_color: string;
  daily_goal_min: number;
  exam_id: string;
  target_date: string;
  xp: number;
  prefs: ProfilePrefs;
}

export interface UserNote {
  profile_id: string;
  chapter_id: string;
  note_text: string;
  is_completed: number;
  completed_at: number;
  confidence: 'hard' | 'med' | 'easy';
  is_verified: number;
  time_spent_sec: number;
  updated_at: number;
}

export interface TestRecord {
  id: number;
  test_key: string;
  test_name: string;
  kind: string;
  correct_count: number;
  wrong_count: number;
  skipped_count: number;
  score: number;
  max_score: number;
  duration_sec: number;
  created_at: number;
}

export interface ActivityRecord {
  id: number;
  event_type: string;
  label: string;
  day_key: string;
  seconds: number;
  created_at: number;
}

export interface UserHighlight {
  id: string;
  profile_id: string;
  chapter_id: string;
  selected_text: string;
  color: 'yellow' | 'green' | 'blue' | 'rose';
  note?: string;
  created_at: number;
}

export interface AuthState {
  authenticated: boolean;
  enableDefaultLogin: boolean;
  googleEnabled: boolean;
  sessionMaxAgeSec: number;
}

export interface ProfileState {
  userNotes: Record<string, UserNote>;
  bookmarks: Record<string, number>;
  syllabusTicks: Record<string, boolean>;
  bookTicks: Record<string, boolean>;
  studyDays: Record<string, number>;
  highlights?: Record<string, UserHighlight[]>;
  tests: TestRecord[];
  activity: ActivityRecord[];
}

export interface PrelimsPYQ {
  id: number;
  year_label: string;
  q_number: number;
  question: string;
  options: string[];
  answer_idx: number;
  explanation: string;
  subject: string;
  is_verified?: number;
}

export interface MainsPYQ {
  id: number;
  paper: string;
  year_label: string;
  marks: number;
  question: string;
  topic: string;
  subject: string;
  is_verified?: number;
}

export interface ModelAnswer {
  id: number;
  prefix: string;
  intro: string;
  body: string;
  conclusion: string;
  diagram_flow: string;
}

export interface AIConfig {
  provider: 'openrouter';
  endpoint: string;
  apiKey: string;
  model: string;
  reasoningModel: string;
  temperature: number;
}

export interface SyllabusItem {
  id: string;
  exam_id: string;
  heading: string;
  text: string;
  order_index: number;
}

export interface BookItem {
  id: string;
  exam_id: string;
  group_name: string;
  title: string;
  order_index: number;
}

export interface AtlasMap {
  id: string;
  exam_id: string;
  title: string;
  category: string;
  svg_html: string;
  order_index: number;
}

export type ActiveRoute =
  | 'home'
  | 'chapter'
  | 'tests'
  | 'analytics'
  | 'bookmarks'
  | 'syllabus'
  | 'books'
  | 'maps'
  | 'booklet'
  | 'plan'
  | 'ai'
  | 'admin'
  | 'settings';
