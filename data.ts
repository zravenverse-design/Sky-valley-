export const WORLD = { width: 6400, height: 4800 };

export type LandmarkKind = "village" | "temple" | "ruins" | "lake" | "pass" | "grove";

export interface Landmark {
  id: string;
  name: string;
  hanzi: string;
  subtitle: string;
  kind: LandmarkKind;
  x: number;
  y: number;
  icon: string;
}

export const START = { x: 3190, y: 2480 };

export const LANDMARKS: Landmark[] = [
  {
    id: "wutong",
    name: "Wutong Village",
    hanzi: "梧桐",
    subtitle: "Where the lanterns never truly sleep",
    kind: "village",
    x: 3220,
    y: 2440,
    icon: "home",
  },
  {
    id: "bamboo",
    name: "Whispering Bamboo",
    hanzi: "低语竹林",
    subtitle: "A green sea that remembers every secret",
    kind: "grove",
    x: 2280,
    y: 1420,
    icon: "leaf",
  },
  {
    id: "monastery",
    name: "Cloudstep Monastery",
    hanzi: "云阶寺",
    subtitle: "Ten thousand stairs above the world",
    kind: "temple",
    x: 3520,
    y: 840,
    icon: "temple",
  },
  {
    id: "pass",
    name: "Crimson Leaf Pass",
    hanzi: "红叶关",
    subtitle: "The old road, and the old debts",
    kind: "pass",
    x: 5080,
    y: 1420,
    icon: "mountain",
  },
  {
    id: "ruins",
    name: "Broken Bell Ruins",
    hanzi: "残钟遗迹",
    subtitle: "A temple lost between two dynasties",
    kind: "ruins",
    x: 1450,
    y: 2140,
    icon: "landmark",
  },
  {
    id: "shrine",
    name: "Hollow Shrine",
    hanzi: "空祠",
    subtitle: "Prayers go in. Silence comes out",
    kind: "temple",
    x: 4820,
    y: 3060,
    icon: "shrine",
  },
  {
    id: "lake",
    name: "Mirror Lake",
    hanzi: "镜湖",
    subtitle: "A second sky, held perfectly still",
    kind: "lake",
    x: 1750,
    y: 3420,
    icon: "water",
  },
];

export interface Building {
  id: string;
  name?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone: "slate" | "moss" | "clay" | "gold";
  kind?: "house" | "hall" | "pavilion" | "shop" | "pagoda" | "gate";
}

export const BUILDINGS: Building[] = [
  { id: "archive", name: "Hall of Records", x: 3010, y: 2180, w: 250, h: 150, tone: "slate", kind: "hall" },
  { id: "teahouse", name: "Cloud & Cup", x: 3350, y: 2220, w: 210, h: 130, tone: "clay", kind: "shop" },
  { id: "healer", name: "Mei's Herb House", x: 3480, y: 2490, w: 180, h: 120, tone: "moss" },
  { id: "pavilion", name: "Pavilion of Small Hours", x: 3150, y: 2620, w: 135, h: 100, tone: "moss", kind: "pavilion" },
  { id: "house-a", x: 2880, y: 2380, w: 150, h: 110, tone: "clay" },
  { id: "house-b", x: 2870, y: 2590, w: 160, h: 115, tone: "slate" },
  { id: "house-c", x: 3440, y: 2690, w: 165, h: 112, tone: "clay" },
  { id: "house-d", x: 3600, y: 2380, w: 140, h: 100, tone: "slate" },
  { id: "house-e", x: 2980, y: 2730, w: 145, h: 100, tone: "moss" },
  { id: "market", name: "Morning Market", x: 3270, y: 2420, w: 110, h: 75, tone: "clay", kind: "shop" },
  { id: "pagoda", name: "Wutong Pagoda", x: 3720, y: 2740, w: 150, h: 150, tone: "gold", kind: "pagoda" },
  { id: "village-gate", x: 3540, y: 2820, w: 190, h: 50, tone: "slate", kind: "gate" },
  { id: "monastery-hall", name: "Hall of Still Water", x: 3400, y: 700, w: 290, h: 160, tone: "gold", kind: "hall" },
  { id: "monastery-gate", x: 3520, y: 1120, w: 215, h: 60, tone: "slate", kind: "gate" },
  { id: "ruins-wall-a", x: 1350, y: 2070, w: 130, h: 60, tone: "moss" },
  { id: "ruins-wall-b", x: 1530, y: 2230, w: 90, h: 58, tone: "moss" },
  { id: "shrine-hall", name: "The Hollow Shrine", x: 4710, y: 2920, w: 280, h: 160, tone: "slate", kind: "hall" },
  { id: "pass-gate", x: 5030, y: 1550, w: 220, h: 58, tone: "clay", kind: "gate" },
];

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  x: number;
  y: number;
  hanzi: string;
  portrait?: string;
  robe: string;
  accent: string;
  role: "scholar" | "healer" | "monk" | "elder" | "rival" | "merchant";
}

export const NPCS: NpcDef[] = [
  {
    id: "shen",
    name: "Shen the Archivist",
    title: "Keeper of the Hall of Records",
    x: 3135,
    y: 2390,
    hanzi: "沈",
    portrait: "/images/npc-shen.jpg",
    robe: "#53645b",
    accent: "#c5a565",
    role: "scholar",
  },
  {
    id: "mei",
    name: "Mei",
    title: "Herb-gatherer of Wutong",
    x: 3560,
    y: 2640,
    hanzi: "梅",
    portrait: "/images/npc-mei.jpg",
    robe: "#9aa88d",
    accent: "#e8dfc9",
    role: "healer",
  },
  {
    id: "yan",
    name: "Yan the Unbowed",
    title: "Blade of the Hollow Shrine",
    x: 4830,
    y: 3220,
    hanzi: "燕",
    portrait: "/images/npc-yan.jpg",
    robe: "#3d3638",
    accent: "#a84b36",
    role: "rival",
  },
  {
    id: "lian",
    name: "Elder Lian",
    title: "Keeper of small hours",
    x: 3240,
    y: 2660,
    hanzi: "莲",
    robe: "#767466",
    accent: "#c99363",
    role: "elder",
  },
  {
    id: "bo",
    name: "Bo",
    title: "Tea-carrier of the old road",
    x: 2770,
    y: 2825,
    hanzi: "波",
    robe: "#997b58",
    accent: "#e4d1a4",
    role: "merchant",
  },
  {
    id: "monk",
    name: "Wandering Monk Wu",
    title: "Listen to the mountain",
    x: 3530,
    y: 1180,
    hanzi: "悟",
    robe: "#8e8878",
    accent: "#c5b376",
    role: "monk",
  },
];

export interface EnemySpawn {
  id: string;
  kind: "bandit" | "wolf" | "boss";
  name: string;
  level: number;
  x: number;
  y: number;
  hp: number;
  radius: number;
  boss?: boolean;
}

export const ENEMIES: EnemySpawn[] = [
  { id: "bandit-1", kind: "bandit", name: "Roadside Bandit", level: 2, x: 1420, y: 2270, hp: 70, radius: 330 },
  { id: "bandit-2", kind: "bandit", name: "Roadside Bandit", level: 2, x: 1370, y: 2350, hp: 70, radius: 260 },
  { id: "wolf-1", kind: "wolf", name: "Bamboo Wolf", level: 2, x: 2380, y: 1650, hp: 56, radius: 340 },
  { id: "wolf-2", kind: "wolf", name: "Bamboo Wolf", level: 3, x: 2170, y: 1540, hp: 62, radius: 300 },
  { id: "wolf-3", kind: "wolf", name: "Gray Wolf", level: 3, x: 2520, y: 1290, hp: 66, radius: 260 },
  { id: "bandit-3", kind: "bandit", name: "Red Leaf Raider", level: 4, x: 4970, y: 1630, hp: 96, radius: 330 },
  { id: "bandit-4", kind: "bandit", name: "Red Leaf Raider", level: 4, x: 5130, y: 1560, hp: 96, radius: 300 },
  { id: "bandit-5", kind: "bandit", name: "Red Leaf Raider", level: 5, x: 5210, y: 1720, hp: 108, radius: 280 },
  { id: "bandit-6", kind: "bandit", name: "Shrine Thief", level: 5, x: 4560, y: 3010, hp: 100, radius: 300 },
  { id: "bandit-7", kind: "bandit", name: "Shrine Thief", level: 5, x: 5080, y: 3060, hp: 104, radius: 300 },
  { id: "yan-boss", kind: "boss", name: "Yan the Unbowed", level: 8, x: 4830, y: 3220, hp: 360, radius: 0, boss: true },
];

export interface WispDef {
  id: string;
  x: number;
  y: number;
  name: string;
}

export const WISPS: WispDef[] = [
  { id: "wisp-1", x: 2300, y: 1530, name: "Bamboo Wisp" },
  { id: "wisp-2", x: 2070, y: 1310, name: "Bamboo Wisp" },
  { id: "wisp-3", x: 1820, y: 3180, name: "Lake Wisp" },
  { id: "wisp-4", x: 1570, y: 3530, name: "Lake Wisp" },
  { id: "wisp-5", x: 3640, y: 980, name: "Mountain Wisp" },
  { id: "wisp-6", x: 1280, y: 1980, name: "Ruins Wisp" },
  { id: "wisp-7", x: 5210, y: 1180, name: "Pass Wisp" },
  { id: "wisp-8", x: 4400, y: 3120, name: "Shrine Wisp" },
];

export interface WaypointDef {
  id: string;
  name: string;
  x: number;
  y: number;
  landmarkId: string;
}

export const WAYPOINTS: WaypointDef[] = [
  { id: "wp-wutong", name: "Wutong Shrine Stone", x: 3275, y: 2560, landmarkId: "wutong" },
  { id: "wp-bamboo", name: "Bamboo Listening Stone", x: 2280, y: 1810, landmarkId: "bamboo" },
  { id: "wp-monastery", name: "Cloudstep Terrace", x: 3540, y: 1240, landmarkId: "monastery" },
  { id: "wp-pass", name: "Crimson Pass Marker", x: 5080, y: 1860, landmarkId: "pass" },
  { id: "wp-ruins", name: "Broken Bell Stone", x: 1580, y: 2280, landmarkId: "ruins" },
  { id: "wp-lake", name: "Mirror Lake Pier", x: 2050, y: 3700, landmarkId: "lake" },
  { id: "wp-shrine", name: "Hollow Shrine Stone", x: 4600, y: 3180, landmarkId: "shrine" },
];

export const LEDGER = { x: 1540, y: 2170, name: "The Lost Ledger" };

export const ROADS: { from: number[]; to: number[]; points: number[][] }[] = [
  {
    from: [3220, 2520],
    to: [3275, 2560],
    points: [
      [3220, 2520],
      [3200, 2620],
      [3275, 2560],
    ],
  },
  {
    from: [3120, 2580],
    to: [2770, 2825],
    points: [
      [3120, 2580],
      [3010, 2760],
      [2900, 2870],
      [2770, 2825],
    ],
  },
  {
    from: [2770, 2825],
    to: [1600, 2280],
    points: [
      [2770, 2825],
      [2550, 2900],
      [2320, 2680],
      [2020, 2510],
      [1700, 2320],
      [1600, 2280],
    ],
  },
  {
    from: [3220, 2520],
    to: [2280, 1810],
    points: [
      [3220, 2520],
      [3100, 2280],
      [2880, 2080],
      [2620, 1960],
      [2280, 1810],
    ],
  },
  {
    from: [3420, 2280],
    to: [3540, 1240],
    points: [
      [3420, 2280],
      [3520, 1990],
      [3440, 1700],
      [3620, 1440],
      [3540, 1240],
    ],
  },
  {
    from: [3600, 2780],
    to: [5080, 1860],
    points: [
      [3600, 2780],
      [3950, 2800],
      [4300, 2500],
      [4620, 2260],
      [4900, 2050],
      [5080, 1860],
    ],
  },
  {
    from: [3540, 1240],
    to: [5080, 1860],
    points: [
      [3540, 1240],
      [3910, 1180],
      [4300, 1350],
      [4700, 1590],
      [5080, 1860],
    ],
  },
  {
    from: [3600, 2780],
    to: [4650, 3680],
    points: [
      [3600, 2780],
      [3950, 3040],
      [4270, 3170],
      [4600, 3180],
    ],
  },
  {
    from: [3540, 1240],
    to: [2050, 3700],
    points: [
      [3540, 1240],
      [3350, 1600],
      [3000, 2100],
      [2600, 2600],
      [2250, 3040],
      [2050, 3700],
    ],
  },
];

export const RIVER = [
  [0, 1220],
  [560, 1520],
  [1120, 1940],
  [1690, 2320],
  [2260, 2540],
  [2790, 2620],
  [3290, 2890],
  [3860, 3120],
  [4460, 3320],
  [5080, 3630],
  [5760, 3790],
  [6400, 3940],
];

export const LAKE = { x: 1750, y: 3420, rx: 520, ry: 300 };

export type QuestId = "ledger" | "bell" | "wisps";
export type QuestStatus = "inactive" | "active" | "complete";

export interface QuestDef {
  id: QuestId;
  chapter: string;
  category: "Main Journey" | "Village Tale";
  title: string;
  hanzi: string;
  giver: string;
  summary: string;
  objectives: string[];
  reward: { xp: number; jade: number; item: string };
  distance: string;
}

export const QUEST_DEFS: Record<QuestId, QuestDef> = {
  ledger: {
    id: "ledger",
    chapter: "Chapter I",
    category: "Main Journey",
    title: "The Vanishing Ledger",
    hanzi: "失踪的簿册",
    giver: "Shen the Archivist",
    summary:
      "A ledger that records every oath sworn in Wutong has disappeared. Shen believes the thieves carried it west, toward the Broken Bell Ruins.",
    objectives: ["Search the Broken Bell Ruins", "Recover the stolen ledger", "Return the ledger to Shen"],
    reward: { xp: 320, jade: 120, item: "Seal of the Quiet Archive" },
    distance: "1.4 km west",
  },
  bell: {
    id: "bell",
    chapter: "Chapter I",
    category: "Main Journey",
    title: "A Bell Without Sound",
    hanzi: "无声之钟",
    giver: "Shen the Archivist",
    summary:
      "The ledger names Yan the Unbowed as the last keeper of the Hollow Shrine. Whatever broke the temple's great bell still waits beneath its eaves.",
    objectives: ["Travel to the Hollow Shrine", "Confront Yan the Unbowed", "Restore the shrine's wind bell"],
    reward: { xp: 600, jade: 240, item: "Hollow Bell Chime" },
    distance: "2.1 km southeast",
  },
  wisps: {
    id: "wisps",
    chapter: "Village Tale",
    category: "Village Tale",
    title: "Wisps of the Vale",
    hanzi: "山谷灵火",
    giver: "Mei",
    summary:
      "Mei gathers wind wisps to calm the mountain spirits. Three soft lights have drifted out toward the bamboo grove and the lake.",
    objectives: ["Gather wind wisps (0/3)", "Return to Mei"],
    reward: { xp: 220, jade: 75, item: "Pouch of Mountain Herbs" },
    distance: "Scattered nearby",
  },
};

export interface DialogueChoice {
  label: string;
  hint?: string;
  action?: string;
  next?: string;
}

export interface DialogueNode {
  speaker: string;
  title: string;
  portrait?: string;
  hanzi: string;
  text: string[];
  choices: DialogueChoice[];
  mood?: string;
}

export const ITEMS = {
  ledger: { name: "The Lost Ledger", hanzi: "簿册", description: "Oaths, debts, and quiet promises. The pages smell faintly of rain.", type: "Quest" },
  "Seal of the Quiet Archive": { name: "Seal of the Quiet Archive", hanzi: "静阁之印", description: "A small jade seal. Its touch makes a room feel older.", type: "Relic" },
  "Pouch of Mountain Herbs": { name: "Mountain Herb Pouch", hanzi: "山草药囊", description: "Restores 40 health when used. Mei's handwriting is on the label.", type: "Consumable" },
  "Hollow Bell Chime": { name: "Hollow Bell Chime", hanzi: "空钟", description: "It rings only when the wind changes direction.", type: "Relic" },
  "Windborne Manual": { name: "Windborne Manual", hanzi: "御风诀", description: "A tattered martial manual. Your Gale Step grows sharper.", type: "Skill Book" },
} as const;

export type ProgressFlags = {
  ledgerFound: boolean;
  wispsFound: number;
  bossDefeated: boolean;
  shrineRestored: boolean;
};

export function getDialogue(
  npcId: string,
  quests: Record<QuestId, QuestStatus>,
  flags: ProgressFlags
): DialogueNode {
  if (npcId === "shen") {
    if (quests.ledger === "complete" && quests.bell === "inactive") {
      return {
        speaker: "Shen",
        title: "Keeper of the Hall of Records",
        portrait: "/images/npc-shen.jpg",
        hanzi: "沈",
        mood: "uneasy",
        text: [
          "You returned the ledger. I had almost forgotten what a full night's sleep felt like.",
          "But one page was torn out. It names Yan — the hermit of the Hollow Shrine. He was once our finest bell-keeper.",
          "Go to him. Not with an accusation. Go with a question. And keep your blade close.",
        ],
        choices: [
          { label: "Show me the page.", action: "start-bell", hint: "Begin Chapter I: A Bell Without Sound" },
          { label: "I need a moment.", action: "close" },
        ],
      };
    }
    if (quests.ledger === "inactive") {
      return {
        speaker: "Shen",
        title: "Keeper of the Hall of Records",
        portrait: "/images/npc-shen.jpg",
        hanzi: "沈",
        mood: "troubled",
        text: [
          "You have the look of someone who has just arrived — and the footsteps of someone who will not stay.",
          "Good. Wutong needs a pair of restless feet. Our ledger has been taken from the archive. Every name, every debt, every protection promised to this village.",
          "A traveller saw red thread on the thief's sleeve. The old road west leads to the Broken Bell Ruins.",
        ],
        choices: [
          { label: "I'll bring it home.", action: "accept-ledger", hint: "Accept the main journey" },
          { label: "Tell me about Wutong.", next: "shen-lore" },
          { label: "Not today.", action: "close" },
        ],
      };
    }
    if (quests.ledger === "active" && flags.ledgerFound) {
      return {
        speaker: "Shen",
        title: "Keeper of the Hall of Records",
        portrait: "/images/npc-shen.jpg",
        hanzi: "沈",
        mood: "hopeful",
        text: [
          "You found it. I can smell the ruin's rain on the binding.",
          "But there is a tear at the back. A name has been lifted away.",
          "Bring it here. Let me see what the thieves did not want us to read.",
        ],
        choices: [
          { label: "Return the ledger.", action: "complete-ledger", hint: "Complete The Vanishing Ledger" },
          { label: "In a moment.", action: "close" },
        ],
      };
    }
    if (quests.ledger === "active") {
      return {
        speaker: "Shen",
        title: "Keeper of the Hall of Records",
        portrait: "/images/npc-shen.jpg",
        hanzi: "沈",
        mood: "waiting",
        text: [
          "The ruins are west of the village, beyond the tea road. Broken Bell still has a roof, though I would not trust it.",
          "If the ledger is not there, look for red thread. Thieves always leave a little of themselves behind.",
        ],
        choices: [
          { label: "I'll keep looking.", action: "close" },
          { label: "Who was the last keeper?", next: "shen-yan" },
        ],
      };
    }
    return {
      speaker: "Shen",
      title: "Keeper of the Hall of Records",
      portrait: "/images/npc-shen.jpg",
      hanzi: "沈",
      text: ["The archive is quiet today. The wind has taken all the good excuses."],
      choices: [{ label: "Peace, Shen.", action: "close" }],
    };
  }

  if (npcId === "mei") {
    if (quests.wisps === "active" && flags.wispsFound >= 3) {
      return {
        speaker: "Mei",
        title: "Herb-gatherer of Wutong",
        portrait: "/images/npc-mei.jpg",
        hanzi: "梅",
        text: [
          "Three lights! And they still remember the way home.",
          "Here, take this pouch. Mountain herbs, the good ones. Don't chew them like candy.",
        ],
        choices: [
          { label: "Give Mei the wisps.", action: "complete-wisps", hint: "Complete Wisps of the Vale" },
          { label: "Tell me what these are.", next: "mei-lore" },
        ],
      };
    }
    if (quests.wisps === "active") {
      const remaining = Math.max(0, 3 - flags.wispsFound);
      return {
        speaker: "Mei",
        title: "Herb-gatherer of Wutong",
        portrait: "/images/npc-mei.jpg",
        hanzi: "梅",
        text: [
          `You've gathered ${Math.min(flags.wispsFound, 3)}. ${remaining} still drifting.`,
          "They like old places — bamboo roots, a shrine's shadow, the edge of the lake. Follow the pale blue light.",
          "Here, let me look at those cuts first.",
        ],
        choices: [
          { label: "Thank you.", action: "heal", hint: "Restore your health" },
          { label: "I'll find the rest.", action: "close" },
        ],
      };
    }
    if (quests.wisps === "complete") {
      return {
        speaker: "Mei",
        title: "Herb-gatherer of Wutong",
        portrait: "/images/npc-mei.jpg",
        hanzi: "梅",
        text: ["The village breathes easier now. You can always come back for tea — or bandages."],
        choices: [
          { label: "Rest and recover.", action: "heal" },
          { label: "Thank you, Mei.", action: "close" },
        ],
      };
    }
    return {
      speaker: "Mei",
      title: "Herb-gatherer of Wutong",
      portrait: "/images/npc-mei.jpg",
      hanzi: "梅",
      mood: "concerned",
      text: [
        "You're the new face from the eastern road. Don't pretend otherwise — the whole village is whispering.",
        "Three wind wisps have drifted out of the valley. Without them, the mountain spirits grow very loud at night.",
        "Will you bring them back? I'll make it worth the walk.",
      ],
      choices: [
        { label: "I'll gather your wisps.", action: "accept-wisps", hint: "Begin Village Tale: Wisps of the Vale" },
        { label: "What are wind wisps?", next: "mei-lore" },
        { label: "Another time.", action: "close" },
      ],
    };
  }

  if (npcId === "yan") {
    if (quests.bell === "complete" || flags.bossDefeated) {
      return {
        speaker: "Yan",
        title: "The Unbowed",
        portrait: "/images/npc-yan.jpg",
        hanzi: "燕",
        mood: "quiet",
        text: [
          "You hit like a song I'd forgotten.",
          "The shrine was never empty. It only stopped listening. Ring the bell, little wind — I'll be here when the echoes come back.",
        ],
        choices: [{ label: "Rest now, Yan.", action: "close" }],
      };
    }
    if (quests.bell === "active") {
      return {
        speaker: "Yan",
        title: "The Unbowed",
        portrait: "/images/npc-yan.jpg",
        hanzi: "燕",
        mood: "cold",
        text: [
          "So Shen sent a child with a sword. The ledger is not a blade — but men have always found a way to bleed with paper.",
          "The bell broke the day they asked it to bless a war. I merely stopped pretending it still worked.",
          "If you want the truth, take it from my hands.",
        ],
        choices: [
          { label: "Draw your blade.", action: "duel", hint: "Begin duel with Yan" },
          { label: "Tell me about the bell.", next: "yan-lore" },
          { label: "I'm not ready.", action: "close" },
        ],
      };
    }
    return {
      speaker: "Yan",
      title: "The Unbowed",
      portrait: "/images/npc-yan.jpg",
      hanzi: "燕",
      mood: "cold",
      text: [
        "The shrine is closed. The road is closed. The sky, if I could manage it, would also be closed.",
        "If you have business here, take it up with the bell.",
      ],
      choices: [{ label: "Leave him be.", action: "close" }],
    };
  }

  if (npcId === "lian") {
    return {
      speaker: "Elder Lian",
      title: "Keeper of small hours",
      hanzi: "莲",
      text: [
        "Sit a while. The best view in Wutong is the one you stop walking long enough to notice.",
        "The young ones chase big names and bigger legends. I prefer a good pot of tea, and a story that knows when to end.",
      ],
      choices: [
        { label: "What is the Jianghu?", next: "lian-lore" },
        { label: "Thank you, Elder.", action: "close" },
      ],
    };
  }

  if (npcId === "bo") {
    return {
      speaker: "Bo",
      title: "Tea-carrier of the old road",
      hanzi: "波",
      mood: "wry",
      text: [
        "Tea? It's mostly water, but the water has seen things.",
        "I walk the pass twice a month. Since the raiders moved in, my tea has become very expensive and very fast.",
      ],
      choices: [
        { label: "Buy a cup. (-10 jade)", action: "tea", hint: "Restore health and qi" },
        { label: "What's at the pass?", next: "bo-lore" },
        { label: "Safe roads, Bo.", action: "close" },
      ],
    };
  }

  return {
    speaker: "Monk Wu",
    title: "Listen to the mountain",
    portrait: undefined,
    hanzi: "悟",
    text: [
      "A bell is not its metal. A sword is not its steel. You are not the sum of what you carry.",
      "When the storm comes, the bamboo bows. See how it is still standing?",
    ],
    choices: [
      { label: "What do you hear?", next: "monk-lore" },
      { label: "Peace, Master Wu.", action: "close" },
    ],
  };
}

export const LORE_NODES: Record<string, DialogueNode> = {
  "shen-lore": {
    speaker: "Shen",
    title: "Keeper of the Hall of Records",
    portrait: "/images/npc-shen.jpg",
    hanzi: "沈",
    text: [
      "Wutong sits where three winds meet. The northern wind brings pilgrims; the southern, merchants; the western, old soldiers who have forgotten which war they lost.",
      "We record every promise made under our wutong tree. That is what the ledger is: a village choosing to remember.",
    ],
    choices: [{ label: "Then I'll bring it back.", action: "accept-ledger" }, { label: "Enough for now.", action: "close" }],
  },
  "shen-yan": {
    speaker: "Shen",
    title: "Keeper of the Hall of Records",
    portrait: "/images/npc-shen.jpg",
    hanzi: "沈",
    text: [
      "Yan was our bell-keeper. The last true one. When the old magistrate asked the shrine to bless an execution, Yan broke the bell rather than the silence.",
      "They called it treason. I called it a very loud opinion. He has not come down the mountain since.",
    ],
    choices: [{ label: "I'll find the ledger first.", action: "close" }],
  },
  "mei-lore": {
    speaker: "Mei",
    title: "Herb-gatherer of Wutong",
    portrait: "/images/npc-mei.jpg",
    hanzi: "梅",
    text: [
      "Wind wisps are small pieces of attention. When a place is loved well, a little of that love rises into the air.",
      "The mountain spirits chase them because they are warm. We gather them to remind the spirits that the village still remembers them.",
    ],
    choices: [{ label: "I'll collect them.", action: "accept-wisps" }, { label: "Strange, but beautiful.", action: "close" }],
  },
  "yan-lore": {
    speaker: "Yan",
    title: "The Unbowed",
    portrait: "/images/npc-yan.jpg",
    hanzi: "燕",
    text: [
      "A good bell has one duty: tell the truth to the valley. Not the magistrate's truth. Not the temple's. Its own.",
      "The day they asked it to lie, I cut the rope. The silence afterward was the loudest thing I ever heard.",
    ],
    choices: [{ label: "Then let's wake it.", action: "duel" }, { label: "I need time.", action: "close" }],
  },
  "lian-lore": {
    speaker: "Elder Lian",
    title: "Keeper of small hours",
    hanzi: "莲",
    text: [
      "The Jianghu is not a place. It is the space between a debt and a promise, and everyone is trying to cross it in the dark.",
      "Tomorrow, the mountain will still be here. But the tea, my friend, will not. Choose accordingly.",
    ],
    choices: [{ label: "Wise words.", action: "close" }],
  },
  "bo-lore": {
    speaker: "Bo",
    title: "Tea-carrier of the old road",
    hanzi: "波",
    text: [
      "The Red Leaf Raiders took the pass. They say their old captain wants passage north before winter.",
      "If you go, take the high path. The river is prettier, but the river does not care whether you can swim.",
    ],
    choices: [{ label: "I'll be careful.", action: "close" }],
  },
  "monk-lore": {
    speaker: "Monk Wu",
    title: "Listen to the mountain",
    hanzi: "悟",
    text: [
      "I hear wind in the eaves, snow learning to fall, and a traveller who has not yet decided whether to be brave or tired.",
      "From up here, those are the same thing.",
    ],
    choices: [{ label: "Peace, Master Wu.", action: "close" }],
  },
};
