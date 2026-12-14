import type { SaveState } from "./engine";
import { type QuestId, type QuestStatus } from "./data";

export interface SaveFile {
  version: 1;
  savedAt: number;
  engine: SaveState;
  quests: Record<QuestId, QuestStatus>;
  inventory: string[];
}

export interface GameSettings {
  music: number;
  sfx: number;
  muted: boolean;
  reducedMotion: boolean;
  showHints: boolean;
}

const SAVE_KEY = "qinglan.save.v1";
const SETTINGS_KEY = "qinglan.settings.v1";

export const DEFAULT_SETTINGS: GameSettings = {
  music: 0.34,
  sfx: 0.5,
  muted: false,
  reducedMotion: false,
  showHints: true,
};

export const DEFAULT_QUESTS: Record<QuestId, QuestStatus> = {
  ledger: "inactive",
  bell: "inactive",
  wisps: "inactive",
};

export function loadGame(): SaveFile | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveFile;
    if (!parsed || parsed.version !== 1 || !parsed.engine) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeGame(save: Omit<SaveFile, "version" | "savedAt">): void {
  try {
    const file: SaveFile = { ...save, version: 1, savedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(file));
  } catch {
    /* storage may be unavailable in private browsing */
  }
}

export function clearGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function writeSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}
