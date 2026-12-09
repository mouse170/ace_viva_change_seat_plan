import React, { Component, type ErrorInfo, useEffect, useMemo, useState } from 'react';
import {
  ACTIVE_STATION_ROTATION_SCHEDULES,
  type MatchStationSchedule,
} from './data/schedule';
import { TEAM_INFO } from './data/members';
import {
  type HeldSeat,
  type Participant,
  type SolverStrategy,
  type FullMatchPlanResult,
  parseSeatsInput,
  solveFullMatchPlan,
  buildLockedPresetPlan,
  getIndividualPlanItinerary,
  sanitizeParticipant,
} from './utils/seatPlannerEngine';
import {
  renderFullMatchPlanCard,
  renderIndividualPlanCard,
} from './utils/planCardCanvasRenderer';
import { SeatSelectorSection } from './components/SeatSelectorSection';
import { ParticipantsSection } from './components/ParticipantsSection';
import { PlanResultsSection } from './components/PlanResultsSection';
import { PlanCardModal } from './components/PlanCardModal';
import { ConfigStringModal } from './components/ConfigStringModal';
import { ArenaParallaxHero } from './components/ArenaParallaxHero';

const PER_MATCH_SAVES_STORAGE_KEY = 'ace_viva_per_match_saves_v4';
const MATCH_ID_STORAGE_KEY = 'ace_viva_selected_match_id_v4';

interface MatchPresetConfig {
  presetTitle: string;
  dayShortLabel: string;
  daySummary: string;
  presetImageUrl: string;
  seatsText: string;
  participants: Participant[];
  lockedSchedule: Record<string, (string | null)[]>;
  presetNotes: string[];
}

interface PerMatchLocalSave {
  heldSeats: HeldSeat[];
  participants: Participant[];
  strategy: SolverStrategy;
  allowMidSetSwap?: boolean;
  useLockedPreset: boolean;
  isCustomModified: boolean;
  updatedAt: string;
}

const PRESET_CONFIG_BY_MATCH: Record<string, MatchPresetConfig> = {
  '2026-12-12': {
    presetTitle: '12/12｜五局換位表（新版・翰翰加入／工具人空位）',
    dayShortLabel: '12/12 週六場',
    daySummary: '9 席 8 人 · 麥(咩嘎/依沛) · 翰翰(緊跟味味) · 車車站姐(緊跟車車) · 仲廷朋友(姵宸)',
    presetImageUrl: './images/presets/plan-2026-12-12.png',
    seatsText: 'A3-20, A3-24, A4-22, B3-12, B3-14, B3-17, C3-2, C3-4, C3-22',
    participants: [
      { id: 'p-1212-maikun', name: '麥坤', role: 'fan', targetGirlIds: ['mega', 'yipei'], priority: 1 },
      { id: 'p-1212-keith', name: 'Keith', role: 'fan', targetGirlIds: ['nicole', 'yipei', 'peichen'], priority: 2 },
      { id: 'p-1212-chu', name: 'Chu', role: 'fan', targetGirlIds: ['sinping', 'leejuhee'], priority: 3 },
      { id: 'p-1212-xiang', name: '翔翔', role: 'fan', targetGirlIds: ['sinping', 'peichen'], priority: 4 },
      { id: 'p-1212-ajie', name: '阿傑', role: 'fan', targetGirlIds: ['yipei', 'mega', 'weiwei'], priority: 5 },
      {
        id: 'p-1212-cheche',
        name: '車車站姐',
        role: 'fan',
        targetGirlIds: ['chayounghyun'],
        setExceptions: [
          { setKey: 'set1', fixedSeatKey: 'C3-4' },
          { setKey: 'set2', fixedSeatKey: 'A3-24' },
          { setKey: 'set3', fixedSeatKey: 'A3-24' },
          { setKey: 'set4', fixedSeatKey: 'C3-4' },
          { setKey: 'set5', fixedSeatKey: 'A3-24' },
        ],
        priority: 6,
      },
      { id: 'p-1212-hanhan', name: '翰翰', role: 'fan', targetGirlIds: ['weiwei'], priority: 7 },
      { id: 'p-1212-zhongting', name: '仲廷朋友', role: 'fan', targetGirlIds: ['peichen'], priority: 8 },
    ],
    lockedSchedule: {
      'A3-20': ['麥坤', '阿傑', '翰翰', '麥坤', '阿傑'],
      'A3-24': ['翔翔', '車車站姐', '車車站姐', '翔翔', '車車站姐'],
      'A4-22': ['仲廷朋友', '仲廷朋友', '阿傑', '仲廷朋友', '仲廷朋友'],
      'B3-12': ['Chu', '麥坤', null, 'Chu', '麥坤'],
      'B3-14': [null, 'Keith', 'Keith', null, 'Keith'],
      'B3-17': ['翰翰', '翔翔', '仲廷朋友', '翰翰', '翔翔'],
      'C3-2': ['Keith', '翰翰', '翔翔', 'Keith', '翰翰'],
      'C3-4': ['車車站姐', 'Chu', 'Chu', '車車站姐', 'Chu'],
      'C3-22': ['阿傑', null, '麥坤', '阿傑', null],
    },
    presetNotes: [
      '第 4 局沿用第 1 局；第 5 局沿用第 2 局（有進行才換位）。',
      '車車站姐僅第 1、4 局換 C3-4，其餘局坐 A3-24。',
      '工具人空位為無人使用的可調度座位（羅胖 C3-22 釋出池）。',
      '每局結束後換位；女孩 10 分換站時，座位不再更動。',
    ],
  },
  '2026-12-13': {
    presetTitle: '12/13｜五局換位指示圖（八人座位安排・YoYo 加入版）',
    dayShortLabel: '12/13 週日場',
    daySummary: '8 席 8 人 · 翰翰(味味/咩嘎/心平) · 麥(咩嘎/Nicole) · Chu(+Yuri) · 翔(緊跟心平) · YoYo/羅胖/夏亞',
    presetImageUrl: './images/presets/plan-2026-12-13.png',
    seatsText: 'A3-1, A3-18, A3-20, A4-22, B3-17, C3-2, C3-4, C3-8',
    participants: [
      { id: 'p-1213-hanhan', name: '翰翰', role: 'fan', targetGirlIds: ['weiwei', 'mega', 'sinping'], priority: 1 },
      { id: 'p-1213-maikun', name: '麥坤', role: 'fan', targetGirlIds: ['mega', 'nicole'], priority: 2 },
      { id: 'p-1213-chu', name: 'Chu', role: 'fan', targetGirlIds: ['sinping', 'leejuhee', 'yuri'], priority: 3 },
      { id: 'p-1213-keith', name: 'Keith', role: 'fan', targetGirlIds: ['nicole', 'yipei', 'peichen'], priority: 4 },
      {
        id: 'p-1213-xiaya',
        name: '夏亞',
        role: 'flex',
        targetGirlIds: ['weiwei'],
        setExceptions: [
          { setKey: 'set1', fixedSeatKey: 'B3-17' },
          { setKey: 'set2', fixedSeatKey: 'A4-22' },
          { setKey: 'set3', fixedSeatKey: 'A4-22' },
          { setKey: 'set4', fixedSeatKey: 'B3-17' },
          { setKey: 'set5', fixedSeatKey: 'A4-22' },
        ],
        priority: 5,
      },
      { id: 'p-1213-xiang', name: '翔翔', role: 'fan', targetGirlIds: ['sinping'], priority: 6 },
      { id: 'p-1213-yoyo', name: 'YoYo', role: 'fan', targetGirlIds: ['leejuhee'], priority: 7 },
      { id: 'p-1213-luopang', name: '羅胖', role: 'fan', targetGirlIds: ['chayounghyun', 'leejuhee'], priority: 8 },
    ],
    lockedSchedule: {
      'A3-1': ['羅胖', '麥坤', 'Keith', '羅胖', '麥坤'],
      'A3-18': ['翰翰', 'Keith', '翔翔', '翰翰', 'Keith'],
      'A3-20': ['麥坤', 'YoYo', 'Chu', '麥坤', 'YoYo'],
      'A4-22': ['翔翔', '夏亞', '夏亞', '翔翔', '夏亞'],
      'B3-17': ['夏亞', '羅胖', 'YoYo', '夏亞', '羅胖'],
      'C3-2': ['Chu', '翰翰', '麥坤', 'Chu', '翰翰'],
      'C3-4': ['Keith', '翔翔', '翰翰', 'Keith', '翔翔'],
      'C3-8': ['YoYo', 'Chu', '羅胖', 'YoYo', 'Chu'],
    },
    presetNotes: [
      '第 4 局沿用第 1 局；第 5 局沿用第 2 局（有進行才換位）。',
      '翔翔與夏亞第 1、4 局交換；夏亞其餘局坐 A4-22。',
      '每局結束後換位；女孩 10 分換站時，座位不再更動。',
    ],
  },
};

function createDefaultSaveForMatch(matchId: string): PerMatchLocalSave {
  const preset = PRESET_CONFIG_BY_MATCH[matchId] || PRESET_CONFIG_BY_MATCH['2026-12-12'];
  return {
    heldSeats: parseSeatsInput(preset.seatsText),
    participants: preset.participants.map((p) => ({
      ...p,
      targetGirlIds: [...p.targetGirlIds],
      setExceptions: p.setExceptions ? p.setExceptions.map((e) => ({ ...e })) : undefined,
      noMoveSetKeys: p.noMoveSetKeys ? [...p.noMoveSetKeys] : undefined,
    })),
    strategy: 'balanced',
    allowMidSetSwap: false,
    useLockedPreset: Boolean(PRESET_CONFIG_BY_MATCH[matchId]),
    isCustomModified: false,
    updatedAt: '',
  };
}

function loadAllPerMatchSaves(): Record<string, PerMatchLocalSave> {
  const initialMap: Record<string, PerMatchLocalSave> = {};
  ACTIVE_STATION_ROTATION_SCHEDULES.forEach((m) => {
    initialMap[m.matchId] = createDefaultSaveForMatch(m.matchId);
  });

  try {
    const raw = localStorage.getItem(PER_MATCH_SAVES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [mId, entry] of Object.entries<any>(parsed)) {
          if (entry && Array.isArray(entry.heldSeats) && Array.isArray(entry.participants)) {
            const isCustom = Boolean(entry.isCustomModified);
            if (!isCustom && PRESET_CONFIG_BY_MATCH[mId]) {
              // 未手動自訂之場次自動同步最新預設名單，同時保留使用者選取之模式
              const freshDefault = createDefaultSaveForMatch(mId);
              initialMap[mId] = {
                ...freshDefault,
                strategy:
                  entry.strategy === 'max_view' || entry.strategy === 'min_moves'
                    ? entry.strategy
                    : freshDefault.strategy,
                allowMidSetSwap: Boolean(entry.allowMidSetSwap),
                useLockedPreset: Boolean(entry.useLockedPreset),
              };
            } else {
              initialMap[mId] = {
                heldSeats: entry.heldSeats,
                participants: entry.participants.map((item: any, idx: number) =>
                  sanitizeParticipant(item, idx)
                ),
                strategy:
                  entry.strategy === 'max_view' || entry.strategy === 'min_moves'
                    ? entry.strategy
                    : 'balanced',
                allowMidSetSwap: Boolean(entry.allowMidSetSwap),
                useLockedPreset: Boolean(entry.useLockedPreset),
                isCustomModified: isCustom,
                updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : '',
              };
            }
          }
        }
      }
    }
  } catch {
    // ignore malformed local cache and fall back to defaults
  }

  return initialMap;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class RootErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('RootErrorBoundary caught error:', error, errorInfo);
  }

  handleResetStorage = () => {
    localStorage.removeItem(PER_MATCH_SAVES_STORAGE_KEY);
    localStorage.removeItem(MATCH_ID_STORAGE_KEY);
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4FAF8] p-4 text-[#212047]">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl ring-1 ring-red-100">
            <h2 className="text-lg font-black text-red-600">系統發生非預期錯誤</h2>
            <p className="mt-2 text-xs leading-relaxed text-[#212047]/70">
              偵測到本機快取格式衝突或資料解析異常。請點選下方按鈕清除暫存快取並重整，即可立即恢復正常運作。
            </p>
            {this.state.error && (
              <pre className="mt-3 max-h-32 overflow-auto rounded-xl bg-gray-50 p-2.5 text-[10px] text-gray-700">
                {this.state.error.message}
              </pre>
            )}
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={this.handleResetStorage}
                className="flex-1 rounded-xl bg-[#212047] py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#2b2a5c]"
              >
                重設快取並重整
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl border border-[#212047]/20 px-4 py-2.5 text-xs font-bold text-[#212047]"
              >
                重新整理
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const MainApp: React.FC = () => {
  // 1. 選取場次（自動過濾已超過當週的賽事）
  const [selectedMatchId, setSelectedMatchId] = useState<string>(() => {
    const saved = localStorage.getItem(MATCH_ID_STORAGE_KEY);
    if (saved && ACTIVE_STATION_ROTATION_SCHEDULES.some((m) => m.matchId === saved)) {
      return saved;
    }
    return ACTIVE_STATION_ROTATION_SCHEDULES[0]?.matchId || '2026-12-12';
  });

  // 2. 依不同日期獨立存檔於本機之狀態表（週六 12/12 與週日 12/13 完全分開保存，互不覆蓋）
  const [matchSaves, setMatchSaves] = useState<Record<string, PerMatchLocalSave>>(() =>
    loadAllPerMatchSaves()
  );

  // 取得目前選定日期之獨立存檔
  const currentMatchSave: PerMatchLocalSave =
    matchSaves[selectedMatchId] || createDefaultSaveForMatch(selectedMatchId);
  const { heldSeats, participants, strategy, useLockedPreset } = currentMatchSave;
  const allowMidSetSwap = Boolean(currentMatchSave.allowMidSetSwap);

  // 更新指定日期（預設目前日期）之本機獨立存檔
  const updateMatchSave = (
    matchId: string,
    updater: (prev: PerMatchLocalSave) => PerMatchLocalSave
  ) => {
    setMatchSaves((prevAll) => {
      const base = prevAll[matchId] || createDefaultSaveForMatch(matchId);
      const nextEntry = updater(base);
      return {
        ...prevAll,
        [matchId]: nextEntry,
      };
    });
  };

  // 自動同步全場次獨立存檔至本機 localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PER_MATCH_SAVES_STORAGE_KEY, JSON.stringify(matchSaves));
    } catch {
      // ignore storage quota errors
    }
  }, [matchSaves]);

  useEffect(() => {
    localStorage.setItem(MATCH_ID_STORAGE_KEY, selectedMatchId);
  }, [selectedMatchId]);

  const formatNowTime = () =>
    new Date().toLocaleTimeString('zh-TW', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

  // 4. 圖卡生成狀態與 Modal
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [generatedCardUrl, setGeneratedCardUrl] = useState<string | null>(null);
  const [isGeneratingCard, setIsGeneratingCard] = useState(false);
  const [cardModalConfig, setCardModalConfig] = useState<{
    title: string;
    fileNamePrefix: string;
  }>({
    title: '全隊排班換位表圖卡預覽',
    fileNamePrefix: 'ACE_VIVA_全隊排班表',
  });

  // 5. 啦啦隊介紹收納彈窗
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);

  // 6. 存檔字串管理與編輯彈窗
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  // 7. 頂部導覽列捲動狀態（首屏透明疊於 2.5D 場館舞台，捲動後切換乾淨霧面底色）
  const [isScrolled, setIsScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleApplyConfig = (newConfig: {
    matchId: string;
    heldSeats: HeldSeat[];
    participants: Participant[];
  }) => {
    setSelectedMatchId(newConfig.matchId);
    updateMatchSave(newConfig.matchId, (prev) => ({
      ...prev,
      heldSeats: newConfig.heldSeats,
      participants: newConfig.participants,
      useLockedPreset: false,
      isCustomModified: true,
      updatedAt: formatNowTime(),
    }));
  };

  // 使用者主動修改目前日期之座位 / 名單 / 策略，僅寫入當日本機存檔並自動改用即時演算法重算
  const handleUserSeatsChange = (seats: HeldSeat[]) => {
    updateMatchSave(selectedMatchId, (prev) => ({
      ...prev,
      heldSeats: seats,
      useLockedPreset: false,
      isCustomModified: true,
      updatedAt: formatNowTime(),
    }));
  };

  const handleUserParticipantsChange = (nextParticipants: Participant[]) => {
    updateMatchSave(selectedMatchId, (prev) => ({
      ...prev,
      participants: nextParticipants,
      useLockedPreset: false,
      isCustomModified: true,
      updatedAt: formatNowTime(),
    }));
  };

  const handleUserStrategyChange = (nextStrategy: SolverStrategy) => {
    updateMatchSave(selectedMatchId, (prev) => ({
      ...prev,
      strategy: nextStrategy,
      useLockedPreset: false,
      updatedAt: formatNowTime(),
    }));
  };

  const handleToggleMidSetSwap = (nextAllow: boolean) => {
    updateMatchSave(selectedMatchId, (prev) => ({
      ...prev,
      allowMidSetSwap: nextAllow,
      useLockedPreset: false,
      updatedAt: formatNowTime(),
    }));
  };

  // 切換場次時保留各自日期的本機獨立存檔（不再覆蓋另一天的設定）
  const handleSelectMatch = (nextMatchId: string) => {
    setSelectedMatchId(nextMatchId);
    setMatchSaves((prevAll) => {
      if (prevAll[nextMatchId]) return prevAll;
      return {
        ...prevAll,
        [nextMatchId]: createDefaultSaveForMatch(nextMatchId),
      };
    });
  };

  // 僅還原「目前選定日期」之預設座位、人員主推需求與附圖最終結果（不影響其他日期本機存檔）
  const handleRestoreCurrentMatchPreset = () => {
    const targetMatchId = ACTIVE_STATION_ROTATION_SCHEDULES.some(
      (m) => m.matchId === selectedMatchId
    )
      ? selectedMatchId
      : ACTIVE_STATION_ROTATION_SCHEDULES[0]?.matchId || '2026-12-12';
    setSelectedMatchId(targetMatchId);
    setMatchSaves((prevAll) => ({
      ...prevAll,
      [targetMatchId]: createDefaultSaveForMatch(targetMatchId),
    }));
  };

  // 目前場次資料
  const currentMatch: MatchStationSchedule = useMemo(() => {
    return (
      ACTIVE_STATION_ROTATION_SCHEDULES.find((m) => m.matchId === selectedMatchId) ||
      ACTIVE_STATION_ROTATION_SCHEDULES[0]
    );
  }, [selectedMatchId]);

  // 該場次出席女孩清單
  const attendingMemberIds = useMemo(() => {
    const set = new Set<string>();
    currentMatch.sets.forEach((s) => {
      (['A', 'B', 'C'] as const).forEach((z) => {
        s.initial[z].forEach((id) => set.add(id));
        s.after10Points[z].forEach((id) => set.add(id));
      });
    });
    return Array.from(set);
  }, [currentMatch]);

  // 即時計算三種排位策略之全場 5 局解，供即時對比換位次數與最低分
  const strategyPlans: Record<SolverStrategy, FullMatchPlanResult> = useMemo(() => {
    const opts = { allowMidSetSwap };
    return {
      balanced: solveFullMatchPlan(currentMatch, heldSeats, participants, 'balanced', opts),
      max_view: solveFullMatchPlan(currentMatch, heldSeats, participants, 'max_view', opts),
      min_moves: solveFullMatchPlan(currentMatch, heldSeats, participants, 'min_moves', opts),
    };
  }, [currentMatch, heldSeats, participants, allowMidSetSwap]);

  // 當前場次是否存在附圖確認協調版
  const activeMatchPreset = PRESET_CONFIG_BY_MATCH[currentMatch.matchId];

  const lockedPresetPlan = useMemo(() => {
    if (!activeMatchPreset) return null;
    return buildLockedPresetPlan(
      currentMatch,
      parseSeatsInput(activeMatchPreset.seatsText),
      activeMatchPreset.participants,
      activeMatchPreset.lockedSchedule,
      activeMatchPreset.presetTitle,
      activeMatchPreset.presetNotes,
      activeMatchPreset.presetImageUrl
    );
  }, [currentMatch, activeMatchPreset]);

  const planResult =
    useLockedPreset && lockedPresetPlan ? lockedPresetPlan : strategyPlans[strategy];

  // 生成全隊排班高清圖卡
  const handleGenerateGroupCard = async () => {
    try {
      setIsGeneratingCard(true);
      setCardModalConfig({
        title: '全隊排班換位總覽圖卡預覽',
        fileNamePrefix: 'ACE_VIVA_全隊換位排班表',
      });
      setIsCardModalOpen(true);
      const dataUrl = await renderFullMatchPlanCard(planResult);
      setGeneratedCardUrl(dataUrl);
    } catch {
      alert('圖卡生成失敗，請稍後再試。');
    } finally {
      setIsGeneratingCard(false);
    }
  };

  // 生成個人專屬換位攻略圖卡
  const handleGenerateIndividualCard = async (participantId: string) => {
    const itinerary = getIndividualPlanItinerary(planResult, participantId);
    if (!itinerary) return;

    try {
      setIsGeneratingCard(true);
      setCardModalConfig({
        title: `【${itinerary.participant.name}】專屬換位攻略圖卡預覽`,
        fileNamePrefix: `ACE_VIVA_${itinerary.participant.name}_個人換位攻略`,
      });
      setIsCardModalOpen(true);
      const dataUrl = await renderIndividualPlanCard(itinerary, currentMatch);
      setGeneratedCardUrl(dataUrl);
    } catch {
      alert('個人圖卡生成失敗，請稍後再試。');
    } finally {
      setIsGeneratingCard(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F7F6] text-[#161A36]">
      {/* 頂部導覽列（首屏無縫透視 2.5D 舞台，捲動後分離表面） */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ${
          isScrolled
            ? 'border-b border-[#161A36]/10 bg-[#FAFCFB]/92 shadow-sm backdrop-blur-md'
            : 'border-b border-transparent bg-gradient-to-b from-[#0B0F20]/75 to-transparent'
        }`}
      >
        <div className="mx-auto max-w-7xl px-3 py-2.5 sm:px-6 sm:py-3">
          {/* 第一列：品牌字標與操作 */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <img
                src="./favicon-512x512.png"
                alt="ACE VIVA 標誌"
                className="h-8 w-8 shrink-0 rounded-xl object-cover ring-1 ring-[#5ECBC0]/40 sm:h-9 sm:w-9"
              />
              <div className="min-w-0">
                <div className="flex items-baseline gap-2 whitespace-nowrap">
                  <span
                    className={`font-editorial text-lg font-black tracking-tight sm:text-xl ${
                      isScrolled ? 'text-[#2AB7A9]' : 'text-[#5ECBC0]'
                    }`}
                  >
                    ACE VIVA
                  </span>
                  <span
                    className={`hidden text-sm font-black sm:inline sm:text-base ${
                      isScrolled ? 'text-[#161A36]' : 'text-[#F6FAF9]'
                    }`}
                  >
                    連莊女孩換位排班
                  </span>
                </div>
              </div>
            </div>

            {/* 桌機版場次與功能按鈕 */}
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden sm:block">
                <select
                  aria-label="選擇賽事場次"
                  value={selectedMatchId}
                  onChange={(e) => handleSelectMatch(e.target.value)}
                  className={`rounded-xl border px-3 py-1.5 text-sm font-bold transition-[background-color,border-color,color] duration-200 focus:border-[#5ECBC0] focus:outline-none ${
                    isScrolled
                      ? 'border-[#161A36]/15 bg-[#EAF3F1] text-[#161A36]'
                      : 'border-white/20 bg-[#141833]/80 text-[#F4F8F7]'
                  }`}
                >
                  {ACTIVE_STATION_ROTATION_SCHEDULES.map((m) => (
                    <option key={m.matchId} value={m.matchId} className="bg-[#141833] text-white">
                      {m.dateLabel} · vs {m.opponent}
                    </option>
                  ))}
                </select>
              </div>

              {/* 存檔字串管理按鈕 */}
              <button
                type="button"
                onClick={() => setIsConfigModalOpen(true)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-[background-color,color] duration-200 ${
                  isScrolled
                    ? 'bg-[#161A36] text-white hover:bg-[#232952]'
                    : 'bg-white/12 text-[#F6FAF9] ring-1 ring-white/20 hover:bg-white/20'
                }`}
                title="匯入、匯出或線上修改排班存檔字串"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <span>存檔字串</span>
              </button>

              {/* 收納之啦啦隊介紹連結 */}
              <button
                type="button"
                onClick={() => setIsAboutModalOpen(true)}
                className={`rounded-xl px-3 py-1.5 text-sm font-bold whitespace-nowrap transition-[background-color,color] duration-200 ${
                  isScrolled
                    ? 'bg-[#EAF3F1] text-[#161A36] hover:bg-[#DCECE8]'
                    : 'bg-transparent text-[#D6E4E3] hover:bg-white/10 hover:text-white'
                }`}
              >
                啦啦隊介紹
              </button>
            </div>
          </div>

          {/* 手機版第二列：場次選單全寬展示 */}
          <div className="mt-2 flex items-center gap-2 sm:hidden">
            <div
              className={`flex flex-1 items-center gap-1.5 rounded-xl border px-2.5 py-1 ${
                isScrolled
                  ? 'border-[#161A36]/15 bg-[#EAF3F1]'
                  : 'border-white/20 bg-[#141833]/80'
              }`}
            >
              <span
                className={`shrink-0 text-xs font-bold ${
                  isScrolled ? 'text-[#525B7A]' : 'text-[#A8B8C0]'
                }`}
              >
                場次
              </span>
              <select
                aria-label="選擇賽事場次"
                value={selectedMatchId}
                onChange={(e) => handleSelectMatch(e.target.value)}
                className={`w-full bg-transparent text-xs font-bold focus:outline-none ${
                  isScrolled ? 'text-[#161A36]' : 'text-white'
                }`}
              >
                {ACTIVE_STATION_ROTATION_SCHEDULES.map((m) => (
                  <option key={m.matchId} value={m.matchId} className="bg-[#141833] text-white">
                    {m.dateLabel} · vs {m.opponent}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* 2.5D 三平面視差場館舞台 Hero */}
      <ArenaParallaxHero
        currentMatch={currentMatch}
        onOpenConfigModal={() => setIsConfigModalOpen(true)}
      />

      {/* 主工作區 */}
      <main className="relative z-20 mx-auto -mt-4 max-w-7xl px-4 pb-10 sm:px-6 sm:pb-12">
        {/* 週六 / 週日獨立場次設定與本機存檔切換列 */}
        <section
          aria-label="場次日期獨立設定與本機存檔"
          className="arena-surface mb-6 rounded-3xl p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <h2 className="text-base font-black tracking-tight text-[#161A36] sm:text-lg">
                各場次日期獨立設定與本機自動存檔
              </h2>
              <p className="mt-0.5 text-xs text-[#525B7A] sm:text-sm">
                週六與週日之座位與每人主推需求各自獨立儲存於本機瀏覽器，切換日期互不覆蓋。
              </p>
            </div>
            {currentMatchSave.isCustomModified && (
              <button
                type="button"
                onClick={handleRestoreCurrentMatchPreset}
                className="rounded-xl bg-[#EAF3F1] px-3 py-1.5 text-xs font-black text-[#161A36] transition-colors duration-200 hover:bg-[#DCECE8]"
              >
                還原本日預設附圖版
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ACTIVE_STATION_ROTATION_SCHEDULES.map((m) => {
              const save = matchSaves[m.matchId] || createDefaultSaveForMatch(m.matchId);
              const presetInfo = PRESET_CONFIG_BY_MATCH[m.matchId];
              const isSelected = m.matchId === currentMatch.matchId;
              return (
                <button
                  key={m.matchId}
                  type="button"
                  onClick={() => handleSelectMatch(m.matchId)}
                  className={`flex flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-[background-color,border-color,box-shadow] duration-200 sm:p-4 ${
                    isSelected
                      ? 'border-[#161A36] bg-[#161A36] text-white shadow-md ring-2 ring-[#5ECBC0]/65'
                      : 'border-[#161A36]/12 bg-white text-[#161A36] hover:border-[#2AB7A9] hover:bg-[#F4FAF8]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-mono-num text-sm font-black sm:text-base">
                      {m.dateLabel}
                    </span>
                    <span
                      className={`font-mono-num text-xs font-bold ${
                        isSelected ? 'text-[#7ADAD0]' : 'text-[#1F8A70]'
                      }`}
                    >
                      {save.isCustomModified
                        ? `本機自訂存檔${save.updatedAt ? ` ${save.updatedAt}` : ''}`
                        : save.useLockedPreset
                          ? '附圖最終版 · 已存本機'
                          : 'AI 即時演算 · 已存本機'}
                    </span>
                  </div>
                  <div
                    className={`font-mono-num text-xs font-bold ${
                      isSelected ? 'text-[#E6B64E]' : 'text-[#525B7A]'
                    }`}
                  >
                    {save.heldSeats.length} 席 · {save.participants.length} 位成員
                    {m.themeName ? ` · ${m.themeName}` : ''}
                  </div>
                  {presetInfo && (
                    <p
                      className={`line-clamp-1 text-xs ${
                        isSelected ? 'text-white/75' : 'text-[#525B7A]'
                      }`}
                    >
                      {presetInfo.daySummary}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* 步驟一與步驟二 Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 步驟一：手邊持有座位設定 */}
          <SeatSelectorSection
            heldSeats={heldSeats}
            onSeatsChange={handleUserSeatsChange}
          />

          {/* 步驟二：參與者名單與女孩偏好 */}
          <ParticipantsSection
            participants={participants}
            onParticipantsChange={handleUserParticipantsChange}
            attendingMemberIds={attendingMemberIds}
            onLoadSundayCase={handleRestoreCurrentMatchPreset}
          />
        </div>

        {/* 步驟三：即時最佳換位結果與圖卡生成 */}
        <div className="mt-6">
          <PlanResultsSection
            planResult={planResult}
            strategy={strategy}
            onStrategyChange={handleUserStrategyChange}
            allowMidSetSwap={allowMidSetSwap}
            onToggleMidSetSwap={handleToggleMidSetSwap}
            strategyPlans={strategyPlans}
            hasLockedPreset={Boolean(lockedPresetPlan)}
            isUsingLockedPreset={Boolean(useLockedPreset && lockedPresetPlan)}
            onUseLockedPreset={handleRestoreCurrentMatchPreset}
            onGenerateImageCard={handleGenerateGroupCard}
            onGenerateIndividualCard={handleGenerateIndividualCard}
            isGeneratingImage={isGeneratingCard}
          />
        </div>
      </main>

      {/* 頁尾免責聲明 */}
      <footer className="mt-12 border-t border-[#212047]/10 bg-white py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-[#212047]/60 sm:px-6 sm:text-sm">
          <p>
            © 2026–2027 ACE VIVA Unofficial Fan-Made Guide · 連莊女孩換位排班工具
          </p>
          <p className="mt-1">
            本工具為球迷自製非官方輔助工具，站位資料依據官方 Instagram（
            <a
              href="https://www.instagram.com/ace_viva_official/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#3F8E67] underline"
            >
              @ace_viva_official
            </a>
            ）公開資訊整理，實際應援與座位規範以球團現場公告為準。
          </p>
          <div className="mt-3 flex justify-center gap-4">
            <a
              href="https://github.com/mouse170/ace_viva_change_seat_plan"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#212047]/70 hover:text-[#212047]"
            >
              GitHub 專案原始碼
            </a>
            <a
              href="https://mouse170.github.io/ace_viva_schedule/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#212047]/70 hover:text-[#212047]"
            >
              回成員圖鑑與完整主場班表
            </a>
          </div>
        </div>
      </footer>

      {/* 攻略圖卡彈窗 */}
      <PlanCardModal
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        imageUrl={generatedCardUrl}
        matchDateLabel={currentMatch.dateLabel}
        modalTitle={cardModalConfig.title}
        fileNamePrefix={cardModalConfig.fileNamePrefix}
      />

      {/* 存檔字串管理與在線編輯彈窗 */}
      <ConfigStringModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        matchId={selectedMatchId}
        heldSeats={heldSeats}
        participants={participants}
        onApplyConfig={handleApplyConfig}
      />

      {/* 啦啦隊介紹收納彈窗（點選開啟，不常駐頁面） */}
      {isAboutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(24, 23, 54, 0.75)', backdropFilter: 'blur(8px)' }}
        >
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between border-b border-[#212047]/10 pb-4">
              <h3 className="text-xl font-black text-[#212047]">
                關於 ACE VIVA（連莊女孩）
              </h3>
              <button
                type="button"
                onClick={() => setIsAboutModalOpen(false)}
                className="rounded-full bg-[#F4FAF8] p-2 text-[#212047]/60 hover:text-[#212047]"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs leading-relaxed text-[#212047]/80 sm:text-sm">
              <p>
                <strong>團隊簡介：</strong>ACE VIVA 為台灣職業排球聯盟（TPVL）臺中連莊排球隊專屬啦啦隊，於 2026 年 8 月新賽季重磅組建。
              </p>
              <p>
                <strong>領導陣容：</strong>由人氣啦啦隊女神 <strong>Yuri（#6 陳洛心）</strong> 接任創隊隊長，<strong>馬妹（#41）</strong> 擔任應援團長，並由 <strong>巫苡萱（#111）</strong> 與 <strong>心璇（#25）</strong> 共同主持主場賽事節奏。
              </p>
              <p>
                <strong>韓籍三本柱：</strong>陣容特別網羅前韓職知名啦啦隊員 <strong>車榮玹（#21）</strong>、<strong>李珠熙（#20）</strong> 與 <strong>鄭熙靜（#42）</strong>，搭配台灣偶像女團與競技啦啦隊菁英，全隊共 18 位成員。
              </p>
              <p>
                <strong>主場應援特色：</strong>連莊主場位於「國立臺灣體育運動大學體育館」，2F ACE 集氣區分為 A、B、C 三區（每區 24 個席位，三區共 72 席，區間間隔 1.2 席樓梯）。女孩於每局結束以及單局隊伍破 10 分時進行站位輪轉，營造零死角的熱血應援體驗。
              </p>
            </div>

            <div className="mt-6 border-t border-[#212047]/10 pt-4 text-right">
              <button
                type="button"
                onClick={() => setIsAboutModalOpen(false)}
                className="rounded-full bg-[#212047] px-5 py-2 text-xs font-bold text-white hover:bg-[#2b2a5c]"
              >
                關閉介紹
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <RootErrorBoundary>
      <MainApp />
    </RootErrorBoundary>
  );
};

export default App;
