/** Shared API contract — mirrors backend/app/schemas. Keep in sync when the API changes. */

export type Role = 'participant' | 'organizer' | 'admin'
export type ThemePref = 'system' | 'light' | 'dark'

export interface UserPublic {
  id: string
  username: string
  name: string
  avatar_url: string | null
  github_url: string | null
}

export interface UserMe extends UserPublic {
  email: string
  role: Role
  theme_preference: ThemePref
  has_password: boolean
  providers: string[]
  created_at: string
}

export type EventStatus = 'upcoming' | 'ongoing' | 'past'
export type RegistrationStatus = 'open' | 'closed' | 'full' | 'external' | 'none'

export interface EventCard {
  id: number
  slug: string
  title: string
  summary: string
  category: string
  format: 'online' | 'offline' | 'hybrid'
  venue: string | null
  starts_at: string
  ends_at: string
  is_tentative: boolean
  banner_url: string | null
  status: EventStatus
  registration_mode: 'none' | 'internal' | 'external'
  registration_open: boolean
  registration_url: string | null
  registration_status: RegistrationStatus
}

export interface Speaker {
  name: string
  title: string
  url: string | null
}
export interface LinkItem {
  label: string
  url: string | null
}
export interface EventImage {
  id: number
  url: string
  caption: string
}

export interface EventDetail extends EventCard {
  description: string
  online_url: string | null
  capacity: number | null
  registered_count: number
  is_registered: boolean
  recording_url: string | null
  speakers: Speaker[]
  resources: LinkItem[]
  images: EventImage[]
  activities: ActivityCard[]
}

export type ActivityKind = 'quiz' | 'submission' | 'external'
export type ActivityState = 'scheduled' | 'live' | 'ended' | 'inactive'
export type SubmissionStatus = 'in_progress' | 'submitted' | 'evaluated'

export interface ActivityCard {
  id: number
  slug: string
  title: string
  kind: ActivityKind
  summary: string
  event_id: number | null
  event_slug: string | null
  event_title: string | null
  starts_at: string | null
  ends_at: string | null
  state: ActivityState
  time_limit_seconds: number | null
  question_count: number
  results_published: boolean
}

export interface MyAttempt {
  submission_id: number
  status: SubmissionStatus
  score: number | null
  max_score: number | null
  attempt_no: number
  submitted_at: string | null
  deadline_at: string | null
  feedback: string | null
}

export interface ActivityDetail extends ActivityCard {
  instructions: string
  rules: string[]
  external_url: string | null
  max_attempts: number
  max_points: number
  requires_registration: boolean
  attempts: MyAttempt[]
  can_start: boolean
  blocked_reason: string | null
}

export interface QuizSession {
  submission_id: number
  activity_id: number
  deadline_at: string | null
  server_now: string
  questions: Array<{ id: number; prompt: string; points: number; options: Array<{ id: number; text: string }> }>
  answers: Record<string, number>
}

export interface AttemptResult {
  submission_id: number
  status: SubmissionStatus
  score: number | null
  max_score: number | null
  points_awarded: number
  rank: number | null
  feedback: string | null
  review: Array<{
    id: number
    prompt: string
    explanation: string
    points: number
    chosen_option_id: number | null
    correct_option_ids: number[]
    options: Array<{ id: number; text: string }>
  }> | null
}

export interface RankingRow {
  rank: number
  user_id: string
  username: string
  name: string
  avatar_url: string | null
  score: number
  max_score: number | null
  duration_seconds: number | null
}

export interface Badge {
  code: string
  name: string
  icon: string
  color: string
}

export type Board = 'overall' | 'event' | 'quiz' | 'competition'

export interface LeaderboardRow {
  rank: number
  user_id: string
  username: string
  name: string
  avatar_url: string | null
  points: number
  achievements: Badge[]
}

export interface LeaderboardPage {
  board: Board
  event_slug: string | null
  items: LeaderboardRow[]
  total: number
  page: number
  page_size: number
  me: LeaderboardRow | null
}

export interface Achievement extends Badge {
  id: number
  description: string
  is_automatic: boolean
}

export interface ProfileStats {
  total_points: number
  rank: number | null
  events: Array<{ event_slug: string; event_title: string; starts_at: string; status: EventStatus }>
  attempts: Array<{
    activity_id: number
    activity_slug: string
    activity_title: string
    kind: ActivityKind
    event_title: string | null
    status: SubmissionStatus
    score: number | null
    max_score: number | null
    submitted_at: string | null
  }>
  achievements: Achievement[]
  history: Array<{ points: number; reason: string; event_title: string | null; activity_title: string | null; created_at: string }>
}

export interface Stat {
  id: number
  value: string
  label: string
  sort: number
  is_active: boolean
}
export type Platform = 'whatsapp' | 'discord' | 'instagram' | 'linkedin' | 'github' | 'x' | 'youtube' | 'email'
export interface SocialLink {
  id: number
  platform: Platform
  handle: string
  url: string
  description: string
  sort: number
}
export interface Resource {
  id: number
  title: string
  kind: 'learning' | 'documentation' | 'project' | 'publication'
  provider: string
  description: string
  url: string
  level: string
  tags: string
  sort: number
  is_published: boolean
}
export interface Announcement {
  id: number
  title: string
  body: string
  link_url: string | null
  link_label: string | null
  is_active: boolean
  created_at: string
}
export interface SiteSettings {
  contact_email: string
  campus: string
}

export interface HomeData {
  upcoming: EventCard | null
  recent: EventCard[]
  stats: Stat[]
  announcements: Announcement[]
  resources: Resource[]
  social: SocialLink[]
  settings: SiteSettings
}

export interface SiteData {
  social: SocialLink[]
  settings: SiteSettings
}

// ---- admin ----
export interface EventAdmin extends Omit<EventDetail, 'activities' | 'is_registered' | 'registration_status' | 'registration_url'> {
  registration_url: string | null
  is_published: boolean
  is_archived: boolean
  created_at: string
}

export interface ActivityAdmin {
  id: number
  slug: string
  title: string
  kind: ActivityKind
  event_id: number | null
  summary: string
  instructions: string
  rules: string[]
  external_url: string | null
  starts_at: string | null
  ends_at: string | null
  is_active: boolean
  time_limit_seconds: number | null
  max_attempts: number
  max_points: number
  requires_registration: boolean
  state: ActivityState
  results_published: boolean
  questions: Array<{ id: number; prompt: string; explanation: string; points: number; options: Array<{ id: number; text: string; is_correct: boolean }> }>
  submission_count: number
  pending_count: number
}

export interface SubmissionAdmin {
  id: number
  activity_id: number
  activity_title: string
  user_id: string
  username: string
  name: string
  status: SubmissionStatus
  attempt_no: number
  content: string | null
  link_url: string | null
  score: number | null
  max_score: number | null
  feedback: string | null
  submitted_at: string | null
}

export interface AdminUserRow {
  id: string
  username: string
  name: string
  email: string
  role: Role
  is_active: boolean
  avatar_url: string | null
  created_at: string
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

// ---- Rewards shop -------------------------------------------------------------------------

export type RewardIcon = 'gift' | 'trophy' | 'shirt' | 'sticker' | 'mug' | 'ticket' | 'badge' | 'star'
export type RedemptionStatus = 'pending' | 'approved' | 'fulfilled' | 'rejected' | 'cancelled'

export interface Reward {
  id: number
  slug: string
  title: string
  description: string
  cost: number
  stock: number | null
  per_user_limit: number | null
  image_url: string | null
  icon: RewardIcon
  sold_out: boolean
  my_active: number
  can_redeem: boolean
  blocked_reason: string | null
}

export interface RewardAdmin {
  id: number
  slug: string
  title: string
  description: string
  cost: number
  stock: number | null
  per_user_limit: number | null
  image_url: string | null
  icon: RewardIcon
  is_active: boolean
  sort: number
  created_at: string
  pending: number
  approved: number
  fulfilled: number
}

export interface CoinBalance {
  earned: number
  held: number
  spent: number
  available: number
}

export interface Redemption {
  id: number
  reward_id: number
  reward_title: string
  cost: number
  status: RedemptionStatus
  user_note: string
  admin_note: string
  created_at: string
  decided_at: string | null
  fulfilled_at: string | null
}

export interface RewardsMe {
  balance: CoinBalance
  redemptions: Redemption[]
}

export interface RedemptionAdmin extends Redemption {
  member: { id: string; username: string; name: string; email: string; avatar_url: string | null; joined_at: string }
  decided_by: string | null
}

export interface RedemptionReview extends RedemptionAdmin {
  evidence: {
    balance: CoinBalance
    stats: ProfileStats
    manual_points: number
    other_redemptions: Record<string, number>
    flags: string[]
  }
}

/* ---- Live Arena rooms -------------------------------------------------------- */

export type RoomPhase =
  | 'waiting'
  | 'image_creation_1'
  | 'image_creation_2'
  | 'masterclass'
  | 'murder_mystery'
  | 'quiz'
  | 'finished'
export type RoomSubphase = 'idle' | 'reveal' | 'writing' | 'results'
export type LiveRoundKey = 'image_creation_1' | 'image_creation_2' | 'murder_mystery'

export interface LiveRoundConfig {
  title: string
  instructions: string
  view_seconds: number
  write_seconds: number
  max_points: number
  reference_image_url?: string | null
  reveal_image_url?: string | null
  chatgpt_url?: string | null
  answer_template?: string | null
  scoring_keywords?: string[]
  /** Murder mystery, admin only: CULPRIT, WEAPON, LOCATION, MOTIVE, KEY_CLUE. Split several answers with |. */
  answer_key?: Record<string, string>
  speed_bonus?: number
  /** Murder mystery verdict form (players get the options, never the answers). */
  form?: Array<{ key: string; label: string; multi: boolean; options: string[] }>
}

export interface LiveMasterclassConfig {
  title: string
  headline: string
  body: string
  tips: string[]
}

export interface LiveQuizQuestion {
  prompt: string
  options: string[]
  /** Which option is right, 0 to 3. */
  correct: number
}
export interface LiveQuizConfig {
  title: string
  instructions: string
  question_seconds: number
  points_per_question: number
  speed_bonus: number
  /** Admin only: players get question_count instead. */
  questions?: LiveQuizQuestion[]
  question_count?: number
}

/** Where you are in a started quiz. */
export interface LiveQuizState {
  stage: 'ready' | 'question' | 'finished' | 'done'
  index: number
  total: number
  ends_at: string
  prompt: string
  options: string[]
  /** Right or wrong, per answer so far. */
  results: boolean[]
}

export interface LiveRoomConfig {
  image_creation_1: LiveRoundConfig
  image_creation_2: LiveRoundConfig
  masterclass: LiveMasterclassConfig
  murder_mystery: LiveRoundConfig
  quiz: LiveQuizConfig
}

export interface MyRoundStatus {
  round_key: LiveRoundKey | 'quiz'
  submitted: boolean
  score: number | null
  max_score: number | null
}

export interface LiveRoomState {
  id: number
  code: string
  title: string
  is_open: boolean
  phase: RoomPhase
  subphase: RoomSubphase
  phase_started_at: string | null
  phase_deadline_at: string | null
  server_now: string
  member_count: number
  config: LiveRoomConfig
  my_rounds: MyRoundStatus[]
  my_points: number
  quiz?: LiveQuizState | null
  theme?: ArenaTheme
}

/** Look of the Arena, set in Admin → Live Arena. All colours are #rrggbb. */
export interface ScreenTheme {
  accent: string
  second: string
  background: string
}
export interface WarpTheme {
  intensity: 'calm' | 'normal' | 'wild'
  /** 0.5 to 2; 1 is the designed speed. */
  speed: number
  colors: string[]
  background: string
}
export interface ArenaTheme {
  warp: WarpTheme
  lobby: ScreenTheme
  image: ScreenTheme
  masterclass: ScreenTheme
  mystery: ScreenTheme
  quiz: ScreenTheme
  finished: ScreenTheme
}

export interface LiveRoomAdmin extends LiveRoomState {
  created_at: string
  full_config: LiveRoomConfig
  event_id: number | null
}

export interface LiveLeaderboardRow {
  rank: number
  user_id: string
  display_name: string
  username: string | null
  total_points: number
  is_me: boolean
}

export interface LiveScoreImport {
  updated: number
  unchanged: number
  ungraded: number
  problems: string[]
}

export interface LiveSubmissionAdmin {
  id: number
  user_id: string
  display_name: string
  username: string | null
  round_key: string
  content: string
  image_url: string | null
  link_url: string | null
  score: number | null
  max_score: number
  submitted_at: string
}
