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

const HELD_SEATS_STORAGE_KEY = 'ace_viva_held_seats_v2';
const PARTICIPANTS_STORAGE_KEY = 'ace_viva_plan_participants_v2';
const MATCH_ID_STORAGE_KEY = 'ace_viva_selected_match_id_v2';

const PRESET_CONFIG_BY_MATCH: Record<
  string,
  { seatsText: string; participants: Participant[] }
> = {
  '2026-12-12': {
    seatsText: 'A20, A24, A22, B12, B14, B17, C4, C22',
    participants: [
      { id: 'p-1212-chu', name: 'Chu', role: 'fan', targetGirlIds: ['weiwei', 'sinping', 'leejuhee'], priority: 1 },
      { id: 'p-1212-luopang', name: '羅胖', role: 'fan', targetGirlIds: ['yipei', 'leejuhee', 'chayounghyun'], priority: 2 },
      { id: 'p-1212-xiang', name: '翔翔', role: 'fan', targetGirlIds: ['sinping', 'ella', 'nicole'], priority: 3 },
      { id: 'p-1212-cheche', name: '車車站姐', role: 'fan', targetGirlIds: ['chayounghyun', 'peichen', 'weiwei'], priority: 4 },
      { id: 'p-1212-zhongting', name: '仲廷朋友', role: 'fan', targetGirlIds: ['yipei', 'sinping', 'chayounghyun'], priority: 5 },
      { id: 'p-1212-ajie', name: '阿傑', role: 'fan', targetGirlIds: ['yipei', 'mega', 'weiwei'], priority: 6 },
      { id: 'p-1212-maikun', name: '麥坤', role: 'fan', targetGirlIds: ['mega', 'ella', 'nicole'], priority: 7 },
      { id: 'p-1212-keith', name: 'Keith', role: 'fan', targetGirlIds: ['ella', 'nicole', 'peichen'], priority: 8 },
    ],
  },
  '2026-12-13': {
    seatsText: 'A1, A18, A20, A22, B17, C4',
    participants: [
      { id: 'p-1213-xiang', name: '翔翔', role: 'fan', targetGirlIds: ['sinping', 'mega', 'ella'], priority: 1 },
      { id: 'p-1213-maikun', name: '麥坤', role: 'fan', targetGirlIds: ['weiwei', 'yipei', 'yuri'], priority: 2 },
      { id: 'p-1213-keith', name: 'Keith', role: 'fan', targetGirlIds: ['peichen', 'leejuhee', 'ella'], priority: 3 },
      { id: 'p-1213-hanhan', name: '翰翰', role: 'fan', targetGirlIds: ['weiwei', 'chayounghyun', 'mega'], priority: 4 },
      { id: 'p-1213-chu', name: 'Chu', role: 'fan', targetGirlIds: ['leejuhee', 'nicole', 'yipei'], priority: 5 },
      { id: 'p-1213-xiaya', name: '夏亞', role: 'fan', targetGirlIds: ['weiwei', 'leejuhee', 'yuri'], priority: 6 },
    ],
  },
};

const DEFAULT_MATCH_PRESET = PRESET_CONFIG_BY_MATCH['2026-12-12'];
const DEFAULT_PARTICIPANTS: Participant[] = DEFAULT_MATCH_PRESET.participants;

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
    localStorage.removeItem(HELD_SEATS_STORAGE_KEY);
    localStorage.removeItem(PARTICIPANTS_STORAGE_KEY);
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
    return ACTIVE_STATION_ROTATION_SCHEDULES[0]?.matchId || '2026-11-21';
  });

  // 2. 手邊持有座位
  const [heldSeats, setHeldSeats] = useState<HeldSeat[]>(() => {
    const saved = localStorage.getItem(HELD_SEATS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // ignore
      }
    }
    // 預設給予對應場次之座位資訊
    return parseSeatsInput(DEFAULT_MATCH_PRESET.seatsText);
  });

  // 3. 參與者名單
  const [participants, setParticipants] = useState<Participant[]>(() => {
    const saved = localStorage.getItem(PARTICIPANTS_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item, idx) => sanitizeParticipant(item, idx));
        }
      } catch {
        // ignore
      }
    }
    return DEFAULT_PARTICIPANTS;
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
    setHeldSeats(newConfig.heldSeats);
    setParticipants(newConfig.participants);
  };

  // 保存至 localStorage
  useEffect(() => {
    localStorage.setItem(HELD_SEATS_STORAGE_KEY, JSON.stringify(heldSeats));
  }, [heldSeats]);

  useEffect(() => {
    localStorage.setItem(
      PARTICIPANTS_STORAGE_KEY,
      JSON.stringify(participants)
    );
  }, [participants]);

  useEffect(() => {
    localStorage.setItem(MATCH_ID_STORAGE_KEY, selectedMatchId);
  }, [selectedMatchId]);

  // 載入對應場次之預設座位與人員需求列表（支援 12/12 八人與 12/13 六人）
  const handleLoadSundayCase = () => {
    const targetMatchId = ACTIVE_STATION_ROTATION_SCHEDULES.some(
      (m) => m.matchId === selectedMatchId
    )
      ? selectedMatchId
      : ACTIVE_STATION_ROTATION_SCHEDULES[0]?.matchId || '2026-12-12';
    setSelectedMatchId(targetMatchId);
    const preset = PRESET_CONFIG_BY_MATCH[targetMatchId] || DEFAULT_MATCH_PRESET;
    setHeldSeats(parseSeatsInput(preset.seatsText));
    setParticipants(
      preset.participants.map((p) => ({ ...p, targetGirlIds: [...p.targetGirlIds] }))
    );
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

  // 排位策略模式（預設平衡推薦，支援一鍵對比極致視野與佛系少換位）
  const [strategy, setStrategy] = useState<SolverStrategy>('balanced');

  // 即時計算三種排位策略之全場 5 局解，供即時對比換位次數與最低分
  const strategyPlans: Record<SolverStrategy, FullMatchPlanResult> = useMemo(() => {
    return {
      balanced: solveFullMatchPlan(currentMatch, heldSeats, participants, 'balanced'),
      max_view: solveFullMatchPlan(currentMatch, heldSeats, participants, 'max_view'),
      min_moves: solveFullMatchPlan(currentMatch, heldSeats, participants, 'min_moves'),
    };
  }, [currentMatch, heldSeats, participants]);

  const planResult = strategyPlans[strategy];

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
                src="./favicon.svg"
                alt="ACE VIVA 標誌"
                className="h-8 w-8 shrink-0 rounded-xl object-contain ring-1 ring-[#5ECBC0]/40 sm:h-9 sm:w-9"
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
                  onChange={(e) => setSelectedMatchId(e.target.value)}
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
                onChange={(e) => setSelectedMatchId(e.target.value)}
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
        {/* 步驟一與步驟二 Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 步驟一：手邊持有座位設定 */}
          <SeatSelectorSection
            heldSeats={heldSeats}
            onSeatsChange={setHeldSeats}
          />

          {/* 步驟二：參與者名單與女孩偏好 */}
          <ParticipantsSection
            participants={participants}
            onParticipantsChange={setParticipants}
            attendingMemberIds={attendingMemberIds}
            onLoadSundayCase={handleLoadSundayCase}
          />
        </div>

        {/* 步驟三：即時最佳換位結果與圖卡生成 */}
        <div className="mt-6">
          <PlanResultsSection
            planResult={planResult}
            strategy={strategy}
            onStrategyChange={setStrategy}
            strategyPlans={strategyPlans}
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
