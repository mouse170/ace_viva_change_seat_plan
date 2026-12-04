import React, { useMemo, useState } from 'react';
import {
  type FullMatchPlanResult,
  type PlanSetKey,
  type SolverStrategy,
  type TargetGirlRadarPill,
  STRATEGY_CONFIGS,
  computeTargetGirlRadar,
  expandMatchToFiveSets,
  formatPlanTextForSharing,
  getIndividualPlanItinerary,
  formatIndividualPlanText,
} from '../utils/seatPlannerEngine';
import { type AceVivaMember } from '../data/members';

/**
 * 觀眾第一視角頭像雷達圖（100% 對齊 cheerleader_ace_viva 24 席 + 1.2 席樓梯物理座標與 3 層防撞演算法）
 */
const VisualSeatRadarCard: React.FC<{
  radar: TargetGirlRadarPill;
  allRadars?: TargetGirlRadarPill[];
  frontGirlInit: AceVivaMember | null;
  frontGirlAfter10: AceVivaMember | null;
  isFallbackFrontRadar?: boolean;
}> = ({ radar, allRadars, frontGirlInit, frontGirlAfter10, isFallbackFrontRadar }) => {
  const radarsList = allRadars && allRadars.length > 0 ? allRadars : [radar];
  const [scorePhase, setScorePhase] = useState<'after10' | 'initial'>('after10');
  const [focusedGirlId, setFocusedGirlId] = useState<string>(radar.targetGirlId);

  const activeRadar =
    radarsList.find((r) => r.targetGirlId === focusedGirlId) || radarsList[0] || radar;

  const activePhase = scorePhase === 'initial' ? activeRadar.initial : activeRadar.after10;
  const otherPhase = scorePhase === 'initial' ? activeRadar.after10 : activeRadar.initial;

  const isNear = activePhase.isWithin8Seats;
  const offset = activePhase.signedSeatOffset;
  const seatsDiff = activePhase.seatsToCoreCenter;
  const userX = activePhase.seatXPercent;
  const fovLeftX = activePhase.fovLeftXPercent;
  const fovRightX = activePhase.fovRightXPercent;

  const shortRelativeBadge =
    offset === 0
      ? '▲ 正前方 0 席'
      : offset < 0
        ? `◀ 左前 ${Math.abs(offset)} 席`
        : `右前 ${offset} 席 ▶`;

  // 依照目前時段建立所有想看女孩之雷達頭像 Pin，並套用 3 層防撞高度分層（rowTier: 0 | 1 | 2）
  const rawPins = radarsList
    .map((item, idx) => {
      const phase = scorePhase === 'initial' ? item.initial : item.after10;
      return {
        item,
        order: item.preferenceOrder || idx + 1,
        phase,
        pinX: phase.targetXPercent,
        isActiveTarget: item.targetGirlId === activeRadar.targetGirlId,
      };
    })
    .sort((a, b) => a.pinX - b.pinX);

  const lastXByTier: [number, number, number] = [-100, -100, -100];
  const radarPins = rawPins.map((pin) => {
    const clampedX = Math.max(11, Math.min(89, pin.pinX));
    let chosenTier: 0 | 1 | 2 = 0;
    for (const tier of [0, 1, 2] as const) {
      if (clampedX - lastXByTier[tier] >= 15) {
        chosenTier = tier;
        break;
      }
      if (tier === 2) {
        chosenTier =
          lastXByTier[0] <= lastXByTier[1]
            ? lastXByTier[0] <= lastXByTier[2]
              ? 0
              : 2
            : lastXByTier[1] <= lastXByTier[2]
              ? 1
              : 2;
      }
    }
    lastXByTier[chosenTier] = clampedX;
    return { ...pin, pinX: clampedX, rowTier: chosenTier };
  });

  const nearFavCount = radarPins.filter((p) => p.phase.isWithin8Seats).length;
  const seatShortLabel = radar.seatLabel.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, '');
  const gradId = `audienceUpwardFov-${seatShortLabel}-${activeRadar.targetGirlId}-${scorePhase}`;

  return (
    <div className="mt-3 rounded-2xl border border-[#5ECBC0]/40 bg-[#181736] p-3 text-white shadow-inner sm:p-4">
      {isFallbackFrontRadar && (
        <div className="mb-2 rounded-lg bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 ring-1 ring-amber-400/50">
          原志願女孩本場未出席，以下改以本座正前方直視女孩呈現看台視角雷達
        </div>
      )}

      {/* 1. 頂部精簡狀態列：你(座位) → ★目標推(站位區間) + 相對席位徽章 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-num text-xs font-black text-white sm:text-sm">
            你 ({seatShortLabel}) → ★ {activeRadar.targetGirlName} ({activePhase.zone}
            {activePhase.girlSeatRange[0]}–{activePhase.girlSeatRange[1]})
          </span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#7ADAD0]">
            {scorePhase === 'initial' ? '開局 0–10 分' : '破 10 分主力'}
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono-num text-[11px] font-black ${
            isNear ? 'bg-[#5BAE84] text-white' : 'bg-amber-400 text-[#212047]'
          }`}
        >
          {shortRelativeBadge}
        </span>
      </div>

      {/* 2. 所有想看女孩（主推）頭像速覽切換列（依物理距離由近至遠排序） */}
      {radarPins.length > 1 && (
        <div className="mt-2 flex items-center gap-2 overflow-x-auto rounded-xl bg-white/[0.06] px-2.5 py-1.5 ring-1 ring-white/10">
          <span className="shrink-0 font-mono-num text-[10px] font-bold text-[#7ADAD0]">
            想看女孩 ({nearFavCount}/{radarPins.length} 在 8 席內)
          </span>
          <div className="flex items-center gap-2">
            {[...radarPins]
              .sort((a, b) => a.phase.seatsToCoreCenter - b.phase.seatsToCoreCenter)
              .map((p) => {
                const pNear = p.phase.isWithin8Seats;
                const diff = p.phase.seatsToCoreCenter;
                return (
                  <button
                    key={`fav-strip-${p.item.targetGirlId}`}
                    type="button"
                    onClick={() => setFocusedGirlId(p.item.targetGirlId)}
                    title={`${p.order}推 ${p.item.targetGirlName} · ${p.phase.zone}${p.phase.girlCoreSeat} (${diff}席)`}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-0.5 font-mono-num text-[10px] font-extrabold transition-all ${
                      p.isActiveTarget
                        ? 'bg-[#5BAE84] text-white ring-1 ring-white'
                        : pNear
                          ? 'bg-[#5ECBC0]/20 text-[#7ADAD0] ring-1 ring-[#5ECBC0]/60 hover:bg-[#5BAE84] hover:text-white'
                          : 'bg-white/10 text-white/75 hover:bg-white/20'
                    }`}
                  >
                    <img
                      src={`./images/avatars/${p.item.targetGirlId}.jpg`}
                      alt={p.item.targetGirlName}
                      className="h-6 w-6 rounded-full object-cover ring-1 ring-white/40"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <span>
                      {p.order}推 {p.item.targetGirlName}
                    </span>
                    <span className="opacity-85">
                      {p.phase.zone}
                      {p.phase.girlCoreSeat}
                    </span>
                    <span className={pNear ? 'text-[#A7F3D0]' : 'text-amber-300'}>
                      {diff === 0 ? '0席' : `${diff}席`}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      )}

      {/* 3. 看台面向球場三區橫樑（每區 24 席，左 C24→1 · 中 B24→1 · 右 A24→1） */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center font-mono-num text-[10px] font-bold sm:text-xs">
        {(
          [
            { id: 'C', label: '◀ 左手邊：2F C 區 (24→1號)', mobileLabel: '◀ C區 24→1' },
            { id: 'B', label: '正中央：2F B 區 (24→1號)', mobileLabel: 'B區 24→1' },
            { id: 'A', label: '右手邊：2F A 區 (24→1號) ▶', mobileLabel: 'A區 24→1 ▶' },
          ] as const
        ).map((zItem) => (
          <div
            key={zItem.id}
            className={`rounded-lg px-1 py-1 whitespace-nowrap ${
              radar.seatLabel.startsWith(zItem.id)
                ? 'bg-[#5BAE84]/35 text-[#7ADAD0] ring-1 ring-[#5ECBC0]'
                : 'bg-white/[0.06] text-white/60'
            }`}
          >
            <span className="sm:hidden">{zItem.mobileLabel}</span>
            <span className="hidden sm:inline">{zItem.label}</span>
          </div>
        ))}
      </div>

      {/* 4. 視覺雷達畫布（對齊 cheerleader_ace_viva 觀眾往上第一視角 + 3 層頭像防撞） */}
      <div className="relative mt-2 h-48 w-full overflow-hidden rounded-xl bg-[#212047]/95 ring-1 ring-white/15 sm:h-52">
        {/* 頂部 1F 球場導引條 */}
        <div className="absolute inset-x-2 top-1.5 z-10 flex items-center justify-center rounded-md bg-[#5BAE84]/25 px-2 py-0.5 text-center font-mono-num text-[10px] font-bold text-[#7ADAD0] ring-1 ring-[#5BAE84]/40">
          <span className="truncate sm:hidden">▲ 1F 球場（觀眾往上視角）▲</span>
          <span className="hidden truncate sm:inline">
            ▲ 前方 1F 球員席 ＆ 中央比賽球場（區間間隔 1.2 席樓梯 · 觀眾視線往上看 ▲）▲
          </span>
        </div>

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#5ECBC0" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#5ECBC0" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* 區間樓梯分隔虛線（C | B 與 B | A） */}
          <line
            x1="33.33"
            y1="16"
            x2="33.33"
            y2="92"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />
          <line
            x1="66.67"
            y1="16"
            x2="66.67"
            y2="92"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />

          {/* 前方女孩舞台線 (y=28) 與底部觀眾席線 (y=82) */}
          <line x1="4" y1="28" x2="96" y2="28" stroke="rgba(94,203,192,0.4)" strokeWidth="1" />
          <line x1="4" y1="82" x2="96" y2="82" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />

          {/* ±8 席黃金好拍扇形光錐（依 74.4 物理座標投射） */}
          <polygon points={`${userX},82 ${fovLeftX},28 ${fovRightX},28`} fill={`url(#${gradId})`} />

          {/* 觀眾座位向上連至所有想看女孩的視線射線 */}
          {radarPins.map((pin) => {
            const pNear = pin.phase.isWithin8Seats;
            const targetY = pin.rowTier === 0 ? '24' : pin.rowTier === 1 ? '39' : '53';
            return (
              <line
                key={`sight-${pin.item.targetGirlId}`}
                x1={userX}
                y1="82"
                x2={pin.pinX}
                y2={targetY}
                stroke={
                  pNear
                    ? pin.isActiveTarget
                      ? '#5ECBC0'
                      : '#5BAE84'
                    : pin.isActiveTarget
                      ? '#FBBF24'
                      : 'rgba(251,191,36,0.55)'
                }
                strokeWidth={pin.isActiveTarget ? '1.9' : '1.25'}
                strokeDasharray={pNear && pin.isActiveTarget ? undefined : '3 2.5'}
              />
            );
          })}
        </svg>

        {/* 左右方位浮水印 */}
        <div className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 font-mono-num text-[9px] font-bold text-white/30 sm:text-[10px]">
          ◀ 左手邊 (C24)
        </div>
        <div className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 font-mono-num text-[9px] font-bold text-white/30 sm:text-[10px]">
          右手邊 (A1) ▶
        </div>

        {/* 舞台上所有想看女孩之頭像 Pin（3 層防撞定位，點擊可切換聚焦） */}
        {radarPins.map((pin) => {
          const pNear = pin.phase.isWithin8Seats;
          const diff = pin.phase.seatsToCoreCenter;
          const topClass =
            pin.rowTier === 0 ? 'top-[14%]' : pin.rowTier === 1 ? 'top-[31%]' : 'top-[48%]';
          return (
            <button
              key={`radar-pin-${pin.item.targetGirlId}`}
              type="button"
              onClick={() => setFocusedGirlId(pin.item.targetGirlId)}
              style={{ left: `${pin.pinX}%` }}
              className={`absolute ${topClass} flex -translate-x-1/2 flex-col items-center transition-all duration-300 ${
                pin.isActiveTarget ? 'z-30 scale-105' : 'z-20 opacity-95 hover:z-30 hover:scale-105'
              }`}
              title={`點擊聚焦 ${pin.order}推 ${pin.item.targetGirlName}（${pin.phase.offsetText}）`}
            >
              <div className="relative">
                <img
                  src={`./images/avatars/${pin.item.targetGirlId}.jpg`}
                  alt={pin.item.targetGirlName}
                  className={`h-8 w-8 rounded-full object-cover ring-2 sm:h-9 sm:w-9 ${
                    pNear
                      ? 'ring-[#5ECBC0] shadow-[0_0_12px_rgba(94,203,192,0.6)]'
                      : 'ring-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                  }`}
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <span className="absolute -top-1 -right-2 rounded-full bg-[#212047] px-1 font-mono-num text-[8px] font-black text-[#7ADAD0] ring-1 ring-[#5ECBC0]">
                  {pin.phase.zone}
                  {pin.phase.girlCoreSeat}
                </span>
              </div>
              <span
                className={`mt-0.5 rounded-full px-1.5 py-0.2 font-mono-num text-[8px] font-extrabold whitespace-nowrap sm:text-[10px] ${
                  pin.isActiveTarget
                    ? pNear
                      ? 'bg-[#5BAE84] text-white ring-1 ring-white'
                      : 'bg-amber-400 text-[#212047] ring-1 ring-white'
                    : pNear
                      ? 'bg-[#212047]/95 text-[#7ADAD0] ring-1 ring-[#5ECBC0]'
                      : 'bg-[#212047]/85 text-amber-300 ring-1 ring-amber-400/60'
                }`}
              >
                <span className="sm:hidden">
                  {pin.item.targetGirlName} {diff === 0 ? '0席' : `${diff}席`}
                </span>
                <span className="hidden sm:inline">
                  {pin.order}推 {pin.item.targetGirlName} · {diff === 0 ? '0席' : `${diff}席`}
                </span>
              </span>
            </button>
          );
        })}

        {/* 中央距離與 8 席射程狀態膠囊 */}
        <div className="pointer-events-none absolute top-[67%] left-1/2 z-20 -translate-x-1/2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-num text-[10px] font-black whitespace-nowrap shadow-md ring-1 ${
              isNear
                ? 'bg-[#181736]/90 text-[#5ECBC0] ring-[#5ECBC0]/60'
                : 'bg-[#181736]/95 text-amber-300 ring-amber-400/70'
            }`}
          >
            <span>{shortRelativeBadge}</span>
            <span>·</span>
            <span>{isNear ? '8 席黃金區好拍' : '逾 8 席偏遠視角'}</span>
          </span>
        </div>

        {/* 底部觀眾座位膠囊 */}
        <div
          style={{ left: `${Math.max(16, Math.min(84, userX))}%` }}
          className="absolute bottom-2 z-20 flex -translate-x-1/2 flex-col items-center transition-all duration-300"
        >
          <div className="rounded-full bg-white px-2.5 py-0.5 font-mono-num text-[10px] font-black text-[#212047] whitespace-nowrap shadow-md ring-2 ring-[#5ECBC0]">
            ▲ 你：{seatShortLabel}（往前看）
          </div>
        </div>
      </div>

      {/* 5. 底部精簡資訊列 + 0–10 分 / 破 10 分一鍵切換 + 正前直視對象 */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-2">
          {isNear ? (
            <span className="font-bold text-[#7ADAD0]">
              ★ 距離 {seatsDiff} 席（8 席黃金正面拍攝射程內）
            </span>
          ) : (
            <span className="font-bold text-amber-300">
              ▲ 相距 {seatsDiff} 席（超過 8 席，視角偏斜）
            </span>
          )}
          <span className="hidden text-white/30 sm:inline">|</span>
          <span className="text-white/75">
            本座正前：
            {scorePhase === 'initial'
              ? frontGirlInit?.name || '無'
              : frontGirlAfter10?.name || '無'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setScorePhase((p) => (p === 'initial' ? 'after10' : 'initial'))}
          className="rounded-full bg-white/10 px-3 py-1 font-mono-num text-[11px] font-bold text-white/90 ring-1 ring-white/20 transition-colors hover:bg-white/20"
        >
          {scorePhase === 'initial' ? '切換看破 10 分後' : '切換看 0–10 分時'}：差{' '}
          {otherPhase.seatsToCoreCenter} 席 ⇄
        </button>
      </div>

      {/* 6. 雙時段相對位置距離速覽卡（開局與破 10 分同框對照，一眼掌握距離自己多遠） */}
      <div className="mt-2.5 grid grid-cols-1 gap-1.5 border-t border-white/10 pt-2.5 sm:grid-cols-3">
        {radarsList.map((item, idx) => {
          const isFocused = item.targetGirlId === activeRadar.targetGirlId;
          return (
            <button
              key={`dist-card-${item.targetGirlId}`}
              type="button"
              onClick={() => setFocusedGirlId(item.targetGirlId)}
              className={`flex flex-col gap-1 rounded-xl border p-2 text-left transition-all ${
                isFocused
                  ? 'border-[#5ECBC0] bg-white/12'
                  : 'border-white/10 bg-white/[0.04] hover:bg-white/10'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-white">
                  {isFallbackFrontRadar ? '正前' : `${item.preferenceOrder || idx + 1}推`}{' '}
                  {item.targetGirlName}
                </span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[#7ADAD0]">
                  {item.after10.zone}
                  {item.after10.girlCoreSeat}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/65">開局 0–10 分：</span>
                <span className="font-mono-num font-bold text-[#5ECBC0]">
                  {item.initial.offsetText}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/80">破 10 分主力：</span>
                <span className="font-mono-num font-black text-[#FBBF24]">
                  {item.after10.offsetText}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface PlanResultsSectionProps {
  planResult: FullMatchPlanResult;
  strategy: SolverStrategy;
  onStrategyChange: (strategy: SolverStrategy) => void;
  strategyPlans: Record<SolverStrategy, FullMatchPlanResult>;
  onGenerateImageCard: () => void;
  onGenerateIndividualCard: (participantId: string) => void;
  isGeneratingImage: boolean;
}

export const PlanResultsSection: React.FC<PlanResultsSectionProps> = ({
  planResult,
  strategy,
  onStrategyChange,
  strategyPlans,
  onGenerateImageCard,
  onGenerateIndividualCard,
  isGeneratingImage,
}) => {
  // 檢視模式：'group'（全體排班總覽） 或 'individual'（個人專屬攻略）
  const [viewMode, setViewMode] = useState<'group' | 'individual'>('group');

  // 全體排班檢視時的 5 局篩選
  const [activeSetKey, setActiveSetKey] = useState<'all' | PlanSetKey>('all');

  // 個人攻略檢視時選定的參與者 ID
  const [selectedParticipantId, setSelectedParticipantId] = useState<string>(
    planResult.participants[0]?.id || ''
  );

  // 全體總覽模式中已展開檢視「個人雷達」的卡片 Key（格式：`${setKey}_${participantId}`）
  const [expandedGroupRadars, setExpandedGroupRadars] = useState<Record<string, boolean>>({});

  const expandedMatchSets = useMemo(
    () => expandMatchToFiveSets(planResult.match),
    [planResult.match]
  );

  const toggleGroupRadar = (cardKey: string) => {
    setExpandedGroupRadars((prev) => ({
      ...prev,
      [cardKey]: !prev[cardKey],
    }));
  };

  const [copyTextSuccess, setCopyTextSuccess] = useState(false);
  const [copyIndividualSuccess, setCopyIndividualSuccess] = useState(false);

  const hasSeats = planResult.heldSeats.length > 0;
  const hasParticipants = planResult.participants.length > 0;

  // 確保選定的 participantId 有效
  const currentParticipantId =
    selectedParticipantId &&
    planResult.participants.some((p) => p.id === selectedParticipantId)
      ? selectedParticipantId
      : planResult.participants[0]?.id || '';

  const handleCopyGroupText = async () => {
    const text = formatPlanTextForSharing(planResult);
    try {
      await navigator.clipboard.writeText(text);
      setCopyTextSuccess(true);
      setTimeout(() => setCopyTextSuccess(false), 2500);
    } catch {
      alert('複製失敗，請手動複製文字。');
    }
  };

  const handleCopyIndividualText = async () => {
    const itinerary = getIndividualPlanItinerary(planResult, currentParticipantId);
    if (!itinerary) return;
    const text = formatIndividualPlanText(itinerary, planResult.match);
    try {
      await navigator.clipboard.writeText(text);
      setCopyIndividualSuccess(true);
      setTimeout(() => setCopyIndividualSuccess(false), 2500);
    } catch {
      alert('複製失敗，請手動複製文字。');
    }
  };

  const displayedSets =
    activeSetKey === 'all'
      ? planResult.sets
      : planResult.sets.filter((s) => s.setKey === activeSetKey);

  const selectedItinerary = getIndividualPlanItinerary(
    planResult,
    currentParticipantId
  );

  return (
    <div className="rounded-3xl border border-[#212047]/10 bg-white p-4 shadow-xs sm:p-7">
      {/* 頂部標題與主模式切換 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#212047]/10 pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F5F1] px-3 py-1 font-mono-num text-xs font-bold text-[#3F8E67]">
            <span>步驟三 · STEP 3</span>
          </div>
          <h2 className="mt-1.5 text-xl font-black text-[#212047] sm:text-2xl">
            即時最佳換位結果與個人攻略
          </h2>
          <p className="mt-1 text-xs text-[#212047]/70 sm:text-sm">
            提供「全體排班總覽」與「個人專屬換位攻略」雙重視角，支援分別產出專屬分享圖卡
          </p>
        </div>

        {/* 模式切換按鈕 */}
        <div className="flex items-center rounded-2xl bg-[#F4FAF8] p-1 ring-1 ring-[#5BAE84]/30">
          <button
            type="button"
            onClick={() => setViewMode('group')}
            className={`rounded-xl px-4 py-2 text-xs font-black transition-all sm:text-sm ${
              viewMode === 'group'
                ? 'bg-[#212047] text-white shadow-xs'
                : 'text-[#212047]/70 hover:text-[#212047]'
            }`}
          >
            全體換位總覽
          </button>
          <button
            type="button"
            onClick={() => setViewMode('individual')}
            className={`rounded-xl px-4 py-2 text-xs font-black transition-all sm:text-sm ${
              viewMode === 'individual'
                ? 'bg-[#212047] text-white shadow-xs'
                : 'text-[#212047]/70 hover:text-[#212047]'
            }`}
          >
            個人專屬攻略卡
          </button>
        </div>
      </div>

      {/* 警示或空狀態提示 */}
      {(!hasSeats || !hasParticipants) && (
        <div className="my-6 rounded-2xl bg-amber-50 p-4 text-xs font-bold text-amber-800 ring-1 ring-amber-200 sm:text-sm">
          {!hasSeats && !hasParticipants
            ? '請先於上方「步驟一」加入手邊座位，並於「步驟二」設定參與朋友。'
            : !hasSeats
              ? '請於「步驟一」至少加入 1 個手邊持有的座位。'
              : '請於「步驟二」至少新增 1 位參與朋友。'}
        </div>
      )}

      {hasSeats && hasParticipants && (
        <>
          {/* 排位策略模式切換列（即時對比總換位次數、前 3 局保底與全員最低分） */}
          <div className="mt-5 rounded-2xl border border-[#212047]/10 bg-[#F4FAF8] p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-[#212047]">
                排位策略模式切換（5 局精確匈牙利全域聯合求解）：
              </span>
              <span className="text-[11px] font-medium text-[#212047]/65">
                {STRATEGY_CONFIGS[strategy].description}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(['balanced', 'max_view', 'min_moves'] as SolverStrategy[]).map((modeKey) => {
                const cfg = STRATEGY_CONFIGS[modeKey];
                const summary = strategyPlans[modeKey]?.goldenSummary;
                const isActive = strategy === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => onStrategyChange(modeKey)}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
                      isActive
                        ? 'border-[#212047] bg-[#212047] text-white shadow-sm ring-2 ring-[#5ECBC0]/60'
                        : 'border-[#212047]/15 bg-white text-[#212047] hover:border-[#5BAE84] hover:bg-[#E6F5F1]/60'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-black">
                        {cfg.label}
                        {modeKey === 'balanced' && (
                          <span
                            className={`ml-1.5 rounded px-1.5 py-0.5 text-[9px] font-black ${
                              isActive
                                ? 'bg-[#5ECBC0] text-[#212047]'
                                : 'bg-[#E6F5F1] text-[#3F8E67]'
                            }`}
                          >
                            預設
                          </span>
                        )}
                      </span>
                      {summary && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono-num text-[10px] font-black ${
                            isActive
                              ? 'bg-white/15 text-[#E2B855]'
                              : 'bg-[#F4FAF8] text-[#212047]/80'
                          }`}
                        >
                          換位 {summary.totalMoves} 次
                        </span>
                      )}
                    </div>
                    {summary && (
                      <div
                        className={`flex flex-wrap items-center gap-2 text-[11px] font-bold ${
                          isActive ? 'text-white/85' : 'text-[#212047]/70'
                        }`}
                      >
                        <span>
                          前 3 局保底：{summary.coreAchievedCount}/{summary.eligibleFanCount}
                        </span>
                        <span>·</span>
                        <span>全員最低：{summary.minFinalScore} 分</span>
                        <span>·</span>
                        <span>均分：{summary.avgFinalScore}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ======================= 模式一：全體排班總覽 ======================= */}
          {viewMode === 'group' && (
            <div className="mt-5">
              {/* 操作與篩選工具列 */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F4FAF8] p-3 ring-1 ring-[#5BAE84]/20 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#212047]">局數切換：</span>
                  <div className="inline-flex flex-wrap rounded-xl bg-white p-1 ring-1 ring-[#212047]/10">
                    <button
                      type="button"
                      onClick={() => setActiveSetKey('all')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                        activeSetKey === 'all'
                          ? 'bg-[#212047] text-white shadow-xs'
                          : 'text-[#212047]/70 hover:text-[#212047]'
                      }`}
                    >
                      全場 5 局總覽
                    </button>
                    {planResult.sets.map((s) => (
                      <button
                        key={s.setKey}
                        type="button"
                        onClick={() => setActiveSetKey(s.setKey)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                          activeSetKey === s.setKey
                            ? 'bg-[#212047] text-white shadow-xs'
                            : 'text-[#212047]/70 hover:text-[#212047]'
                        }`}
                      >
                        {s.setShortLabel}
                        {!s.isGuaranteedSet && (
                          <span className="ml-0.5 text-[10px] opacity-70">(延)</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyGroupText}
                    className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#212047] ring-1 ring-[#5BAE84]/35 transition-all hover:bg-[#E6F5F1]"
                  >
                    {copyTextSuccess ? '已複製 LINE 文字！' : '複製全隊 LINE 排班表'}
                  </button>
                  <button
                    type="button"
                    onClick={onGenerateImageCard}
                    disabled={isGeneratingImage}
                    className="flex items-center gap-1.5 rounded-full bg-[#212047] px-4 py-1.5 text-xs font-black text-white shadow-xs transition-all hover:bg-[#2b2a5c]"
                  >
                    {isGeneratingImage && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    )}
                    <span>生成全隊排班圖卡</span>
                  </button>
                </div>
              </div>

              {/* 首推黃金區保底達成摘要橫幅（分級提示前 3 局必打與第 4/5 延長局） */}
              {planResult.goldenSummary && planResult.goldenSummary.eligibleFanCount > 0 && (
                <div
                  className={`mt-4 flex flex-col gap-1.5 rounded-2xl border px-4 py-3 text-xs ${
                    planResult.goldenSummary.missingGoldenParticipantNames.length === 0 &&
                    planResult.goldenSummary.extendedOnlyParticipantNames.length === 0
                      ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900'
                      : 'border-amber-300 bg-amber-50/90 text-amber-950'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-black text-white ${
                          planResult.goldenSummary.missingGoldenParticipantNames.length === 0 &&
                          planResult.goldenSummary.extendedOnlyParticipantNames.length === 0
                            ? 'bg-[#5BAE84]'
                            : 'bg-amber-600'
                        }`}
                      >
                        首推黃金區保底
                      </span>
                      <span>
                        前 3 局必打達標：{planResult.goldenSummary.coreAchievedCount} / {planResult.goldenSummary.eligibleFanCount} 位一般球迷（未出席首推自動由次推遞補）
                      </span>
                    </div>
                    <span className="font-mono-num text-[11px] font-black text-[#212047]/75">
                      5 局總換位：{planResult.goldenSummary.totalMoves} 次 · 最低分：{planResult.goldenSummary.minFinalScore} 分
                    </span>
                  </div>
                  {planResult.goldenSummary.extendedOnlyParticipantNames.length > 0 && (
                    <div className="font-bold text-amber-800">
                      僅於第 4–5 延長局達標（輕扣 10 分）：{planResult.goldenSummary.extendedOnlyParticipantNames.join('、')}
                    </div>
                  )}
                  {planResult.goldenSummary.missingGoldenParticipantNames.length > 0 && (
                    <div className="font-bold text-rose-700">
                      全 5 局未達標（重罰扣 25 分）：{planResult.goldenSummary.missingGoldenParticipantNames.join('、')}（建議補充該區座位或調整志願序）
                    </div>
                  )}
                </div>
              )}

              {/* 各局換位結果卡片清單 */}
              <div className="mt-6 space-y-6">
                {displayedSets.map((setRes) => (
                  <div
                    key={setRes.setKey}
                    className={`overflow-hidden rounded-2xl border p-4 sm:p-5 ${
                      setRes.isGuaranteedSet
                        ? 'border-[#212047]/10 bg-[#F4FAF8]'
                        : 'border-dashed border-[#212047]/20 bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#212047]/10 pb-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-black text-white ${
                            setRes.isGuaranteedSet ? 'bg-[#5BAE84]' : 'bg-slate-500'
                          }`}
                        >
                          {setRes.setShortLabel}
                        </span>
                        <span className="text-sm font-black text-[#212047]">
                          {setRes.setLabel} 換位安排
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            setRes.isGuaranteedSet
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {setRes.isGuaranteedSet ? '必打局 · 權重 1.0' : '延長局 · 權重 0.5'}
                        </span>
                      </div>
                      <span className="text-xs text-[#212047]/60">
                        （每局結束與破 10 分時交換站位）
                      </span>
                    </div>

                    {/* 參與者分配名單（支援直接展開每人的第一視角個人雷達） */}
                    <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                      {setRes.assignments.map((a) => {
                        const isMoved = a.needsMoveFromPrevSet;
                        const radarCardKey = `${setRes.setKey}_${a.participantId}`;
                        const isRadarExpanded = Boolean(expandedGroupRadars[radarCardKey]);
                        const participantObj = planResult.participants.find(
                          (p) => p.id === a.participantId
                        );
                        const expandedStation = expandedMatchSets.find(
                          (s) => s.setKey === setRes.setKey
                        );

                        let cardPrimaryRadar: TargetGirlRadarPill | undefined = undefined;
                        let cardAllRadars: TargetGirlRadarPill[] = [];
                        let cardIsFallbackRadar = false;
                        if (isRadarExpanded && expandedStation && a.assignedSeat) {
                          const orderedGirlIds = [...(participantObj?.targetGirlIds || [a.targetGirlId])];
                          if (!orderedGirlIds.includes(a.targetGirlId)) {
                            orderedGirlIds.push(a.targetGirlId);
                          }
                          orderedGirlIds.forEach((gId, gIdx) => {
                            const r = computeTargetGirlRadar(a.assignedSeat, gId, expandedStation);
                            if (r) {
                              r.preferenceOrder = gIdx + 1;
                              cardAllRadars.push(r);
                            }
                          });
                          if (cardAllRadars.length === 0) {
                            const fallbackIds = Array.from(
                              new Set(
                                [a.frontGirlAfter10?.id, a.frontGirlInit?.id].filter(
                                  (id): id is string => Boolean(id)
                                )
                              )
                            );
                            fallbackIds.forEach((gId, gIdx) => {
                              const r = computeTargetGirlRadar(a.assignedSeat, gId, expandedStation);
                              if (r) {
                                r.preferenceOrder = gIdx + 1;
                                cardAllRadars.push(r);
                              }
                            });
                            cardIsFallbackRadar = cardAllRadars.length > 0;
                          }
                          cardPrimaryRadar =
                            cardAllRadars.find((r) => r.targetGirlId === a.targetGirlId) ||
                            cardAllRadars[0];
                        }

                        return (
                          <div
                            key={a.participantId}
                            className={`relative rounded-2xl border bg-white p-4 transition-all ${
                              isRadarExpanded ? 'md:col-span-2 ring-2 ring-[#5ECBC0]/70' : ''
                            } ${
                              isMoved
                                ? 'border-amber-400/80 shadow-xs ring-1 ring-amber-300'
                                : 'border-[#212047]/10'
                            }`}
                          >
                            {isMoved ? (
                              <div className="absolute top-3 right-3 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-800 ring-1 ring-amber-300">
                                需換位（由 {a.prevSeatLabel}）
                              </div>
                            ) : a.isNoMoveLocked ? (
                              <div className="absolute top-3 right-3 rounded-md bg-[#212047] px-2 py-0.5 text-[10px] font-black text-[#7ADAD0] ring-1 ring-[#5ECBC0]/60">
                                鎖定不換位
                              </div>
                            ) : null}

                            <div className="flex items-center gap-3">
                              <img
                                src={`./images/avatars/${a.targetGirl.id}.jpg`}
                                alt={a.targetGirl.name}
                                className="h-12 w-12 rounded-full object-cover ring-2 ring-[#5BAE84]"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = 'none';
                                }}
                              />
                              <div className="min-w-0">
                                <span className="text-xs font-bold text-[#212047]/60">
                                  朋友：{a.participantName}
                                </span>
                                <div className="flex flex-wrap items-baseline gap-1.5">
                                  <span className="text-base font-black text-[#212047]">
                                    {a.assignedSeat ? a.assignedSeat.label : '候補 / 無座位'}
                                  </span>
                                  <span
                                    className={`rounded-md px-1.5 py-0.2 text-[10px] font-extrabold ${
                                      a.rankLevel === 'perfect'
                                        ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                                        : a.rankLevel === 'great'
                                          ? 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300'
                                          : 'bg-gray-100 text-gray-700'
                                    }`}
                                  >
                                    {a.rankBadge}
                                  </span>
                                  {a.isPrimaryGoldenZone && (
                                    <span className="rounded-md bg-[#E2B855]/25 px-1.5 py-0.2 text-[10px] font-black text-[#8A6100] ring-1 ring-[#E2B855]">
                                      首推黃金區 · {a.goldenPeriodText}
                                    </span>
                                  )}
                                  {a.comboBadge && (
                                    <span className="rounded-md bg-fuchsia-100 px-1.5 py-0.2 text-[10px] font-black text-fuchsia-800 ring-1 ring-fuchsia-300">
                                      {a.comboBadge}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* 詳細資訊 */}
                            <div className="mt-3 space-y-1.5 border-t border-[#212047]/5 pt-2.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-[#212047]/70">
                                  {a.preferenceOrder && a.preferenceOrder > 1
                                    ? `本局目標（${a.preferenceOrder}推）：`
                                    : '首推目標女孩：'}
                                </span>
                                <span className="font-bold text-[#212047]">
                                  #{a.targetGirl.number} {a.targetGirl.name}
                                </span>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-[#212047]/70">正前方直視女孩：</span>
                                <span className="font-bold text-[#3F8E67]">
                                  {a.frontGirlAfter10
                                    ? `${a.frontGirlAfter10.name} (破10分)`
                                    : '無站位'}
                                </span>
                              </div>

                              <div className="rounded-lg bg-[#F4FAF8] p-1.5 text-[11px] text-[#212047]/80">
                                {a.viewNote}
                              </div>

                              {/* 個人雷達展開按鈕與快速前往個人攻略 */}
                              {a.assignedSeat && (
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => toggleGroupRadar(radarCardKey)}
                                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-black transition-all ${
                                      isRadarExpanded
                                        ? 'bg-[#212047] text-[#7ADAD0]'
                                        : 'bg-[#E6F5F1] text-[#212047] ring-1 ring-[#5BAE84]/40 hover:bg-[#5BAE84] hover:text-white'
                                    }`}
                                  >
                                    <span>
                                      {isRadarExpanded ? '收起本局個人雷達 ▴' : '展開本局個人雷達 ▾'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedParticipantId(a.participantId);
                                      setViewMode('individual');
                                    }}
                                    className="text-[11px] font-bold text-[#3F8E67] underline hover:text-[#212047]"
                                  >
                                    檢視 {a.participantName} 全 5 局雷達攻略 →
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* 展開後直接呈現與所有想看女孩相對位置的個人第一視角雷達 */}
                            {isRadarExpanded && cardPrimaryRadar && (
                              <VisualSeatRadarCard
                                radar={cardPrimaryRadar}
                                allRadars={cardAllRadars}
                                frontGirlInit={a.frontGirlInit}
                                frontGirlAfter10={a.frontGirlAfter10}
                                isFallbackFrontRadar={cardIsFallbackRadar}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* 閒置空位 */}
                    {setRes.unassignedSeats.length > 0 && (
                      <div className="mt-4 rounded-xl bg-white/70 p-3 text-xs text-[#212047]/70">
                        <span className="font-bold text-[#212047]">本局未指派空位：</span>
                        {setRes.unassignedSeats.map((s) => s.label).join('、')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ======================= 模式二：個人專屬換位攻略 ======================= */}
          {viewMode === 'individual' && selectedItinerary && (
            <div className="mt-5">
              {/* 參與者選擇膠囊清單 */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#212047]/10 pb-4">
                <span className="text-xs font-bold text-[#212047]">選擇朋友：</span>
                <div className="flex flex-wrap gap-2">
                  {planResult.participants.map((p) => {
                    const isSelected = p.id === currentParticipantId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedParticipantId(p.id)}
                        className={`flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-bold transition-all ${
                          isSelected
                            ? 'bg-[#212047] text-white shadow-xs ring-2 ring-[#5ECBC0]'
                            : 'bg-[#F4FAF8] text-[#212047] ring-1 ring-[#212047]/10 hover:bg-[#E6F5F1]'
                        }`}
                      >
                        <img
                          src={`./images/avatars/${(p.targetGirlIds && p.targetGirlIds[0]) || 'yuri'}.jpg`}
                          alt=""
                          className="h-5 w-5 rounded-full object-cover ring-1 ring-white/50"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                        <span>{p.name}</span>
                        {isSelected && (
                          <span className="rounded-full bg-[#5ECBC0]/30 px-1.5 py-0.2 text-[10px] text-[#7ADAD0]">
                            選定
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 選定參與者之個人資訊與快捷動作列 */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#212047] p-4 text-white shadow-xs sm:p-5">
                <div className="flex items-center gap-3.5">
                  <img
                    src={`./images/avatars/${selectedItinerary.targetGirl.id}.jpg`}
                    alt={selectedItinerary.targetGirl.name}
                    className="h-14 w-14 rounded-2xl object-cover ring-2 ring-[#5ECBC0]"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-black">
                        【{selectedItinerary.participant.name}】5 局換位行程表
                      </h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-bold text-white ${
                          selectedItinerary.goldenStatus === 'core_achieved' ||
                          selectedItinerary.goldenStatus === 'exempt'
                            ? 'bg-[#5BAE84]'
                            : selectedItinerary.goldenStatus === 'extended_only'
                              ? 'bg-amber-600'
                              : 'bg-rose-600'
                        }`}
                      >
                        加權滿意度 {selectedItinerary.totalScoreAvg} 分
                      </span>
                      <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono-num text-xs font-bold text-white/85">
                        全場換位 {selectedItinerary.moveCount} 次
                      </span>
                      {selectedItinerary.participant.role !== 'flex' && (
                        selectedItinerary.goldenStatus === 'core_achieved' ? (
                          <span className="rounded-md bg-[#E2B855]/20 px-2 py-0.5 text-xs font-bold text-[#E2B855] ring-1 ring-[#E2B855]/50">
                            前 3 局首推黃金區：{selectedItinerary.coreGoldenCount} 局
                            {selectedItinerary.extendedGoldenCount > 0
                              ? `（+延長 ${selectedItinerary.extendedGoldenCount} 局）`
                              : ''}
                          </span>
                        ) : selectedItinerary.goldenStatus === 'extended_only' ? (
                          <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-200 ring-1 ring-amber-400/60">
                            僅延長局達標（扣 {selectedItinerary.goldenPenaltyPoints} 分）
                          </span>
                        ) : selectedItinerary.goldenStatus === 'missed' ? (
                          <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-200 ring-1 ring-rose-400/60">
                            全 5 局首推黃金區未達成（扣 {selectedItinerary.goldenPenaltyPoints} 分）
                          </span>
                        ) : (
                          <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-white/70">
                            志願女孩本場未出席（免罰）
                          </span>
                        )
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/75">
                      <span>
                        {selectedItinerary.isPrimaryFallback
                          ? '本場遞補首推女孩：'
                          : '本場首推女孩：'}
                      </span>
                      <strong className="font-bold text-[#E2B855]">
                        #{selectedItinerary.targetGirl.number} {selectedItinerary.targetGirl.name}
                      </strong>
                      {selectedItinerary.isPrimaryFallback && (
                        <span className="rounded bg-amber-500/25 px-1.5 py-0.2 text-[10px] font-bold text-amber-200">
                          原首推未出席 · 自動遞補
                        </span>
                      )}
                      <span>·</span>
                      <span>{selectedItinerary.targetGirl.roleBadge}</span>
                    </div>
                    {selectedItinerary.goldenPenaltyPoints > 0 && (
                      <div className="mt-1.5 text-xs font-bold text-rose-300">
                        扣分明細：5 局加權均分（前 3 局 ×1.0、第 4–5 局 ×0.5）{selectedItinerary.rawScoreAvg} 分 -{' '}
                        {selectedItinerary.goldenStatus === 'extended_only'
                          ? `僅延長局達標輕扣 ${selectedItinerary.goldenPenaltyPoints} 分`
                          : `全 5 局未達首推黃金區重罰 ${selectedItinerary.goldenPenaltyPoints} 分`}{' '}
                        = {selectedItinerary.totalScoreAvg} 分
                      </div>
                    )}
                  </div>
                </div>

                {/* 個人圖卡與文字複製按鈕 */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyIndividualText}
                    className="rounded-full bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition-all hover:bg-white/20"
                  >
                    {copyIndividualSuccess
                      ? '已複製個人行程！'
                      : `複製 ${selectedItinerary.participant.name} 的文字攻略`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onGenerateIndividualCard(currentParticipantId)}
                    disabled={isGeneratingImage}
                    className="flex items-center gap-1.5 rounded-full bg-[#5BAE84] px-4 py-2 text-xs font-black text-white shadow-xs transition-all hover:bg-[#4FA87D]"
                  >
                    {isGeneratingImage && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    )}
                    <span>生成【{selectedItinerary.participant.name}】專屬圖卡</span>
                  </button>
                </div>
              </div>

              {/* 個人時序換位卡片列表 */}
              <div className="mt-6 space-y-4">
                {selectedItinerary.steps.map((step, idx) => {
                  const isMoved = step.needsMoveFromPrevSet;
                  return (
                    <div
                      key={step.setKey}
                      className={`relative overflow-hidden rounded-2xl border bg-white p-4 transition-all sm:p-5 ${
                        isMoved
                          ? 'border-amber-400/90 shadow-sm ring-1 ring-amber-300'
                          : 'border-[#212047]/10'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#212047]/10 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#212047] font-mono-num text-xs font-black text-[#5ECBC0]">
                            0{idx + 1}
                          </span>
                          <div>
                            <span className="font-mono-num text-xs font-black text-[#3F8E67]">
                              {step.setShortLabel}
                            </span>
                            <span className="ml-1.5 text-xs text-[#212047]/60">
                              （{step.setLabel}）
                            </span>
                          </div>
                        </div>

                        {/* 換位狀態醒目標籤 */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {step.isNoMoveLocked && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#212047] px-2.5 py-1 font-mono-num text-[11px] font-black text-[#7ADAD0] ring-1 ring-[#5ECBC0]/60">
                              <span>鎖定不換位（個人特殊選項）</span>
                            </span>
                          )}
                          {isMoved ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 font-mono-num text-xs font-black text-amber-900 ring-1 ring-amber-400">
                              <span>局間請起身換位</span>
                              <span className="text-amber-700">（由 {step.prevSeatLabel} 移入）</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F1] px-3 py-1 font-mono-num text-xs font-bold text-[#3F8E67]">
                              <span>✓ 本局續留原座</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 卡片主體 */}
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-center">
                        {/* 左：獲派席位 */}
                        <div className="sm:col-span-4">
                          <span className="block text-[11px] font-bold text-[#212047]/60">
                            本局就座席位：
                          </span>
                          <div className="mt-1 flex flex-wrap items-baseline gap-2">
                            <span className="text-2xl font-black text-[#212047]">
                              {step.assignedSeat ? step.assignedSeat.label : '候補 / 無席'}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                                step.rankLevel === 'perfect'
                                  ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {step.rankBadge}
                            </span>
                            {step.isPrimaryGoldenZone && (
                              <span className="rounded-md bg-[#E2B855]/25 px-2 py-0.5 text-xs font-black text-[#8A6100] ring-1 ring-[#E2B855]">
                                首推黃金區 · {step.goldenPeriodText}
                              </span>
                            )}
                            {step.comboBadge && (
                              <span className="rounded-md bg-fuchsia-100 px-2 py-0.5 text-xs font-black text-fuchsia-800 ring-1 ring-fuchsia-300">
                                {step.comboBadge}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 中：正前方女孩（雙時段完整呈現） */}
                        <div className="sm:col-span-5 rounded-xl border border-[#212047]/10 bg-[#F4FAF8] p-2.5">
                          <span className="block text-[11px] font-bold text-[#212047]/60">
                            本座正前方直視對象：
                          </span>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            {step.frontGirlInit ? (
                              <div className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 shadow-2xs ring-1 ring-[#212047]/10">
                                <img
                                  src={`./images/avatars/${step.frontGirlInit.id}.jpg`}
                                  alt=""
                                  className="h-6 w-6 rounded-full object-cover ring-1 ring-[#5BAE84]"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                                <div>
                                  <span className="block text-[10px] font-bold text-[#3F8E67]">0–10分 開局</span>
                                  <span className="text-xs font-black text-[#212047]">{step.frontGirlInit.name}</span>
                                </div>
                              </div>
                            ) : null}

                            {step.frontGirlAfter10 ? (
                              <div className="flex items-center gap-1.5 rounded-lg bg-white px-2 py-1 shadow-2xs ring-1 ring-[#212047]/10">
                                <img
                                  src={`./images/avatars/${step.frontGirlAfter10.id}.jpg`}
                                  alt=""
                                  className="h-6 w-6 rounded-full object-cover ring-1 ring-[#E2B855]"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                                <div>
                                  <span className="block text-[10px] font-bold text-[#B38318]">破10分 決勝</span>
                                  <span className="text-xs font-black text-[#212047]">{step.frontGirlAfter10.name}</span>
                                </div>
                              </div>
                            ) : null}

                            {!step.frontGirlInit && !step.frontGirlAfter10 && (
                              <span className="text-xs text-[#212047]/50">無對應站位女孩</span>
                            )}
                          </div>
                        </div>

                        {/* 右：首推視角分析 */}
                        <div className="sm:col-span-3 rounded-xl bg-[#F4FAF8] p-2.5 text-xs">
                          <span className="block font-bold text-[#212047]/70">
                            對 {selectedItinerary.targetGirl.name} 視角：
                          </span>
                          <p className="mt-0.5 text-[11px] font-medium text-[#212047]/90">
                            {step.viewNote}
                          </p>
                        </div>
                      </div>

                      {/* 觀眾面向球場看所有推雷達圖 */}
                      {step.targetGirlRadar && (
                        <VisualSeatRadarCard
                          radar={step.targetGirlRadar}
                          allRadars={step.allTargetGirlRadars}
                          frontGirlInit={step.frontGirlInit}
                          frontGirlAfter10={step.frontGirlAfter10}
                          isFallbackFrontRadar={step.isFallbackFrontRadar}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
