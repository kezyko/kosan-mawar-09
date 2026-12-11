export type ActiveApp =
  | null
  | 'messages'
  | 'notes'
  | 'photos'
  | 'calendar'
  | 'reminders'
  | 'gmail'
  | 'safari'
  | 'voicememos'
  | 'maps'
  | 'phone'
  | 'settings';

export interface StoryMeta {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  version: string;
}

export interface CharacterMeta {
  name: string;
  color: string;
  textColor?: string;
  avatar: string | null;
}

export interface ChatMsg {
  id: string;
  threadId: string;
  sender: string;
  text: string;
  time: string;
  glitch: boolean;
}

export interface ThreadChoice {
  id: string;
  label: string;
}

export interface ChatThread {
  id: string;
  title: string;
  avatarKey: string;
  unread: boolean;
  messages: ChatMsg[];
  choices: ThreadChoice[];
}

export interface PushNotif {
  id: string;
  app: string;
  threadId?: string;
  title: string;
  body: string;
  time: string;
}

export interface CalendarEvent {
  date: string;
  time: string;
  title: string;
  status: string;
}

export interface ReminderItem {
  time: string;
  title: string;
  repeat: string;
  priority: 'high' | 'medium' | 'low';
}

export interface PhotoClue {
  id: string;
  title: string;
  timestamp: string;
  image: string;
  caption: string;
}

export interface GmailItem {
  id: string;
  from: string;
  subject: string;
  date: string;
  body: string;
}

export interface SafariData {
  history: string[];
  article: {
    title: string;
    author: string;
    body: string;
  };
}

export interface DeletedNoteItem {
  id: string;
  title: string;
  deletedAgo: string;
  body: string;
}

export interface VoiceMemoItem {
  id: string;
  title: string;
  duration: string;
  timestamp: string;
  rawTranscript: string;
  cleanTranscript: string;
}

export interface AppsData {
  calendar: { events: CalendarEvent[] };
  reminders: { items: ReminderItem[] };
  photos: PhotoClue[];
  gmail: GmailItem[];
  safari: SafariData | null;
  voiceMemos?: VoiceMemoItem[];
  notes: {
    unlocked: boolean;
    secretText: string | null;
    recentlyDeleted?: DeletedNoteItem[];
  };
}

export interface ActiveEnding {
  id: string;
  title: string;
  text: string;
}

export interface EndingCatalogItem {
  id: string;
  unlocked: boolean;
  title: string;
}

export interface GameStateSummary {
  unlockedPhone: boolean;
  act: number;
  time: string;
  battery: number;
  escapeStarted: boolean;
  ritualBoxOpen: boolean;
  act4Started: boolean;
  stats: Record<string, number>;
  flags: Record<string, boolean>;
  unlockedApps: string[];
  unreadThreads: string[];
  currentBgm: string | null;
  lastSfx: string | null;
  lastFx: string | null;
}

export interface GameView {
  meta: StoryMeta;
  characters: Record<string, CharacterMeta>;
  state: GameStateSummary;
  threads: ChatThread[];
  appsData: AppsData;
  activeEnding: ActiveEnding | null;
  endings: EndingCatalogItem[];
}

export interface PasscodeSubmitResult {
  ok: boolean;
  message: string;
  view: GameView;
}
