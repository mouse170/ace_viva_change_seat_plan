export interface HomeMatchSchedule {
  id: string;
  weekLabel: string;
  themeTitle: string;
  themeSubtitle: string;
  date: string;
  dayOfWeek: string;
  time: string;
  opponent: string;
  venue: string;
  attendingMemberIds: string[];
  highlightNote: string;
  hasStationMap?: boolean;
  instagramPostUrl?: string;
}

export type AceZoneId = 'A' | 'B' | 'C';

export interface SetStationArrangement {
  setKey: 'set1_4' | 'set2_5' | 'set3';
  setLabel: string;
  setShortLabel: string;
  initial: Record<AceZoneId, string[]>;
  after10Points: Record<AceZoneId, string[]>;
}

export interface MatchStationSchedule {
  matchId: string;
  dateLabel: string;
  dayLabel: string;
  opponent: string;
  themeName: string;
  postUrl: string;
  mcAndLeaderIds: string[];
  sets: SetStationArrangement[];
}

/**
 * 2026–2027 賽季 臺中連莊上半季官方主場班表（依據官方 IG @ace_viva_official 貼文 DejflnTkvTp 與 DfWqRcjmcbO）
 */
export const HOME_SCHEDULE: HomeMatchSchedule[] = [
  {
    id: '2026-10-31',
    weekLabel: 'OPENING WEEK · 主場開幕戰 DAY 1',
    themeTitle: 'HOME GAME OPENING SHOW 開幕主題週',
    themeSubtitle: 'ACE VIVA 連莊女孩全體 18 位成員（16 位隊員 + 2 位 MC）全員到齊',
    date: '2026.10.31',
    dayOfWeek: '週六 SAT',
    time: '14:30',
    opponent: '開幕戰主場賽事',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'yuri',
      'mamai',
      'avawu',
      'shenxuan',
      'chayounghyun',
      'leejuhee',
      'jungheejung',
      'yipei',
      'ann',
      'ella',
      'yixuan',
      'nicole',
      'sinping',
      'xuanxuan',
      'peichen',
      'weiwei',
      'mega',
      'yuan',
    ],
    highlightNote: '10/31 開幕首戰 ACE VIVA 全員集結登場，韓籍三本柱與全體台灣成員首度全員合體',
    instagramPostUrl: 'https://www.instagram.com/p/DejflnTkvTp/',
  },
  {
    id: '2026-11-01',
    weekLabel: 'OPENING WEEK · 主場開幕戰 DAY 2',
    themeTitle: 'HOME GAME OPENING SHOW 開幕主題週',
    themeSubtitle: 'ACE VIVA 連莊女孩全體 18 位成員連兩日全員應援',
    date: '2026.11.01',
    dayOfWeek: '週日 SUN',
    time: '14:30',
    opponent: '開幕週主場賽事',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'yuri',
      'mamai',
      'avawu',
      'shenxuan',
      'chayounghyun',
      'leejuhee',
      'jungheejung',
      'yipei',
      'ann',
      'ella',
      'yixuan',
      'nicole',
      'sinping',
      'xuanxuan',
      'peichen',
      'weiwei',
      'mega',
      'yuan',
    ],
    highlightNote: '11/01 開幕週第二天全體 18 位成員到齊應援',
    instagramPostUrl: 'https://www.instagram.com/p/DejflnTkvTp/',
  },
  {
    id: '2026-11-07',
    weekLabel: 'THIS WEEK · 本週主場主題日 DAY 1',
    themeTitle: 'Old! MY CAR 我的 90 年代',
    themeSubtitle: '2F ACE 集氣區 A、B、C 三區輪流應援（每局結束與單局破 10 分交換站位）',
    date: '2026.11.07',
    dayOfWeek: '週六 SAT',
    time: '17:00',
    opponent: '台鋼天鷹',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'yuri',
      'mamai',
      'shenxuan',
      'chayounghyun',
      'jungheejung',
      'yipei',
      'ann',
      'ella',
      'yixuan',
      'nicole',
      'yuan',
    ],
    highlightNote: '已公布 2F ACE 集氣區 A/B/C 區 1–23 號座位對應站位表（可於上方座位查詢器即時互動檢視）',
    hasStationMap: true,
    instagramPostUrl: 'https://www.instagram.com/p/DfWqRcjmcbO/',
  },
  {
    id: '2026-11-08',
    weekLabel: 'THIS WEEK · 本週主場主題日 DAY 2',
    themeTitle: 'Old! MY CAR 我的 90 年代',
    themeSubtitle: '2F ACE 集氣區 A、B、C 三區輪流應援（每局結束與單局破 10 分交換站位）',
    date: '2026.11.08',
    dayOfWeek: '週日 SUN',
    time: '17:00',
    opponent: '臺北伊斯特',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'yuri',
      'mamai',
      'shenxuan',
      'chayounghyun',
      'jungheejung',
      'ann',
      'ella',
      'yixuan',
      'nicole',
      'xuanxuan',
      'yuan',
    ],
    highlightNote: '已公布 2F ACE 集氣區 A/B/C 區 1–23 號座位對應站位表（可於上方座位查詢器即時互動檢視）',
    hasStationMap: true,
    instagramPostUrl: 'https://www.instagram.com/p/DfWqRcjmcbO/',
  },
  {
    id: '2026-11-21',
    weekLabel: 'THEME WEEK 03 · 11 月主題週 DAY 1',
    themeTitle: '致青春・創造WIN',
    themeSubtitle: 'MC 巫苡萱（#111）與 9 位女孩 2F ACE 集氣區輪換應援',
    date: '2026.11.21',
    dayOfWeek: '週六 SAT',
    time: '14:30',
    opponent: '主場例行賽',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'avawu',
      'jungheejung',
      'yuan',
      'yipei',
      'mega',
      'sinping',
      'weiwei',
      'xuanxuan',
      'yixuan',
      'ann',
    ],
    highlightNote: '已公布 2F ACE 集氣區 A/B/C 區座位對應站位表（四場站位驚喜加碼）',
    hasStationMap: true,
    instagramPostUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
  },
  {
    id: '2026-11-22',
    weekLabel: 'THEME WEEK 03 · 11 月主題週 DAY 2',
    themeTitle: '致青春・創造WIN',
    themeSubtitle: 'MC 巫苡萱（#111）與 9 位女孩 2F ACE 集氣區輪換應援',
    date: '2026.11.22',
    dayOfWeek: '週日 SUN',
    time: '14:30',
    opponent: '主場例行賽',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'avawu',
      'jungheejung',
      'yuan',
      'yipei',
      'mega',
      'sinping',
      'weiwei',
      'xuanxuan',
      'yixuan',
      'ann',
    ],
    highlightNote: '已公布 2F ACE 集氣區 A/B/C 區座位對應站位表（四場站位驚喜加碼）',
    hasStationMap: true,
    instagramPostUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
  },
  {
    id: '2026-12-12',
    weekLabel: 'THEME WEEK 04 · 聖誕主題週 DAY 1',
    themeTitle: 'HOME FOR CHRISTMAS',
    themeSubtitle: '車榮玹（#21）、應援團長馬妹（#41）與 MC 心璇（#25）聖誕主場派對',
    date: '2026.12.12',
    dayOfWeek: '週六 SAT',
    time: '14:30',
    opponent: '主場例行賽',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'shenxuan',
      'mamai',
      'chayounghyun',
      'leejuhee',
      'mega',
      'sinping',
      'nicole',
      'peichen',
      'yipei',
      'weiwei',
      'ella',
    ],
    highlightNote: '已公布 2F ACE 集氣區聖誕站位表（車榮玹領銜聖誕主場）',
    hasStationMap: true,
    instagramPostUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
  },
  {
    id: '2026-12-13',
    weekLabel: 'THEME WEEK 04 · 聖誕主題週 DAY 2',
    themeTitle: 'HOME FOR CHRISTMAS',
    themeSubtitle: '隊長 Yuri（#6）與李珠熙（#20）、車榮玹（#21）全員壓軸應援',
    date: '2026.12.13',
    dayOfWeek: '週日 SUN',
    time: '14:30',
    opponent: '主場例行賽',
    venue: '臺中市國立臺灣體育運動大學體育館',
    attendingMemberIds: [
      'yuri',
      'mamai',
      'shenxuan',
      'chayounghyun',
      'leejuhee',
      'mega',
      'sinping',
      'nicole',
      'peichen',
      'yipei',
      'weiwei',
      'ella',
    ],
    highlightNote: '已公布 2F ACE 集氣區站位表（李珠熙歸隊，單區 4 人陣容登場）',
    hasStationMap: true,
    instagramPostUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
  },
];

/**
 * 本週（11/7、11/8）官方公告之 2F ACE 集氣區（A、B、C 區，每區 23 個座位）女孩站位與輪換表
 * 資料來源：https://www.instagram.com/p/DfWqRcjmcbO/
 */
export const STATION_ROTATION_SCHEDULES: MatchStationSchedule[] = [
  {
    matchId: '2026-11-07',
    dateLabel: '11/07 (六) 17:00',
    dayLabel: '11/7 週六場',
    opponent: '台鋼天鷹',
    themeName: 'Old! MY CAR 我的 90 年代',
    postUrl: 'https://www.instagram.com/p/DfWqRcjmcbO/',
    mcAndLeaderIds: ['shenxuan', 'mamai'],
    sets: [
      {
        setKey: 'set1_4',
        setLabel: '第一局 & 第四局',
        setShortLabel: '第 1、4 局',
        initial: {
          A: ['jungheejung', 'yipei', 'ella'],
          B: ['yuri', 'nicole', 'ann'],
          C: ['chayounghyun', 'yuan', 'yixuan'],
        },
        after10Points: {
          A: ['ella', 'jungheejung', 'yipei'],
          B: ['ann', 'yuri', 'nicole'],
          C: ['yixuan', 'chayounghyun', 'yuan'],
        },
      },
      {
        setKey: 'set2_5',
        setLabel: '第二局 & 第五局',
        setShortLabel: '第 2、5 局',
        initial: {
          A: ['yixuan', 'chayounghyun', 'yuan'],
          B: ['ella', 'jungheejung', 'yipei'],
          C: ['ann', 'yuri', 'nicole'],
        },
        after10Points: {
          A: ['yuan', 'yixuan', 'chayounghyun'],
          B: ['yipei', 'ella', 'jungheejung'],
          C: ['nicole', 'ann', 'yuri'],
        },
      },
      {
        setKey: 'set3',
        setLabel: '第三局',
        setShortLabel: '第 3 局',
        initial: {
          A: ['nicole', 'ann', 'yuri'],
          B: ['yuan', 'yixuan', 'chayounghyun'],
          C: ['yipei', 'ella', 'jungheejung'],
        },
        after10Points: {
          A: ['yuri', 'nicole', 'ann'],
          B: ['chayounghyun', 'yuan', 'yixuan'],
          C: ['jungheejung', 'yipei', 'ella'],
        },
      },
    ],
  },
  {
    matchId: '2026-11-08',
    dateLabel: '11/08 (日) 17:00',
    dayLabel: '11/8 週日場',
    opponent: '臺北伊斯特',
    themeName: 'Old! MY CAR 我的 90 年代',
    postUrl: 'https://www.instagram.com/p/DfWqRcjmcbO/',
    mcAndLeaderIds: ['shenxuan', 'mamai'],
    sets: [
      {
        setKey: 'set1_4',
        setLabel: '第一局 & 第四局',
        setShortLabel: '第 1、4 局',
        initial: {
          A: ['yixuan', 'xuanxuan', 'chayounghyun'],
          B: ['yuan', 'ella', 'yuri'],
          C: ['ann', 'nicole', 'jungheejung'],
        },
        after10Points: {
          A: ['chayounghyun', 'yixuan', 'xuanxuan'],
          B: ['yuri', 'yuan', 'ella'],
          C: ['jungheejung', 'ann', 'nicole'],
        },
      },
      {
        setKey: 'set2_5',
        setLabel: '第二局 & 第五局',
        setShortLabel: '第 2、5 局',
        initial: {
          A: ['jungheejung', 'ann', 'nicole'],
          B: ['chayounghyun', 'yixuan', 'xuanxuan'],
          C: ['yuri', 'yuan', 'ella'],
        },
        after10Points: {
          A: ['nicole', 'jungheejung', 'ann'],
          B: ['xuanxuan', 'chayounghyun', 'yixuan'],
          C: ['ella', 'yuri', 'yuan'],
        },
      },
      {
        setKey: 'set3',
        setLabel: '第三局',
        setShortLabel: '第 3 局',
        initial: {
          A: ['ella', 'yuri', 'yuan'],
          B: ['nicole', 'jungheejung', 'ann'],
          C: ['xuanxuan', 'chayounghyun', 'yixuan'],
        },
        after10Points: {
          A: ['yuan', 'ella', 'yuri'],
          B: ['ann', 'nicole', 'jungheejung'],
          C: ['yixuan', 'xuanxuan', 'chayounghyun'],
        },
      },
    ],
  },
  {
    matchId: '2026-11-21',
    dateLabel: '11/21 (六) 14:30',
    dayLabel: '11/21 週六場',
    opponent: '主場例行賽',
    themeName: '致青春・創造WIN',
    postUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
    mcAndLeaderIds: ['avawu'],
    sets: [
      {
        setKey: 'set1_4',
        setLabel: '第一局 & 第四局',
        setShortLabel: '第 1、4 局',
        initial: {
          A: ['weiwei', 'mega', 'jungheejung'],
          B: ['yixuan', 'sinping', 'ann'],
          C: ['yuan', 'xuanxuan', 'yipei'],
        },
        after10Points: {
          A: ['jungheejung', 'weiwei', 'mega'],
          B: ['ann', 'yixuan', 'sinping'],
          C: ['yipei', 'yuan', 'xuanxuan'],
        },
      },
      {
        setKey: 'set2_5',
        setLabel: '第二局 & 第五局',
        setShortLabel: '第 2、5 局',
        initial: {
          A: ['yipei', 'yuan', 'xuanxuan'],
          B: ['jungheejung', 'weiwei', 'mega'],
          C: ['ann', 'yixuan', 'sinping'],
        },
        after10Points: {
          A: ['xuanxuan', 'yipei', 'yuan'],
          B: ['mega', 'jungheejung', 'weiwei'],
          C: ['sinping', 'ann', 'yixuan'],
        },
      },
      {
        setKey: 'set3',
        setLabel: '第三局',
        setShortLabel: '第 3 局',
        initial: {
          A: ['sinping', 'ann', 'yixuan'],
          B: ['xuanxuan', 'yipei', 'yuan'],
          C: ['mega', 'jungheejung', 'weiwei'],
        },
        after10Points: {
          A: ['yixuan', 'sinping', 'ann'],
          B: ['yuan', 'xuanxuan', 'yipei'],
          C: ['weiwei', 'mega', 'jungheejung'],
        },
      },
    ],
  },
  {
    matchId: '2026-11-22',
    dateLabel: '11/22 (日) 14:30',
    dayLabel: '11/22 週日場',
    opponent: '主場例行賽',
    themeName: '致青春・創造WIN',
    postUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
    mcAndLeaderIds: ['avawu'],
    sets: [
      {
        setKey: 'set1_4',
        setLabel: '第一局 & 第四局',
        setShortLabel: '第 1、4 局',
        initial: {
          A: ['ann', 'xuanxuan', 'mega'],
          B: ['jungheejung', 'yixuan', 'yuan'],
          C: ['sinping', 'weiwei', 'yipei'],
        },
        after10Points: {
          A: ['mega', 'ann', 'xuanxuan'],
          B: ['yuan', 'jungheejung', 'yixuan'],
          C: ['yipei', 'sinping', 'weiwei'],
        },
      },
      {
        setKey: 'set2_5',
        setLabel: '第二局 & 第五局',
        setShortLabel: '第 2、5 局',
        initial: {
          A: ['yipei', 'sinping', 'weiwei'],
          B: ['mega', 'ann', 'xuanxuan'],
          C: ['yuan', 'jungheejung', 'yixuan'],
        },
        after10Points: {
          A: ['weiwei', 'yipei', 'sinping'],
          B: ['xuanxuan', 'mega', 'ann'],
          C: ['yixuan', 'yuan', 'jungheejung'],
        },
      },
      {
        setKey: 'set3',
        setLabel: '第三局',
        setShortLabel: '第 3 局',
        initial: {
          A: ['yixuan', 'yuan', 'jungheejung'],
          B: ['weiwei', 'yipei', 'sinping'],
          C: ['xuanxuan', 'mega', 'ann'],
        },
        after10Points: {
          A: ['jungheejung', 'yixuan', 'yuan'],
          B: ['sinping', 'weiwei', 'yipei'],
          C: ['ann', 'xuanxuan', 'mega'],
        },
      },
    ],
  },
  {
    matchId: '2026-12-12',
    dateLabel: '12/12 (六) 14:30',
    dayLabel: '12/12 週六場',
    opponent: '主場例行賽',
    themeName: 'HOME FOR CHRISTMAS',
    postUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
    mcAndLeaderIds: ['shenxuan', 'mamai'],
    sets: [
      {
        setKey: 'set1_4',
        setLabel: '第一局 & 第四局',
        setShortLabel: '第 1、4 局',
        initial: {
          A: ['nicole', 'sinping', 'mega'],
          B: ['ella', 'leejuhee', 'weiwei'],
          C: ['chayounghyun', 'yipei', 'peichen'],
        },
        after10Points: {
          A: ['mega', 'nicole', 'sinping'],
          B: ['weiwei', 'ella', 'leejuhee'],
          C: ['peichen', 'chayounghyun', 'yipei'],
        },
      },
      {
        setKey: 'set2_5',
        setLabel: '第二局 & 第五局',
        setShortLabel: '第 2、5 局',
        initial: {
          A: ['peichen', 'chayounghyun', 'yipei'],
          B: ['mega', 'nicole', 'sinping'],
          C: ['weiwei', 'ella', 'leejuhee'],
        },
        after10Points: {
          A: ['yipei', 'peichen', 'chayounghyun'],
          B: ['sinping', 'mega', 'nicole'],
          C: ['leejuhee', 'weiwei', 'ella'],
        },
      },
      {
        setKey: 'set3',
        setLabel: '第三局',
        setShortLabel: '第 3 局',
        initial: {
          A: ['leejuhee', 'weiwei', 'ella'],
          B: ['yipei', 'peichen', 'chayounghyun'],
          C: ['sinping', 'mega', 'nicole'],
        },
        after10Points: {
          A: ['ella', 'leejuhee', 'weiwei'],
          B: ['chayounghyun', 'yipei', 'peichen'],
          C: ['nicole', 'sinping', 'mega'],
        },
      },
    ],
  },
  {
    matchId: '2026-12-13',
    dateLabel: '12/13 (日) 14:30',
    dayLabel: '12/13 週日場',
    opponent: '主場例行賽',
    themeName: 'HOME FOR CHRISTMAS',
    postUrl: 'https://www.instagram.com/p/DfwBSIEkoPR/',
    mcAndLeaderIds: ['shenxuan', 'mamai'],
    sets: [
      {
        setKey: 'set1_4',
        setLabel: '第一局 & 第四局',
        setShortLabel: '第 1、4 局',
        initial: {
          A: ['chayounghyun', 'weiwei', 'mega'],
          B: ['yuri', 'peichen', 'ella', 'sinping'],
          C: ['leejuhee', 'yipei', 'nicole'],
        },
        after10Points: {
          A: ['mega', 'chayounghyun', 'weiwei'],
          B: ['sinping', 'yuri', 'peichen', 'ella'],
          C: ['nicole', 'leejuhee', 'yipei'],
        },
      },
      {
        setKey: 'set2_5',
        setLabel: '第二局 & 第五局',
        setShortLabel: '第 2、5 局',
        initial: {
          A: ['nicole', 'leejuhee', 'yipei'],
          B: ['mega', 'chayounghyun', 'weiwei'],
          C: ['sinping', 'yuri', 'peichen', 'ella'],
        },
        after10Points: {
          A: ['yipei', 'nicole', 'leejuhee'],
          B: ['weiwei', 'mega', 'chayounghyun'],
          C: ['ella', 'sinping', 'yuri', 'peichen'],
        },
      },
      {
        setKey: 'set3',
        setLabel: '第三局',
        setShortLabel: '第 3 局',
        initial: {
          A: ['ella', 'sinping', 'yuri', 'peichen'],
          B: ['yipei', 'nicole', 'leejuhee'],
          C: ['weiwei', 'mega', 'chayounghyun'],
        },
        after10Points: {
          A: ['peichen', 'ella', 'sinping', 'yuri'],
          B: ['leejuhee', 'yipei', 'nicole'],
          C: ['chayounghyun', 'weiwei', 'mega'],
        },
      },
    ],
  },
];

/**
 * 根據每區 1–24 號座位編號，計算正前方對應之女孩站位索引（0: 左位、1: 中位、2: 右位）與視角描述
 */
export function getSeatPositionMapping(seatNumber: number): {
  slotIndex: 0 | 1 | 2;
  slotName: '左位（站位 1）' | '中位（站位 2）' | '右位（站位 3）';
  seatRangeLabel: string;
  viewAngleNote: string;
  adjacentSlotIndex?: 0 | 1 | 2;
} {
  if (seatNumber <= 8) {
    return {
      slotIndex: 0,
      slotName: '左位（站位 1）',
      seatRangeLabel: '1–8 號席位區段',
      viewAngleNote:
        seatNumber >= 7
          ? `第 ${seatNumber} 號位於左位與中位交界處，正對「左位」女孩，同時享有極佳的「中位」女孩近距離斜角視野`
          : seatNumber >= 4 && seatNumber <= 5
            ? `第 ${seatNumber} 號為本區「左位（站位 1）」黃金正中央直線對焦席`
            : `第 ${seatNumber} 號正對本區「左位（站位 1）」應援女孩`,
      adjacentSlotIndex: seatNumber >= 7 ? 1 : undefined,
    };
  }
  if (seatNumber <= 16) {
    return {
      slotIndex: 1,
      slotName: '中位（站位 2）',
      seatRangeLabel: '9–16 號席位區段',
      viewAngleNote:
        seatNumber === 12 || seatNumber === 13
          ? `第 ${seatNumber} 號為本區 24 席之「核心正中心 C 位」，正對「中位（站位 2）」女孩且左右視野對稱`
          : seatNumber === 9
            ? '第 9 號正對「中位（站位 2）」女孩，同時緊鄰「左位（站位 1）」女孩'
            : seatNumber === 16
              ? '第 16 號正對「中位（站位 2）」女孩，同時緊鄰「右位（站位 3）」女孩'
              : `第 ${seatNumber} 號正對本區核心「中位（站位 2）」應援女孩`,
      adjacentSlotIndex: seatNumber === 9 ? 0 : seatNumber === 16 ? 2 : undefined,
    };
  }
  return {
    slotIndex: 2,
    slotName: '右位（站位 3）',
    seatRangeLabel: '17–24 號席位區段',
    viewAngleNote:
      seatNumber <= 18
        ? `第 ${seatNumber} 號位於中位與右位交界處，正對「右位」女孩，同時享有極佳的「中位」女孩近距離斜角視野`
        : seatNumber >= 20 && seatNumber <= 21
          ? `第 ${seatNumber} 號為本區「右位（站位 3）」黃金正中央直線對焦席`
          : `第 ${seatNumber} 號正對本區「右位（站位 3）」應援女孩`,
    adjacentSlotIndex: seatNumber <= 18 ? 1 : undefined,
  };
}

export interface CrossZoneAdjacentOption {
  adjacentZone: AceZoneId;
  adjacentSeatRange: [number, number];
  adjacentCoreSeat: number;
  boundaryName: string;
  label: string;
  reason: string;
}

export interface GirlSetZoneRecommendation {
  setKey: 'set1_4' | 'set2_5' | 'set3';
  setLabel: string;
  setShortLabel: string;
  priorityBadge: string;
  priorityReason: string;
  zone: AceZoneId;
  initialSlotIndex: 0 | 1 | 2;
  initialSlotLabel: string;
  initialSeatRange: [number, number];
  initialCoreSeats: string;
  after10SlotIndex: 0 | 1 | 2;
  after10SlotLabel: string;
  after10SeatRange: [number, number];
  after10CoreSeats: string;
  sweetSpotRange: [number, number];
  sweetSpotLabel: string;
  sweetSpotReason: string;
  crossZoneOption: CrossZoneAdjacentOption | null;
}

export interface CrossZoneGoldenInterval {
  id: 'AB' | 'BC';
  junctionTitle: string;
  boundaryTag: string;
  leftZone: AceZoneId;
  leftSeatRange: [number, number];
  leftBestSeat: number;
  rightZone: AceZoneId;
  rightSeatRange: [number, number];
  rightBestSeat: number;
  combinedRangeLabel: string;
  bestSingleSeatLabel: string;
  bestSingleZone: AceZoneId;
  bestSingleSeat: number;
  coveredSetsLabel: string;
  coveredPhasesCount: number;
  summaryReason: string;
  score: number;
}

const SLOT_META: Record<
  0 | 1 | 2,
  { label: string; range: [number, number]; core: string }
> = {
  0: { label: '觀眾右側（IG 左位 1–8 號）', range: [1, 8], core: '4–5 號' },
  1: { label: '觀眾中央（IG 中位 9–16 號）', range: [9, 16], core: '12–13 號' },
  2: { label: '觀眾左側（IG 右位 17–24 號）', range: [17, 24], core: '20–21 號' },
};

const SLOT_META_4: Record<
  0 | 1 | 2 | 3,
  { label: string; range: [number, number]; core: string }
> = {
  0: { label: '觀眾右側（4 人左位 1–6 號）', range: [1, 6], core: '3–4 號' },
  1: { label: '觀眾中右（4 人中左 7–12 號）', range: [7, 12], core: '9–10 號' },
  2: { label: '觀眾中左（4 人中右 13–18 號）', range: [13, 18], core: '15–16 號' },
  3: { label: '觀眾左側（4 人右位 19–24 號）', range: [19, 24], core: '21–22 號' },
};

export function getZoneSlotIndexForSeat(
  seatNumber: number,
  totalSlots: number
): number {
  if (totalSlots === 4) {
    if (seatNumber <= 6) return 0;
    if (seatNumber <= 12) return 1;
    if (seatNumber <= 18) return 2;
    return 3;
  }
  return getSeatPositionMapping(seatNumber).slotIndex;
}

export function getSlotMeta(
  slotIndex: number,
  totalSlots: number = 3
): { label: string; range: [number, number]; core: string } {
  if (totalSlots === 4) {
    const idx = Math.max(0, Math.min(3, slotIndex)) as 0 | 1 | 2 | 3;
    return SLOT_META_4[idx];
  }
  const idx = Math.max(0, Math.min(2, slotIndex)) as 0 | 1 | 2;
  return SLOT_META[idx];
}

function computeSweetSpot(
  initSlot: 0 | 1 | 2,
  after10Slot: 0 | 1 | 2
): { range: [number, number]; label: string; reason: string } {
  // 1-8 號 (觀眾右手邊) -> 9-15 號 (觀眾正中央)
  if (initSlot === 0 && after10Slot === 1) {
    return {
      range: [6, 13],
      label: '6 號 – 13 號（黃金交界 7–11 號）',
      reason:
        '觀眾面向球場視角：開局（0–10 分）站你右手邊（1–8 號）、破 10 分後決勝長時段移至正中央（9–15 號）；選擇 6–13 號可整局免大幅轉頭全程直視。',
    };
  }
  // 9-15 號 (觀眾正中央) -> 16-23 號 (觀眾左手邊)
  if (initSlot === 1 && after10Slot === 2) {
    return {
      range: [12, 19],
      label: '12 號 – 19 號（黃金交界 14–17 號）',
      reason:
        '觀眾面向球場視角：開局（0–10 分）站正中央（9–15 號）、破 10 分後決勝長時段移至你左手邊（16–23 號）；選擇 12–19 號可同時兼顧中央與左翼兩段視野。',
    };
  }
  // 16-23 號 (觀眾左手邊) -> 1-8 號 (觀眾右手邊)
  return {
    range: [1, 8],
    label: '1 號 – 8 號（決勝期 C 位 4–5 號）或 16–23 號',
    reason:
      '觀眾面向球場視角：開局（0–10 分）站你左手邊（16–23 號），主隊破 10 分後（11–25 分，佔單局 60% 以上時間）移至你右手邊（1–8 號）；首推 1–8 號鎖定局末關鍵應援，或選 16–23 號鎖定開局。',
  };
}

function computeCrossZoneAdjacentOption(
  zone: AceZoneId,
  initSlot: 0 | 1 | 2,
  after10Slot: 0 | 1 | 2
): CrossZoneAdjacentOption | null {
  const touchesSmallNumEdge = initSlot === 0 || after10Slot === 0; // 1–8 號（觀眾右手邊）
  const touchesLargeNumEdge = initSlot === 2 || after10Slot === 2; // 16–23 號（觀眾左手邊）

  if (zone === 'A' && touchesLargeNumEdge) {
    const isAfter10Large = after10Slot === 2;
    return {
      adjacentZone: 'B',
      adjacentSeatRange: [1, 7],
      adjacentCoreSeat: 2,
      boundaryName: '觀眾視角：左手邊 B1 ◀ 緊鄰 ▶ 右手邊 A23',
      label: '跨區可坐（往左手邊緊鄰）：B 區 1–7 號（距 A 區 16–23 號僅 5–11 席）',
      reason: isAfter10Large
        ? '觀眾面向球場時，A 區左翼（16–23 號）往左緊鄰 B 區 1 號；坐 B 區 1–7 號往右前方看同樣在 12 席最佳拍攝範圍內，還能直接兼顧她在 B 區的局數。'
        : '觀眾面向球場時，開局她站 A 區左翼（16–23 號）緊鄰左手邊 B 區 1 號；坐 B 區 1–7 號可跨區斜拍並兼顧她在 B 區的應援局數。',
    };
  }

  if (zone === 'B' && touchesSmallNumEdge && !touchesLargeNumEdge) {
    const isAfter10Small = after10Slot === 0;
    return {
      adjacentZone: 'A',
      adjacentSeatRange: [17, 23],
      adjacentCoreSeat: 22,
      boundaryName: '觀眾視角：左手邊 B1 ◀ 緊鄰 ▶ 右手邊 A23',
      label: '跨區可坐（往右手邊緊鄰）：A 區 17–23 號（距 B 區 1–8 號僅 5–11 席）',
      reason: isAfter10Small
        ? '觀眾面向球場時，B 區右翼（1–8 號）往右緊鄰 A 區 23 號；坐 A 區 17–23 號往左前方看同樣在 12 席最佳拍攝範圍內，還能直接兼顧她在 A 區的局數。'
        : '觀眾面向球場時，開局她站 B 區右翼（1–8 號）緊鄰右手邊 A 區 23 號；坐 A 區 17–23 號可跨區拍攝並兼顧她在 A 區的應援局數。',
    };
  }

  if (zone === 'B' && touchesLargeNumEdge && !touchesSmallNumEdge) {
    const isAfter10Large = after10Slot === 2;
    return {
      adjacentZone: 'C',
      adjacentSeatRange: [1, 7],
      adjacentCoreSeat: 2,
      boundaryName: '觀眾視角：左手邊 C1 ◀ 緊鄰 ▶ 右手邊 B23',
      label: '跨區可坐（往左手邊緊鄰）：C 區 1–7 號（距 B 區 16–23 號僅 5–11 席）',
      reason: isAfter10Large
        ? '觀眾面向球場時，B 區左翼（16–23 號）往左緊鄰 C 區 1 號；坐 C 區 1–7 號往右前方看同樣在 12 席最佳拍攝範圍內，還能直接兼顧她在 C 區的局數。'
        : '觀眾面向球場時，開局她站 B 區左翼（16–23 號）緊鄰左手邊 C 區 1 號；坐 C 區 1–7 號可跨區拍攝並兼顧她在 C 區的應援局數。',
    };
  }

  if (zone === 'B' && touchesSmallNumEdge && touchesLargeNumEdge) {
    // 16-23 (0-10) -> 1-8 (>10)
    return {
      adjacentZone: 'A',
      adjacentSeatRange: [17, 23],
      adjacentCoreSeat: 22,
      boundaryName: '觀眾視角：左手邊 C1 ↔ B 區 ↔ 右手邊 A23',
      label: '跨區可坐：右手邊 A 區 17–23 號（鎖定破 10 分 B 區 1–8 號）或左手邊 C 區 1–7 號',
      reason:
        '觀眾面向球場時，破 10 分主力段站 B 區右翼（1–8 號），緊鄰右手邊 A 區 17–23 號；開局站 B 區左翼（16–23 號），緊鄰左手邊 C 區 1–7 號。',
    };
  }

  if (zone === 'C' && touchesSmallNumEdge) {
    const isAfter10Small = after10Slot === 0;
    return {
      adjacentZone: 'B',
      adjacentSeatRange: [17, 23],
      adjacentCoreSeat: 22,
      boundaryName: '觀眾視角：左手邊 C1 ◀ 緊鄰 ▶ 右手邊 B23',
      label: '跨區可坐（往右手邊緊鄰）：B 區 17–23 號（距 C 區 1–8 號僅 5–11 席）',
      reason: isAfter10Small
        ? '觀眾面向球場時，C 區右翼（1–8 號）往右緊鄰 B 區 23 號；坐 B 區 17–23 號往左前方看同樣在 12 席最佳拍攝範圍內，還能直接兼顧她在 B 區的局數。'
        : '觀眾面向球場時，開局她站 C 區右翼（1–8 號）緊鄰右手邊 B 區 23 號；坐 B 區 17–23 號可跨區拍攝並兼顧她在 B 區的應援局數。',
    };
  }

  return null;
}

/**
 * 依據指定場次與女孩 ID，計算該女孩在整場比賽各局之區域、站位與最佳推薦座位區間（含跨區鄰接推薦）
 */
export function getGirlSeatRecommendations(
  matchSchedule: MatchStationSchedule,
  memberId: string
): GirlSetZoneRecommendation[] {
  const results: GirlSetZoneRecommendation[] = [];
  const zones: AceZoneId[] = ['A', 'B', 'C'];

  for (const s of matchSchedule.sets) {
    let foundZone: AceZoneId | null = null;
    let initSlot: 0 | 1 | 2 = 0;
    let after10Slot: 0 | 1 | 2 = 0;

    for (const z of zones) {
      const iIdx = s.initial[z].indexOf(memberId);
      const aIdx = s.after10Points[z].indexOf(memberId);
      if (iIdx !== -1 && aIdx !== -1) {
        foundZone = z;
        initSlot = iIdx as 0 | 1 | 2;
        after10Slot = aIdx as 0 | 1 | 2;
        break;
      }
    }

    if (!foundZone) continue;

    const initMeta = SLOT_META[initSlot];
    const afterMeta = SLOT_META[after10Slot];
    const sweet = computeSweetSpot(initSlot, after10Slot);
    const crossZoneOption = computeCrossZoneAdjacentOption(
      foundZone,
      initSlot,
      after10Slot
    );

    const priorityBadge =
      s.setKey === 'set1_4'
        ? '★ 首選主戰區（第 1、4 局雙局覆蓋）'
        : s.setKey === 'set2_5'
          ? '◆ 次選推薦區（第 2、5 局覆蓋）'
          : '● 第三局必打區（第 3 局保證登場）';

    const priorityReason =
      s.setKey === 'set1_4'
        ? '第 1 局必打，且若賽事進入第 4 局將再次回到本區應援，為整場比賽出現局數最高的首選區域。'
        : s.setKey === 'set2_5'
          ? '第 2 局必打，若賽事進入決勝第 5 局亦會回到本區應援。'
          : '排球每場至少進行 3 局，第 3 局保證於本區登場應援。';

    results.push({
      setKey: s.setKey,
      setLabel: s.setLabel,
      setShortLabel: s.setShortLabel,
      priorityBadge,
      priorityReason,
      zone: foundZone,
      initialSlotIndex: initSlot,
      initialSlotLabel: initMeta.label,
      initialSeatRange: initMeta.range,
      initialCoreSeats: initMeta.core,
      after10SlotIndex: after10Slot,
      after10SlotLabel: afterMeta.label,
      after10SeatRange: afterMeta.range,
      after10CoreSeats: afterMeta.core,
      sweetSpotRange: sweet.range,
      sweetSpotLabel: sweet.label,
      sweetSpotReason: sweet.reason,
      crossZoneOption,
    });
  }

  return results;
}

export const PROXIMITY_SEAT_THRESHOLD = 8;

export interface PhaseDistanceDetail {
  girlZone: AceZoneId;
  girlSlotIndex: number;
  girlSlotLabel: string;
  girlSeatRange: [number, number];
  girlCoreSeat: number;
  girlCoreSeatLabel: string;
  zoneDiff: number;
  isSameZone: boolean;
  isDirectFront: boolean;
  isExactCore: boolean;
  isWithin12Seats: boolean;
  isConnectedBoundary: boolean;
  boundaryConnectionLabel: string | null;
  seatsToDirectRange: number;
  seatsToCoreCenter: number;
  signedSeatOffset: number;
  globalSeatDistance: number;
  directionText: string;
  headlineDistanceText: string;
  detailDescription: string;
  proximityPercent: number;
  statusLevel: 'direct_core' | 'direct_range' | 'same_zone_near' | 'same_zone_far' | 'cross_zone';
}

export interface SetGirlDistanceComparison {
  setKey: 'set1_4' | 'set2_5' | 'set3';
  setLabel: string;
  setShortLabel: string;
  initial: PhaseDistanceDetail;
  after10: PhaseDistanceDetail;
}

const ZONE_INDEX: Record<AceZoneId, number> = { A: 0, B: 1, C: 2 };

export const SEATS_PER_ZONE = 24;
export const ZONE_STAIR_GAP_SEATS = 1.2;
export const ZONE_PHYSICAL_STRIDE = SEATS_PER_ZONE + ZONE_STAIR_GAP_SEATS; // 25.2
export const MAX_PHYSICAL_SEAT_COORD =
  2 * ZONE_PHYSICAL_STRIDE + SEATS_PER_ZONE; // 74.4

export function toPhysicalSeatCoord(zone: AceZoneId, seat: number): number {
  const clampedSeat = Math.max(1, Math.min(SEATS_PER_ZONE, seat));
  return ZONE_INDEX[zone] * ZONE_PHYSICAL_STRIDE + clampedSeat;
}

export const SLOT_CORE_SEAT: Record<0 | 1 | 2, { center: number; minCore: number; maxCore: number; label: string }> = {
  0: { center: 5, minCore: 4, maxCore: 5, label: '4–5 號' },
  1: { center: 12, minCore: 12, maxCore: 13, label: '12–13 號' },
  2: { center: 20, minCore: 20, maxCore: 21, label: '20–21 號' },
};

export const SLOT_CORE_SEAT_4: Record<0 | 1 | 2 | 3, { center: number; minCore: number; maxCore: number; label: string }> = {
  0: { center: 3, minCore: 3, maxCore: 4, label: '3–4 號' },
  1: { center: 9, minCore: 9, maxCore: 10, label: '9–10 號' },
  2: { center: 15, minCore: 15, maxCore: 16, label: '15–16 號' },
  3: { center: 21, minCore: 21, maxCore: 22, label: '21–22 號' },
};

export function getSlotCoreMeta(slotIndex: number, totalSlots: number = 3) {
  if (totalSlots === 4) {
    const idx = Math.max(0, Math.min(3, slotIndex)) as 0 | 1 | 2 | 3;
    return SLOT_CORE_SEAT_4[idx];
  }
  const idx = Math.max(0, Math.min(2, slotIndex)) as 0 | 1 | 2;
  return SLOT_CORE_SEAT[idx];
}

export function computePhaseDistance(
  userZone: AceZoneId,
  userSeat: number,
  girlZone: AceZoneId,
  girlSlotIndex: number,
  totalSlots: number = 3
): PhaseDistanceDetail {
  const uZ = ZONE_INDEX[userZone];
  const gZ = ZONE_INDEX[girlZone];
  const zoneDiff = Math.abs(gZ - uZ);
  const isSameZone = zoneDiff === 0;

  const slotMeta = getSlotMeta(girlSlotIndex, totalSlots);
  const coreMeta = getSlotCoreMeta(girlSlotIndex, totalSlots);
  const [rangeStart, rangeEnd] = slotMeta.range;

  // 連續物理座位座標：每區 24 席，A↔B 與 B↔C 中間各間隔 1.2 席樓梯（A: 1..24, B: 26.2..49.2, C: 51.4..74.4）
  const userGlobalSeat = toPhysicalSeatCoord(userZone, userSeat);
  const girlGlobalCoreSeat = toPhysicalSeatCoord(girlZone, coreMeta.center);
  const girlGlobalCoreMin = toPhysicalSeatCoord(girlZone, coreMeta.minCore);
  const girlGlobalCoreMax = toPhysicalSeatCoord(girlZone, coreMeta.maxCore);
  const girlGlobalRangeStart = toPhysicalSeatCoord(girlZone, rangeStart);
  const girlGlobalRangeEnd = toPhysicalSeatCoord(girlZone, rangeEnd);

  const globalSeatDistance = Math.round(Math.abs(girlGlobalCoreSeat - userGlobalSeat));

  let rawSeatsToDirectRange = 0;
  if (userGlobalSeat < girlGlobalRangeStart) {
    rawSeatsToDirectRange = girlGlobalRangeStart - userGlobalSeat;
  } else if (userGlobalSeat > girlGlobalRangeEnd) {
    rawSeatsToDirectRange = userGlobalSeat - girlGlobalRangeEnd;
  }
  const seatsToDirectRange = Math.round(rawSeatsToDirectRange);

  let rawSeatsToCore = 0;
  let signedDirection = 0;
  if (userGlobalSeat >= girlGlobalCoreMin && userGlobalSeat <= girlGlobalCoreMax) {
    rawSeatsToCore = 0;
    signedDirection = 0;
  } else if (userGlobalSeat < girlGlobalCoreMin) {
    // 女孩位於較大號或往 C 區方向：當觀眾坐在座位面向球場時，大號／C 區側為觀眾的「左手邊（左前方）」
    rawSeatsToCore = girlGlobalCoreMin - userGlobalSeat;
    signedDirection = -1;
  } else {
    // 女孩位於較小號或往 A 區方向：當觀眾坐在座位面向球場時，小號／A 區側為觀眾的「右手邊（右前方）」
    rawSeatsToCore = userGlobalSeat - girlGlobalCoreMax;
    signedDirection = 1;
  }
  const seatsToCoreCenter = Math.round(rawSeatsToCore);
  const signedSeatOffset = signedDirection * seatsToCoreCenter;

  const isDirectFront = isSameZone && userSeat >= rangeStart && userSeat <= rangeEnd;
  const isExactCore = isSameZone && seatsToCoreCenter === 0;
  const isWithin12Seats = rawSeatsToCore <= PROXIMITY_SEAT_THRESHOLD;
  const isConnectedBoundary = !isSameZone && isWithin12Seats;

  let boundaryConnectionLabel: string | null = null;
  if (isConnectedBoundary) {
    if (userZone === 'A' && girlZone === 'B') {
      boundaryConnectionLabel = 'A 區大號與 B 區小號相連';
    } else if (userZone === 'B' && girlZone === 'A') {
      boundaryConnectionLabel = 'B 區小號與 A 區大號相連';
    } else if (userZone === 'B' && girlZone === 'C') {
      boundaryConnectionLabel = 'B 區大號與 C 區小號相連';
    } else if (userZone === 'C' && girlZone === 'B') {
      boundaryConnectionLabel = 'C 區小號與 B 區大號相連';
    }
  }

  const deltaGlobal = girlGlobalCoreSeat - userGlobalSeat;
  const dirShort = deltaGlobal > 0 ? '往左前' : '往右前';
  let directionText = '正前方直視';
  if (!isDirectFront) {
    if (isSameZone) {
      directionText = `${dirShort}約 ${seatsToCoreCenter} 席`;
    } else if (isConnectedBoundary) {
      directionText = `跨區相連 · ${dirShort}約 ${seatsToCoreCenter} 席`;
    } else {
      directionText = `${dirShort} ${girlZone} 區`;
    }
  }

  let headlineDistanceText = '';
  let detailDescription = '';
  let proximityPercent = 50;
  let statusLevel: PhaseDistanceDetail['statusLevel'] = 'cross_zone';

  if (isExactCore) {
    statusLevel = 'direct_core';
    proximityPercent = 100;
    headlineDistanceText = '正對 C 位（相距 0 席）';
    detailDescription = `就在你正前方 ${girlZone} 區${slotMeta.label}核心席（${coreMeta.label}）。`;
  } else if (isDirectFront) {
    statusLevel = 'direct_range';
    proximityPercent = Math.max(88, 98 - seatsToCoreCenter * 3);
    headlineDistanceText = `正前方視角內（距中心 ${seatsToCoreCenter} 席）`;
    detailDescription = `位於你正前方 ${girlZone} 區${slotMeta.label}（${rangeStart}–${rangeEnd} 號），距中心僅 ${seatsToCoreCenter} 席。`;
  } else if (isWithin12Seats && isSameZone) {
    statusLevel = 'same_zone_near';
    proximityPercent = Math.max(70, 92 - seatsToCoreCenter * 2);
    headlineDistanceText = `同區接近中 · 相距 ${seatsToCoreCenter} 席`;
    detailDescription = `位於同區${slotMeta.label}（${rangeStart}–${rangeEnd} 號），從你的座位${dirShort}約 ${seatsToCoreCenter} 席（差 ${seatsToDirectRange} 席進正對區）。`;
  } else if (isConnectedBoundary) {
    statusLevel = 'same_zone_near';
    proximityPercent = Math.max(68, 90 - seatsToCoreCenter * 2);
    headlineDistanceText = `跨區相連接近中 · 相距 ${seatsToCoreCenter} 席`;
    detailDescription = `${boundaryConnectionLabel}，位於鄰接之 ${girlZone} 區${slotMeta.label}（${rangeStart}–${rangeEnd} 號），從你的座位${dirShort}僅相距 ${seatsToCoreCenter} 席（差 ${seatsToDirectRange} 席進正對區）。`;
  } else if (isSameZone) {
    statusLevel = 'same_zone_far';
    proximityPercent = 40;
    headlineDistanceText = `相距 ${seatsToCoreCenter} 席（超過 12 席）`;
    detailDescription = `位於 ${girlZone} 區${slotMeta.label}，距離超過 12 個座位。`;
  } else {
    statusLevel = 'cross_zone';
    proximityPercent = 20;
    headlineDistanceText = `相距 ${seatsToCoreCenter} 席（超過 12 席）`;
    detailDescription = `位於 ${girlZone} 區${slotMeta.label}，距離超過 12 個座位。`;
  }

  return {
    girlZone,
    girlSlotIndex,
    girlSlotLabel: slotMeta.label,
    girlSeatRange: slotMeta.range,
    girlCoreSeat: coreMeta.center,
    girlCoreSeatLabel: coreMeta.label,
    zoneDiff,
    isSameZone,
    isDirectFront,
    isExactCore,
    isWithin12Seats,
    isConnectedBoundary,
    boundaryConnectionLabel,
    seatsToDirectRange,
    seatsToCoreCenter,
    signedSeatOffset,
    globalSeatDistance,
    directionText,
    headlineDistanceText,
    detailDescription,
    proximityPercent: Math.round(proximityPercent),
    statusLevel,
  };
}

/**
 * 計算使用者所選座位（userZone, userSeat）與指定主推女孩（girlId）在整場各局（開局 0–10 分、破 10 分後）之精確距離分析
 */
export function getFullMatchGirlDistanceSummary(
  matchSchedule: MatchStationSchedule,
  userZone: AceZoneId,
  userSeat: number,
  girlId: string
): SetGirlDistanceComparison[] {
  const zones: AceZoneId[] = ['A', 'B', 'C'];
  const comparisons: SetGirlDistanceComparison[] = [];

  for (const s of matchSchedule.sets) {
    let foundZone: AceZoneId | null = null;
    let initSlot: 0 | 1 | 2 = 0;
    let after10Slot: 0 | 1 | 2 = 0;

    for (const z of zones) {
      const iIdx = s.initial[z].indexOf(girlId);
      const aIdx = s.after10Points[z].indexOf(girlId);
      if (iIdx !== -1 && aIdx !== -1) {
        foundZone = z;
        initSlot = iIdx as 0 | 1 | 2;
        after10Slot = aIdx as 0 | 1 | 2;
        break;
      }
    }

    if (!foundZone) continue;

    comparisons.push({
      setKey: s.setKey,
      setLabel: s.setLabel,
      setShortLabel: s.setShortLabel,
      initial: computePhaseDistance(userZone, userSeat, foundZone, initSlot),
      after10: computePhaseDistance(userZone, userSeat, foundZone, after10Slot),
    });
  }

  return comparisons;
}

/**
 * 計算指定女孩在該場次的「跨區免換位黃金座位區間」（利用 A23↔B1 與 B23↔C1 連續看台特性，找出單一座位即可跨區覆蓋多局 12 席內好拍範圍的最佳位置區間）
 */
export function getCrossZoneGoldenIntervals(
  matchSchedule: MatchStationSchedule,
  girlId: string
): CrossZoneGoldenInterval[] {
  const recs = getGirlSeatRecommendations(matchSchedule, girlId);
  if (recs.length === 0) return [];

  const setWeightMap: Record<'set1_4' | 'set2_5' | 'set3', number> = {
    set1_4: 2.0,
    set2_5: 1.65,
    set3: 1.25,
  };

  const evaluateJunction = (
    id: 'AB' | 'BC',
    leftZone: AceZoneId,
    rightZone: AceZoneId
  ): CrossZoneGoldenInterval => {
    const leftSet = recs.find((r) => r.zone === leftZone);
    const rightSet = recs.find((r) => r.zone === rightZone);

    interface SeatEval {
      zone: AceZoneId;
      seat: number;
      score: number;
      coveredSets: string[];
      coveredPhases: number;
      coversBothZones: boolean;
    }

    const evalSeat = (zone: AceZoneId, seat: number): SeatEval => {
      const summary = getFullMatchGirlDistanceSummary(
        matchSchedule,
        zone,
        seat,
        girlId
      );
      let score = 0;
      let coveredPhases = 0;
      const coveredSetLabels: string[] = [];
      let coversLeft = false;
      let coversRight = false;

      for (const item of summary) {
        const w = setWeightMap[item.setKey];
        const initNear = item.initial.isWithin12Seats;
        const afterNear = item.after10.isWithin12Seats;

        if (initNear) {
          coveredPhases += 1;
          score +=
            w * 0.4 * Math.max(25, 100 - item.initial.seatsToCoreCenter * 5);
        }
        if (afterNear) {
          coveredPhases += 1;
          score +=
            w * 0.6 * Math.max(30, 100 - item.after10.seatsToCoreCenter * 5);
        }
        if (initNear || afterNear) {
          coveredSetLabels.push(item.setShortLabel);
          if (item.initial.girlZone === leftZone) coversLeft = true;
          if (item.initial.girlZone === rightZone) coversRight = true;
        }
      }

      const coversBothZones = coversLeft && coversRight;
      if (coversBothZones) {
        score += 65;
      }

      return {
        zone,
        seat,
        score,
        coveredSets: coveredSetLabels,
        coveredPhases,
        coversBothZones,
      };
    };

    const leftCandidates: SeatEval[] = [];
    for (let s = 17; s <= 24; s++) {
      leftCandidates.push(evalSeat(leftZone, s));
    }

    const rightCandidates: SeatEval[] = [];
    for (let s = 1; s <= 8; s++) {
      rightCandidates.push(evalSeat(rightZone, s));
    }

    const bestLeft = [...leftCandidates].sort((a, b) => b.score - a.score)[0];
    const bestRight = [...rightCandidates].sort((a, b) => b.score - a.score)[0];
    const overallBest =
      bestLeft.score >= bestRight.score ? bestLeft : bestRight;

    const goodLeftSeats = leftCandidates
      .filter((c) => c.coversBothZones || c.score >= bestLeft.score * 0.82)
      .map((c) => c.seat);
    const leftRange: [number, number] =
      goodLeftSeats.length > 0
        ? [Math.min(...goodLeftSeats), Math.max(...goodLeftSeats)]
        : [19, 24];

    const goodRightSeats = rightCandidates
      .filter((c) => c.coversBothZones || c.score >= bestRight.score * 0.82)
      .map((c) => c.seat);
    const rightRange: [number, number] =
      goodRightSeats.length > 0
        ? [Math.min(...goodRightSeats), Math.max(...goodRightSeats)]
        : [1, 6];

    const boundaryTag =
      id === 'AB'
        ? '觀眾視角：左 B1 ◀ ↔ ▶ 右 A24'
        : '觀眾視角：左 C1 ◀ ↔ ▶ 右 B24';
    const junctionTitle =
      id === 'AB'
        ? '觀眾視角：左側 B 區小號 ↔ 右側 A 區大號 跨區黃金區間'
        : '觀眾視角：左側 C 區小號 ↔ 右側 B 區大號 跨區黃金區間';

    // 依觀眾面向球場的左右手順序排列：左手邊為 rightZone (1–7 號)，右手邊為 leftZone (17–23 號)
    const combinedRangeLabel = `◀ 左側 ${rightZone} 區 ${rightRange[0]}–${rightRange[1]} 號 ↔ 右側 ${leftZone} 區 ${leftRange[0]}–${leftRange[1]} 號 ▶`;
    const bestSingleSeatLabel = `${overallBest.zone} 區 ${overallBest.seat} 號`;

    const coveredSetsLabel =
      overallBest.coveredSets.length > 0
        ? overallBest.coveredSets.join(' ＋ ')
        : `${rightSet?.setShortLabel ?? ''} ＋ ${leftSet?.setShortLabel ?? ''}`;

    const summaryReason = `觀眾面向球場時，左手邊「${rightZone} 區 1 號」與右手邊「${leftZone} 區 23 號」無縫相接；坐在此跨區交界區間可同時在 12 席最佳正面視角內捕捉她在左手邊 ${rightZone} 區（${rightSet?.setShortLabel ?? ''}）與右手邊 ${leftZone} 區（${leftSet?.setShortLabel ?? ''}）的應援畫面，整場免換位即可橫跨雙區拍攝！`;

    return {
      id,
      junctionTitle,
      boundaryTag,
      leftZone,
      leftSeatRange: leftRange,
      leftBestSeat: bestLeft.seat,
      rightZone,
      rightSeatRange: rightRange,
      rightBestSeat: bestRight.seat,
      combinedRangeLabel,
      bestSingleSeatLabel,
      bestSingleZone: overallBest.zone,
      bestSingleSeat: overallBest.seat,
      coveredSetsLabel,
      coveredPhasesCount: overallBest.coveredPhases,
      summaryReason,
      score: Math.round(overallBest.score),
    };
  };

  const ab = evaluateJunction('AB', 'A', 'B');
  const bc = evaluateJunction('BC', 'B', 'C');

  return [ab, bc].sort((a, b) => b.score - a.score);
}

export interface ThemeWeekGroup {
  weekId: string;
  weekShortLabel: string;
  themeTitle: string;
  dateRangeLabel: string;
  isCurrentWeek?: boolean;
  isExpired?: boolean;
  matches: HomeMatchSchedule[];
}

export type WeekMemberAttendanceType = 'both' | 'day1_only' | 'day2_only';

export interface MergedThemeWeekRoster {
  week: ThemeWeekGroup;
  day1Match: HomeMatchSchedule;
  day2Match?: HomeMatchSchedule;
  day1ShortDate: string;
  day2ShortDate: string;
  allMemberIds: string[];
  bothDaysMemberIds: string[];
  day1OnlyMemberIds: string[];
  day2OnlyMemberIds: string[];
  hasDayDifference: boolean;
  memberStatusMap: Record<string, WeekMemberAttendanceType>;
}

/**
 * 依主題週聚合主場賽事，支援過濾已過期主題日與同一週班表合併比對
 */
export const THEME_WEEKS: ThemeWeekGroup[] = [
  {
    weekId: 'week-2026-10-31',
    weekShortLabel: '10/31–11/01 開幕週',
    themeTitle: 'HOME GAME OPENING SHOW 開幕主題週',
    dateRangeLabel: '10/31 (六) – 11/01 (日)',
    isExpired: true,
    matches: HOME_SCHEDULE.filter(
      (m) => m.id === '2026-10-31' || m.id === '2026-11-01'
    ),
  },
  {
    weekId: 'week-2026-11-07',
    weekShortLabel: '11/07–11/08 復古週',
    themeTitle: 'Old! MY CAR 我的 90 年代',
    dateRangeLabel: '11/07 (六) – 11/08 (日)',
    isExpired: true,
    matches: HOME_SCHEDULE.filter(
      (m) => m.id === '2026-11-07' || m.id === '2026-11-08'
    ),
  },
  {
    weekId: 'week-2026-11-21',
    weekShortLabel: '11/21–11/22 致青春週',
    themeTitle: '致青春 創造 WIN',
    dateRangeLabel: '11/21 (六) – 11/22 (日)',
    isCurrentWeek: true,
    matches: HOME_SCHEDULE.filter(
      (m) => m.id === '2026-11-21' || m.id === '2026-11-22'
    ),
  },
  {
    weekId: 'week-2026-12-12',
    weekShortLabel: '12/12–12/13 聖誕週',
    themeTitle: 'HOME FOR CHRISTMAS 聖誕主題週',
    dateRangeLabel: '12/12 (六) – 12/13 (日)',
    matches: HOME_SCHEDULE.filter(
      (m) => m.id === '2026-12-12' || m.id === '2026-12-13'
    ),
  },
];

/**
 * 取得有效基準日期（YYYY-MM-DD），自動隱藏已經超過當週的主題週
 */
export function getActiveThemeWeeks(referenceDate?: Date): ThemeWeekGroup[] {
  const now = referenceDate ?? new Date();
  const localIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const active = THEME_WEEKS.filter((week) => {
    if (week.isExpired) return false;
    const lastMatch = week.matches[week.matches.length - 1];
    if (!lastMatch) return false;
    return lastMatch.id >= localIso;
  });

  if (active.length > 0) {
    return active;
  }

  // 若整個賽季皆已結束，至少保留最後一週以免畫面空白
  const nonExpired = THEME_WEEKS.filter((w) => !w.isExpired);
  return nonExpired.length > 0 ? nonExpired : [THEME_WEEKS[THEME_WEEKS.length - 1]];
}

export const ACTIVE_THEME_WEEKS: ThemeWeekGroup[] = getActiveThemeWeeks();

export const ACTIVE_HOME_SCHEDULE: HomeMatchSchedule[] = ACTIVE_THEME_WEEKS.flatMap(
  (week) => week.matches
);

/**
 * 依目前日期過濾出未超過當週之有效應援站位場次
 */
export function getActiveStationSchedules(
  referenceDate?: Date
): MatchStationSchedule[] {
  const activeMatchIds = new Set(
    getActiveThemeWeeks(referenceDate).flatMap((week) =>
      week.matches.map((m) => m.id)
    )
  );
  const filtered = STATION_ROTATION_SCHEDULES.filter((s) =>
    activeMatchIds.has(s.matchId)
  );
  return filtered.length > 0 ? filtered : [STATION_ROTATION_SCHEDULES[STATION_ROTATION_SCHEDULES.length - 1]];
}

export const ACTIVE_STATION_ROTATION_SCHEDULES: MatchStationSchedule[] =
  getActiveStationSchedules();

/**
 * 合併同一主題週之兩日班表，自動比對「兩日全勤」與「單日限定（週六限定 / 週日限定）」成員名單
 */
export function getMergedThemeWeekRoster(
  week: ThemeWeekGroup
): MergedThemeWeekRoster {
  const day1Match = week.matches[0];
  const day2Match = week.matches[1];

  const day1Ids = day1Match ? day1Match.attendingMemberIds : [];
  const day2Ids = day2Match ? day2Match.attendingMemberIds : day1Ids;

  const bothDaysMemberIds = day1Ids.filter((id) => day2Ids.includes(id));
  const day1OnlyMemberIds = day1Ids.filter((id) => !day2Ids.includes(id));
  const day2OnlyMemberIds = day2Ids.filter((id) => !day1Ids.includes(id));

  // 將單日異動成員與全勤成員整合，並建立狀態對照表
  const allMemberIds = [
    ...bothDaysMemberIds,
    ...day1OnlyMemberIds,
    ...day2OnlyMemberIds,
  ];

  const memberStatusMap: Record<string, WeekMemberAttendanceType> = {};
  for (const id of bothDaysMemberIds) {
    memberStatusMap[id] = 'both';
  }
  for (const id of day1OnlyMemberIds) {
    memberStatusMap[id] = 'day1_only';
  }
  for (const id of day2OnlyMemberIds) {
    memberStatusMap[id] = 'day2_only';
  }

  const day1ShortDate = day1Match
    ? day1Match.date.slice(5).replace('.', '/')
    : '';
  const day2ShortDate = day2Match
    ? day2Match.date.slice(5).replace('.', '/')
    : '';

  return {
    week,
    day1Match,
    day2Match,
    day1ShortDate,
    day2ShortDate,
    allMemberIds,
    bothDaysMemberIds,
    day1OnlyMemberIds,
    day2OnlyMemberIds,
    hasDayDifference:
      day1OnlyMemberIds.length > 0 || day2OnlyMemberIds.length > 0,
    memberStatusMap,
  };
}




