import React, { useMemo, useState } from 'react';
import {
  type CameraGearId,
  type ExpandedSetStation,
  type FullMatchPlanResult,
  type PlanSetKey,
  type SetPlanResult,
  type SolverStrategy,
  type TargetGirlRadarPill,
  CAMERA_GEAR_PROFILES,
  STRATEGY_CONFIGS,
  computeGearFovBounds,
  computeTargetGirlRadar,
  evaluateGearTrafficLight,
  expandMatchToFiveSets,
  formatPlanTextForSharing,
  getIndividualPlanItinerary,
  formatIndividualPlanText,
} from '../utils/seatPlannerEngine';
import { MAX_PHYSICAL_SEAT_COORD, toPhysicalSeatCoord } from '../data/schedule';
import { type AceVivaMember } from '../data/members';

/**
 * 全體換位總覽：單局 2F 全場座位與「誰看誰」圖說地圖
 * 精簡呈現「哪位朋友坐在哪個位置 → 看哪位女孩」，完全對齊 24 席 + 1.2 席樓梯物理座標
 */
const GroupSetVisualMap: React.FC<{
  setRes: SetPlanResult;
  station?: ExpandedSetStation;
  selectedGear: CameraGearId;
  onSelectGear: (gear: CameraGearId) => void;
}> = ({ setRes, station, selectedGear, onSelectGear }) => {
  const [phase, setPhase] = useState<'after10' | 'initial'>('after10');

  if (!station) return null;

  const gearProfile = CAMERA_GEAR_PROFILES[selectedGear];
  const assignedItems = setRes.assignments.filter((a) => a.assignedSeat !== null);
  if (assignedItems.length === 0) return null;

  // 1. 計算每位朋友的座位 X 座標與對應觀看的女孩（主推優先，未出席則以本座正前女孩代替）
  const rawSeatNodes = assignedItems
    .map((a) => {
      const seat = a.assignedSeat!;
      const rawSeatX =
        100 - (toPhysicalSeatCoord(seat.zone, seat.seat) / MAX_PHYSICAL_SEAT_COORD) * 100;
      const seatX = Math.max(7, Math.min(93, rawSeatX));
      const seatShort = seat.label.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, '');

      const primaryRadar = computeTargetGirlRadar(seat, a.targetGirlId, station);
      const fallbackGirl = phase === 'initial' ? a.frontGirlInit : a.frontGirlAfter10;

      let girl: AceVivaMember | null = null;
      let girlX = seatX;
      let seatsDiff = 99;
      let isFallback = false;

      if (primaryRadar) {
        const phaseData = phase === 'initial' ? primaryRadar.initial : primaryRadar.after10;
        girl = a.targetGirl;
        girlX = Math.max(8, Math.min(92, phaseData.targetXPercent));
        seatsDiff = phaseData.seatsToCoreCenter;
      } else if (fallbackGirl) {
        const fbRadar = computeTargetGirlRadar(seat, fallbackGirl.id, station);
        girl = fallbackGirl;
        if (fbRadar) {
          const fbPhase = phase === 'initial' ? fbRadar.initial : fbRadar.after10;
          girlX = Math.max(8, Math.min(92, fbPhase.targetXPercent));
          seatsDiff = fbPhase.seatsToCoreCenter;
        }
        isFallback = true;
      }

      const trafficLight = evaluateGearTrafficLight(seatsDiff, selectedGear);

      return {
        assignment: a,
        seatX,
        seatShort,
        girl,
        girlX,
        trafficLight,
        isFallback,
      };
    })
    .sort((x, y) => x.seatX - y.seatX);

  // 2. 下排朋友座位膠囊 3 層防撞（支援 8 人以上相鄰席位不重疊）
  const lastSeatXByTier: [number, number, number] = [-100, -100, -100];
  const seatNodes = rawSeatNodes.map((node) => {
    let chosenTier: 0 | 1 | 2 = 0;
    for (const tier of [0, 1, 2] as const) {
      if (node.seatX - lastSeatXByTier[tier] >= 16) {
        chosenTier = tier;
        break;
      }
      if (tier === 2) {
        chosenTier =
          lastSeatXByTier[0] <= lastSeatXByTier[1]
            ? lastSeatXByTier[0] <= lastSeatXByTier[2]
              ? 0
              : 2
            : lastSeatXByTier[1] <= lastSeatXByTier[2]
              ? 1
              : 2;
      }
    }
    lastSeatXByTier[chosenTier] = node.seatX;
    return { ...node, seatTier: chosenTier };
  });

  // 3. 上排被看女孩去重與 2 層防撞
  const girlMap = new Map<
    string,
    { girl: AceVivaMember; girlX: number; bestLight: 'green' | 'yellow' | 'red'; isFallbackOnly: boolean }
  >();
  const lightRank = { green: 2, yellow: 1, red: 0 } as const;
  seatNodes.forEach((n) => {
    if (!n.girl) return;
    const existing = girlMap.get(n.girl.id);
    if (!existing) {
      girlMap.set(n.girl.id, {
        girl: n.girl,
        girlX: n.girlX,
        bestLight: n.trafficLight,
        isFallbackOnly: n.isFallback,
      });
    } else {
      if (lightRank[n.trafficLight] > lightRank[existing.bestLight]) {
        existing.bestLight = n.trafficLight;
      }
      existing.isFallbackOnly = existing.isFallbackOnly && n.isFallback;
    }
  });

  const sortedGirls = Array.from(girlMap.values()).sort((a, b) => a.girlX - b.girlX);
  const lastGirlXByTier: [number, number] = [-100, -100];
  const girlNodes = sortedGirls.map((g) => {
    let tier: 0 | 1 = 0;
    if (g.girlX - lastGirlXByTier[0] < 14) {
      tier = lastGirlXByTier[1] < lastGirlXByTier[0] ? 1 : 0;
    }
    lastGirlXByTier[tier] = g.girlX;
    return { ...g, girlTier: tier };
  });

  const girlTierById = new Map(girlNodes.map((g) => [g.girl.id, g.girlTier]));

  return (
    <div className="mt-3 rounded-2xl bg-[#11152A] p-3 text-white shadow-inner ring-1 ring-[#5ECBC0]/20 sm:p-3.5">
      {/* 單行控制列：紅綠燈安全區圖例 + 全局器材切換 + 時段切換 */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5 text-[10px] font-bold text-white/80">
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>綠燈 ≤{gearProfile.greenSeats}席</span>
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>黃燈 ≤{gearProfile.yellowSeats}席</span>
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span>紅燈 &gt;{gearProfile.yellowSeats}席</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-full bg-white/10 p-0.5 font-mono-num text-[10px] font-black">
            {(['phone_flagship', 'dslr_24_70', 'dslr_70_200'] as CameraGearId[]).map((gId) => {
              const prof = CAMERA_GEAR_PROFILES[gId];
              return (
                <button
                  key={`map-gear-${gId}`}
                  type="button"
                  onClick={() => onSelectGear(gId)}
                  className={`rounded-full px-2 py-0.5 transition-colors ${
                    selectedGear === gId
                      ? 'bg-[#5ECBC0] text-[#11152A]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {prof.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="inline-flex shrink-0 rounded-full bg-white/10 p-0.5 text-[10px] font-black">
            <button
              type="button"
              onClick={() => setPhase('after10')}
              className={`rounded-full px-2.5 py-0.5 transition-all ${
                phase === 'after10'
                  ? 'bg-[#5ECBC0] text-[#11152A] shadow-xs'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              破 10 分
            </button>
            <button
              type="button"
              onClick={() => setPhase('initial')}
              className={`rounded-full px-2.5 py-0.5 transition-all ${
                phase === 'initial'
                  ? 'bg-[#E2B855] text-[#11152A] shadow-xs'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              0–10 分
            </button>
          </div>
        </div>
      </div>

      {/* 三區標示列 */}
      <div className="mb-1.5 grid grid-cols-3 gap-1 text-center text-[10px] font-black text-white/60">
        <div className="rounded bg-white/5 py-0.5">C 區 (24→1)</div>
        <div className="rounded bg-white/5 py-0.5">B 區 (24→1)</div>
        <div className="rounded bg-white/5 py-0.5">A 區 (24→1)</div>
      </div>

      {/* 全場視覺圖說畫布 */}
      <div className="relative h-52 w-full overflow-hidden rounded-xl border border-white/10 bg-[#0A0E1E]">
        {/* 區隔線（1.2 席樓梯位置） */}
        <div className="pointer-events-none absolute top-0 bottom-0 left-[33.1%] border-l border-dashed border-white/15" />
        <div className="pointer-events-none absolute top-0 bottom-0 left-[66.9%] border-l border-dashed border-white/15" />

        {/* 視線連線 SVG */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {seatNodes.map((n) => {
            if (!n.girl) return null;
            const gTier = girlTierById.get(n.girl.id) ?? 0;
            const targetY = gTier === 0 ? 18 : 34;
            const startY = n.seatTier === 0 ? 88 : n.seatTier === 1 ? 74 : 60;
            const strokeColor = n.isFallback
              ? '#94A3B8'
              : n.trafficLight === 'green'
                ? '#22C55E'
                : n.trafficLight === 'yellow'
                  ? '#F59E0B'
                  : '#EF4444';
            return (
              <line
                key={`${n.assignment.participantId}-${n.girl.id}`}
                x1={n.seatX}
                y1={startY}
                x2={n.girlX}
                y2={targetY}
                stroke={strokeColor}
                strokeWidth={n.trafficLight === 'green' ? '0.75' : '0.55'}
                strokeDasharray={n.trafficLight === 'green' ? undefined : '1.8 1.5'}
                strokeOpacity={n.trafficLight === 'green' ? '0.92' : '0.8'}
              />
            );
          })}
        </svg>

        {/* 上排：被觀看女孩頭像 Pin */}
        {girlNodes.map((g) => {
          const topClass = g.girlTier === 0 ? 'top-[8%]' : 'top-[24%]';
          return (
            <div
              key={g.girl.id}
              className={`absolute ${topClass} z-20 flex -translate-x-1/2 flex-col items-center`}
              style={{ left: `${g.girlX}%` }}
            >
              <div
                className={`h-8 w-8 overflow-hidden rounded-full bg-[#19203A] ring-2 ${
                  g.isFallbackOnly
                    ? 'ring-slate-400/70'
                    : g.bestLight === 'green'
                      ? 'ring-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.55)]'
                      : g.bestLight === 'yellow'
                        ? 'ring-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                        : 'ring-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.45)]'
                }`}
              >
                <img
                  src={`./images/avatars/${g.girl.id}.jpg`}
                  alt={g.girl.name}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
              <span className="mt-0.5 rounded bg-[#0A0E1E]/90 px-1 text-[9px] font-black whitespace-nowrap text-white">
                {g.girl.name}
              </span>
            </div>
          );
        })}

        {/* 下排：每位朋友座位 Pin（3 層防撞） */}
        {seatNodes.map((n) => {
          const bottomClass =
            n.seatTier === 0 ? 'bottom-[5%]' : n.seatTier === 1 ? 'bottom-[19%]' : 'bottom-[33%]';
          const isMoved = n.assignment.needsMoveFromPrevSet;
          return (
            <div
              key={n.assignment.participantId}
              className={`absolute ${bottomClass} z-30 -translate-x-1/2`}
              style={{ left: `${n.seatX}%` }}
            >
              <div
                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black whitespace-nowrap shadow-md ${
                  isMoved
                    ? 'bg-amber-400 text-[#11152A] ring-2 ring-amber-200/80'
                    : 'bg-white text-[#11152A] ring-2 ring-[#5ECBC0]/80'
                }`}
              >
                <span>{n.assignment.participantName}</span>
                <span className="rounded bg-[#11152A]/12 px-1 font-mono-num text-[9px]">
                  {n.seatShort}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 觀眾第一視角頭像雷達圖（100% 對齊 cheerleader_ace_viva 24 席 + 1.2 席樓梯物理座標與 3 層防撞演算法）
 */
const VisualSeatRadarCard: React.FC<{
  radar: TargetGirlRadarPill;
  allRadars?: TargetGirlRadarPill[];
  frontGirlInit: AceVivaMember | null;
  frontGirlAfter10: AceVivaMember | null;
  isFallbackFrontRadar?: boolean;
  selectedGear: CameraGearId;
  onSelectGear: (gear: CameraGearId) => void;
}> = ({
  radar,
  allRadars,
  frontGirlInit,
  frontGirlAfter10,
  isFallbackFrontRadar,
  selectedGear,
  onSelectGear,
}) => {
  const radarsList = allRadars && allRadars.length > 0 ? allRadars : [radar];
  const [scorePhase, setScorePhase] = useState<'after10' | 'initial'>('after10');
  const [focusedGirlId, setFocusedGirlId] = useState<string>(radar.targetGirlId);

  const activeRadar =
    radarsList.find((r) => r.targetGirlId === focusedGirlId) || radarsList[0] || radar;

  const activePhase = scorePhase === 'initial' ? activeRadar.initial : activeRadar.after10;

  const userX = activePhase.seatXPercent;
  const gearProfile = CAMERA_GEAR_PROFILES[selectedGear];
  const gearFov = computeGearFovBounds(radar.seatZone, radar.seatNumber, selectedGear);
  const activeTrafficLight = evaluateGearTrafficLight(activePhase.seatsToCoreCenter, selectedGear);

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

  const seatShortLabel = radar.seatLabel.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, '');
  const greenGradId = `fovGreen-${seatShortLabel}-${activeRadar.targetGirlId}-${scorePhase}-${selectedGear}`;
  const yellowGradId = `fovYellow-${seatShortLabel}-${activeRadar.targetGirlId}-${scorePhase}-${selectedGear}`;

  const formatPinDist = (signedOff: number, absDiff: number) => {
    if (signedOff === 0) return '▲0席';
    return signedOff < 0 ? `◀左${absDiff}席` : `右${absDiff}席▶`;
  };

  const trafficColorHex = (light: 'green' | 'yellow' | 'red') =>
    light === 'green' ? '#22C55E' : light === 'yellow' ? '#F59E0B' : '#EF4444';

  const trafficDotClass = (light: 'green' | 'yellow' | 'red') =>
    light === 'green'
      ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.85)]'
      : light === 'yellow'
        ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.85)]'
        : 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.85)]';

  return (
    <div className="mt-2.5 rounded-2xl border border-[#5ECBC0]/35 bg-[#181736] p-2.5 text-white shadow-inner sm:p-3.5">
      {/* 1. 頂部極簡圖說控制列：頭像切換 + 破10分 / 0-10分 分段切換 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {isFallbackFrontRadar && (
            <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-black text-rose-200 ring-1 ring-rose-400/50">
              主推未出席 · 顯示正前
            </span>
          )}
          {[...radarPins]
            .sort((a, b) => a.phase.seatsToCoreCenter - b.phase.seatsToCoreCenter)
            .map((p) => {
              const pLight = evaluateGearTrafficLight(p.phase.seatsToCoreCenter, selectedGear);
              const distLabel = formatPinDist(p.phase.signedSeatOffset, p.phase.seatsToCoreCenter);
              return (
                <button
                  key={`fav-strip-${p.item.targetGirlId}`}
                  type="button"
                  onClick={() => setFocusedGirlId(p.item.targetGirlId)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-0.5 font-mono-num text-[11px] font-extrabold transition-all ${
                    p.isActiveTarget
                      ? pLight === 'green'
                        ? 'bg-emerald-600 text-white ring-1 ring-white'
                        : pLight === 'yellow'
                          ? 'bg-amber-500 text-[#11152A] ring-1 ring-white'
                          : 'bg-rose-600 text-white ring-1 ring-white'
                      : pLight === 'green'
                        ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50 hover:bg-emerald-600 hover:text-white'
                        : pLight === 'yellow'
                          ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50 hover:bg-amber-500 hover:text-[#11152A]'
                          : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/50 hover:bg-rose-600 hover:text-white'
                  }`}
                >
                  <img
                    src={`./images/avatars/${p.item.targetGirlId}.jpg`}
                    alt={p.item.targetGirlName}
                    className="h-5 w-5 rounded-full object-cover ring-1 ring-white/40"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                  <span className={`h-2 w-2 rounded-full ${trafficDotClass(pLight)}`} />
                  <span>
                    {isFallbackFrontRadar ? p.item.targetGirlName : `${p.order}推 ${p.item.targetGirlName}`}
                  </span>
                  <span className="opacity-95">{distLabel}</span>
                </button>
              );
            })}
        </div>

        {/* 極簡雙時段分段切換 */}
        <div className="inline-flex shrink-0 rounded-full bg-white/10 p-0.5 font-mono-num text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setScorePhase('after10')}
            className={`rounded-full px-2.5 py-0.5 transition-all ${
              scorePhase === 'after10'
                ? 'bg-[#E2B855] text-[#212047] font-black'
                : 'text-white/75 hover:text-white'
            }`}
          >
            破10分
          </button>
          <button
            type="button"
            onClick={() => setScorePhase('initial')}
            className={`rounded-full px-2.5 py-0.5 transition-all ${
              scorePhase === 'initial'
                ? 'bg-[#5ECBC0] text-[#212047] font-black'
                : 'text-white/75 hover:text-white'
            }`}
          >
            0–10分
          </button>
        </div>
      </div>

      {/* 1.5 器材安全區切換與紅綠燈圖例 */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.06] px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {(['phone_flagship', 'dslr_24_70', 'dslr_70_200'] as CameraGearId[]).map((gId) => {
            const prof = CAMERA_GEAR_PROFILES[gId];
            const isGearActive = selectedGear === gId;
            return (
              <button
                key={gId}
                type="button"
                onClick={() => onSelectGear(gId)}
                className={`rounded-lg px-2 py-1 font-mono-num text-[10px] font-black transition-[background-color,color] duration-150 ${
                  isGearActive
                    ? 'bg-[#5ECBC0] text-[#11152A] shadow-xs'
                    : 'bg-white/5 text-white/75 hover:bg-white/15 hover:text-white'
                }`}
              >
                {prof.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono-num text-[10px] font-bold">
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>綠燈 ≤{gearProfile.greenSeats}席</span>
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            <span>黃燈 ≤{gearProfile.yellowSeats}席</span>
          </span>
          <span className="inline-flex items-center gap-1 text-rose-300">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span>紅燈 &gt;{gearProfile.yellowSeats}席</span>
          </span>
        </div>
      </div>

      {/* 2. 三區極簡橫樑（24→1） */}
      <div className="mt-2 grid grid-cols-3 gap-1 text-center font-mono-num text-[10px] font-bold">
        {(
          [
            { id: 'C', label: '◀ 2F C 區 (24→1)' },
            { id: 'B', label: '2F B 區 (24→1)' },
            { id: 'A', label: '2F A 區 (24→1) ▶' },
          ] as const
        ).map((zItem) => (
          <div
            key={zItem.id}
            className={`rounded-md py-0.5 whitespace-nowrap ${
              radar.seatLabel.startsWith(zItem.id)
                ? 'bg-[#5BAE84]/35 text-[#7ADAD0] ring-1 ring-[#5ECBC0]/70'
                : 'bg-white/[0.06] text-white/55'
            }`}
          >
            {zItem.label}
          </div>
        ))}
      </div>

      {/* 3. 紅綠燈光錐視角雷達畫布 */}
      <div className="relative mt-1.5 h-44 w-full overflow-hidden rounded-xl bg-[#212047]/95 ring-1 ring-white/15 sm:h-48">
        <div className="pointer-events-none absolute top-1 left-1/2 z-10 -translate-x-1/2 font-mono-num text-[9px] font-bold text-[#7ADAD0]/70">
          ▲ 1F 球場方向（{gearProfile.shortLabel} 安全區） ▲
        </div>

        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id={greenGradId} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#22C55E" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#22C55E" stopOpacity="0.12" />
            </linearGradient>
            <linearGradient id={yellowGradId} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* 紅燈警戒底區（黃燈扇形外側區域） */}
          <rect x="4" y="26" width="92" height="56" fill="rgba(239, 68, 68, 0.08)" />

          {/* 黃燈極限扇形區 */}
          <polygon
            points={`${userX},82 ${gearFov.yellowLeftX},26 ${gearFov.yellowRightX},26`}
            fill={`url(#${yellowGradId})`}
          />
          <line
            x1={userX}
            y1="82"
            x2={gearFov.yellowLeftX}
            y2="26"
            stroke="rgba(245, 158, 11, 0.65)"
            strokeWidth="0.6"
            strokeDasharray="1.8 1.5"
          />
          <line
            x1={userX}
            y1="82"
            x2={gearFov.yellowRightX}
            y2="26"
            stroke="rgba(245, 158, 11, 0.65)"
            strokeWidth="0.6"
            strokeDasharray="1.8 1.5"
          />

          {/* 綠燈安全核心扇形區 */}
          <polygon
            points={`${userX},82 ${gearFov.greenLeftX},26 ${gearFov.greenRightX},26`}
            fill={`url(#${greenGradId})`}
          />
          <line
            x1={userX}
            y1="82"
            x2={gearFov.greenLeftX}
            y2="26"
            stroke="rgba(34, 197, 94, 0.78)"
            strokeWidth="0.7"
          />
          <line
            x1={userX}
            y1="82"
            x2={gearFov.greenRightX}
            y2="26"
            stroke="rgba(34, 197, 94, 0.78)"
            strokeWidth="0.7"
          />

          {/* 區間樓梯分隔虛線 */}
          <line x1="33.33" y1="12" x2="33.33" y2="92" stroke="rgba(255,255,255,0.16)" strokeWidth="0.6" strokeDasharray="2 2" />
          <line x1="66.67" y1="12" x2="66.67" y2="92" stroke="rgba(255,255,255,0.16)" strokeWidth="0.6" strokeDasharray="2 2" />

          {/* 舞台線與觀眾席線 */}
          <line x1="4" y1="26" x2="96" y2="26" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
          <line x1="4" y1="82" x2="96" y2="82" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />

          {/* 觀眾視線射線（依紅綠燈安全區著色） */}
          {radarPins.map((pin) => {
            const pLight = evaluateGearTrafficLight(pin.phase.seatsToCoreCenter, selectedGear);
            const targetY = pin.rowTier === 0 ? '24' : pin.rowTier === 1 ? '40' : '55';
            return (
              <line
                key={`sight-${pin.item.targetGirlId}`}
                x1={userX}
                y1="82"
                x2={pin.pinX}
                y2={targetY}
                stroke={trafficColorHex(pLight)}
                strokeOpacity={pin.isActiveTarget ? '0.96' : '0.62'}
                strokeWidth={pin.isActiveTarget ? '2.0' : '1.25'}
                strokeDasharray={pLight === 'green' && pin.isActiveTarget ? undefined : '3 2.5'}
              />
            );
          })}
        </svg>

        {/* 舞台上所有女孩頭像 Pin（3 層防撞定位 + 紅綠燈狀態環） */}
        {radarPins.map((pin) => {
          const pLight = evaluateGearTrafficLight(pin.phase.seatsToCoreCenter, selectedGear);
          const distLabel = formatPinDist(pin.phase.signedSeatOffset, pin.phase.seatsToCoreCenter);
          const topClass =
            pin.rowTier === 0 ? 'top-[12%]' : pin.rowTier === 1 ? 'top-[30%]' : 'top-[47%]';
          return (
            <button
              key={`radar-pin-${pin.item.targetGirlId}`}
              type="button"
              onClick={() => setFocusedGirlId(pin.item.targetGirlId)}
              style={{ left: `${pin.pinX}%` }}
              className={`absolute ${topClass} flex -translate-x-1/2 flex-col items-center transition-all duration-200 ${
                pin.isActiveTarget ? 'z-30 scale-105' : 'z-20 opacity-95 hover:z-30 hover:scale-105'
              }`}
            >
              <div className="relative">
                <img
                  src={`./images/avatars/${pin.item.targetGirlId}.jpg`}
                  alt={pin.item.targetGirlName}
                  className={`h-8 w-8 rounded-full object-cover ring-2 sm:h-9 sm:w-9 ${
                    pLight === 'green'
                      ? 'ring-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.65)]'
                      : pLight === 'yellow'
                        ? 'ring-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                        : 'ring-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'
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
                className={`mt-0.5 rounded-full px-1.5 py-0.2 font-mono-num text-[9px] font-extrabold whitespace-nowrap sm:text-[10px] ${
                  pin.isActiveTarget
                    ? pLight === 'green'
                      ? 'bg-emerald-600 text-white ring-1 ring-white'
                      : pLight === 'yellow'
                        ? 'bg-amber-400 text-[#11152A] ring-1 ring-white'
                        : 'bg-rose-600 text-white ring-1 ring-white'
                    : pLight === 'green'
                      ? 'bg-[#18283A]/95 text-emerald-300 ring-1 ring-emerald-400/70'
                      : pLight === 'yellow'
                        ? 'bg-[#282218]/95 text-amber-300 ring-1 ring-amber-400/70'
                        : 'bg-[#2B1622]/95 text-rose-300 ring-1 ring-rose-500/70'
                }`}
              >
                {isFallbackFrontRadar ? pin.item.targetGirlName : `${pin.order}推 ${pin.item.targetGirlName}`} · {distLabel}
              </span>
            </button>
          );
        })}

        {/* 底部觀眾座位膠囊 */}
        <div
          style={{ left: `${Math.max(14, Math.min(86, userX))}%` }}
          className="absolute bottom-1.5 z-20 flex -translate-x-1/2 flex-col items-center"
        >
          <div className="rounded-full bg-white px-2.5 py-0.5 font-mono-num text-[10px] font-black text-[#212047] whitespace-nowrap shadow-md ring-2 ring-[#5ECBC0]">
            ▲ 你：{seatShortLabel}
          </div>
        </div>
      </div>

      {/* 4. 底部三種器材即時紅綠燈安全區對照 + 正前直視頭像 */}
      <div className="mt-2 flex flex-col gap-1.5 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-white/60">正前：</span>
            {frontGirlInit && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pr-2 pl-0.5 text-[10px] font-bold text-[#7ADAD0]">
                <img
                  src={`./images/avatars/${frontGirlInit.id}.jpg`}
                  alt=""
                  className="h-4 w-4 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <span>0–10分 {frontGirlInit.name}</span>
              </span>
            )}
            {frontGirlAfter10 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 py-0.5 pr-2 pl-0.5 text-[10px] font-bold text-[#FBBF24]">
                <img
                  src={`./images/avatars/${frontGirlAfter10.id}.jpg`}
                  alt=""
                  className="h-4 w-4 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <span>破10分 {frontGirlAfter10.name}</span>
              </span>
            )}
          </div>
          <span className="font-mono-num text-[10px] font-bold text-white/75">
            {activeRadar.targetGirlName}（{activePhase.seatsToCoreCenter} 席）：
            {activeTrafficLight === 'green'
              ? '綠燈安全區'
              : activeTrafficLight === 'yellow'
                ? '黃燈極限區'
                : '紅燈警戒區'}
          </span>
        </div>

        {/* 三器材同步亮燈對照列 */}
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white/[0.04] px-2.5 py-1 font-mono-num text-[10px]">
          <span className="font-bold text-white/55">各器材判定：</span>
          {(['phone_flagship', 'dslr_24_70', 'dslr_70_200'] as CameraGearId[]).map((gId) => {
            const prof = CAMERA_GEAR_PROFILES[gId];
            const light = evaluateGearTrafficLight(activePhase.seatsToCoreCenter, gId);
            const statusText = light === 'green' ? '安全' : light === 'yellow' ? '極限' : '警戒';
            return (
              <button
                key={`cmp-${gId}`}
                type="button"
                onClick={() => onSelectGear(gId)}
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
                  selectedGear === gId ? 'bg-white/15 text-white' : 'text-white/75 hover:bg-white/10'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${trafficDotClass(light)}`} />
                <span>{prof.shortLabel}</span>
                <span className="opacity-75">({statusText})</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * 依據參與者姓名回傳穩定高對比專屬代表色（對齊附圖色感並具備 WCAG AA 可讀性）
 */
export function getParticipantDisplayColor(name: string): string {
  const fixedMap: Record<string, string> = {
    麥坤: '#B45309',
    Keith: '#1D4ED8',
    Chu: '#0F766E',
    翔翔: '#A21CAF',
    阿傑: '#6D28D9',
    車車站姐: '#991B1B',
    翰翰: '#15803D',
    羅胖: '#5B21B6',
    YoYo: '#DC2626',
    仲廷朋友: '#475569',
    夏亞: '#475569',
  };
  if (fixedMap[name]) return fixedMap[name];
  const palette = [
    '#1D4ED8',
    '#0F766E',
    '#B45309',
    '#A21CAF',
    '#15803D',
    '#991B1B',
    '#6D28D9',
    '#0369A1',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}

/**
 * 附圖風格「座位 × 5 局」五局換位指示總表（處於附圖最終版時預設直接呈現原版附圖，並支援切換互動矩陣表點選個人雷達）
 */
const FiveSetMatrixTable: React.FC<{
  planResult: FullMatchPlanResult;
  onSelectParticipant: (participantId: string) => void;
}> = ({ planResult, onSelectParticipant }) => {
  const { heldSeats, sets, match, isLockedPreset, presetTitle, presetNotes, presetImageUrl } =
    planResult;
  const hasPresetImage = Boolean(isLockedPreset && presetImageUrl);
  const [displayMode, setDisplayMode] = useState<'image' | 'table'>('image');

  if (heldSeats.length === 0 || sets.length === 0) return null;

  const activeMode: 'image' | 'table' = hasPresetImage ? displayMode : 'table';

  const dateShort = match.dateLabel.split(' ')[0] || match.dateLabel;
  const headerTitle =
    presetTitle ||
    `${dateShort}｜五局換位指示表（${planResult.participants.length} 人 · ${STRATEGY_CONFIGS[planResult.strategy].label}）`;

  const hasToolVacancy = sets.some((s) => s.unassignedSeats.length > 0);
  const defaultNotes = [
    '每局結束後換位；女孩破 10 分換站時，座位不再更動。',
    hasToolVacancy
      ? '工具人空位為本局無人使用之可調度席位；點擊任一成員姓名可檢視個人 5 局雷達攻略。'
      : '點擊任一成員姓名可直接切換檢視其個人 5 局視角雷達與攻略圖卡。',
  ];
  const notes = presetNotes && presetNotes.length > 0 ? presetNotes : defaultNotes;

  const getSeatZoneBg = (zone: string) => {
    if (zone === 'A') return 'bg-[#EAF2FC] text-[#162A56]';
    if (zone === 'B') return 'bg-[#E9F6EE] text-[#14432C]';
    return 'bg-[#FEF3E2] text-[#6B3A0E]';
  };

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-[#161A36]/12 bg-[#FAFCFB] shadow-sm">
      {/* 深海藍場館表頭 */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#162A56] px-4 py-3.5 text-white sm:px-5">
        <div>
          <h3 className="text-base font-black tracking-tight sm:text-lg">{headerTitle}</h3>
          <p className="mt-0.5 text-xs text-[#C7D7EA]">
            {isLockedPreset
              ? '目前呈現最終確認版排位結果（修改座位、名單或點選上方策略即可改為 AI 即時演算）'
              : '由多起點 5 局聯合演算法即時計算（優先滿足前 3 局至少 2 局志願與單推緊跟）'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasPresetImage && (
            <div className="inline-flex rounded-xl bg-white/10 p-0.5 text-xs font-black">
              <button
                type="button"
                onClick={() => setDisplayMode('image')}
                className={`rounded-lg px-2.5 py-1 transition-[background-color,color] duration-150 ${
                  activeMode === 'image'
                    ? 'bg-[#5ECBC0] text-[#11152A]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                最終結果附圖
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('table')}
                className={`rounded-lg px-2.5 py-1 transition-[background-color,color] duration-150 ${
                  activeMode === 'table'
                    ? 'bg-[#5ECBC0] text-[#11152A]'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                互動矩陣表
              </button>
            </div>
          )}
          <span className="hidden font-mono-num text-xs font-bold text-[#7ADAD0] sm:inline">
            共 {heldSeats.length} 席 · {planResult.participants.length} 人
          </span>
        </div>
      </div>

      {/* 模式 A：直接呈現前次對話原版最終結果附圖 */}
      {activeMode === 'image' && presetImageUrl ? (
        <div className="bg-[#EEF2F7] p-3 sm:p-5">
          <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-[#161A36]/12 bg-white shadow-sm">
            <img
              src={presetImageUrl}
              alt={headerTitle}
              className="block h-auto w-full object-contain"
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525B7A]">
            <span>
              上方為本場最終確認排班結果圖；下方各局 2F 圖說地圖與個人 5 局雷達皆與此排位 100% 同步。
            </span>
            <a
              href={presetImageUrl}
              download={`${match.matchId}_五局換位最終結果.png`}
              className="font-bold text-[#162A56] underline hover:text-[#2AB7A9]"
            >
              下載本場最終附圖
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* 模式 B：橫向可滑動響應式互動矩陣表 */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-center">
              <thead>
                <tr className="bg-[#1F3A6D] text-xs font-black text-white sm:text-sm">
                  <th className="w-24 border-r border-white/15 px-3 py-2.5 sm:w-28">座位</th>
                  {sets.map((s) => (
                    <th
                      key={s.setKey}
                      className="border-r border-white/15 px-2.5 py-2.5 last:border-r-0"
                    >
                      <span>{s.setShortLabel}</span>
                      {!s.isGuaranteedSet && (
                        <span className="ml-1 text-[11px] font-medium text-[#BFD4EE]">(延)</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#161A36]/10 text-sm">
                {heldSeats.map((seat) => (
                  <tr
                    key={seat.key}
                    className="bg-white transition-colors duration-150 hover:bg-[#F4FAF8]"
                  >
                    <td
                      className={`border-r border-[#161A36]/10 px-3 py-2.5 font-mono-num text-sm font-black whitespace-nowrap ${getSeatZoneBg(
                        seat.zone
                      )}`}
                    >
                      {seat.label}
                    </td>
                    {sets.map((setRes) => {
                      const hasMidSwapInSet = setRes.assignments.some((a) => a.needsMidSetSwap);
                      const assignedInit = setRes.assignments.find(
                        (a) => a.assignedSeat?.key === seat.key
                      );
                      const assignedAfter = hasMidSwapInSet
                        ? setRes.assignments.find(
                            (a) =>
                              (a.after10AssignedSeat?.key ?? a.assignedSeat?.key) === seat.key
                          )
                        : assignedInit;

                      if (!assignedInit && !assignedAfter) {
                        return (
                          <td
                            key={`${seat.key}-${setRes.setKey}`}
                            className="border-r border-[#161A36]/8 px-2 py-2.5 text-xs font-semibold text-[#64748B] last:border-r-0"
                          >
                            工具人空位
                          </td>
                        );
                      }

                      // 若本局有局中換位（破 10 分 / 第 5 局 8 分）且前後半段坐此席位的人不同，清楚分兩列顯示
                      if (
                        hasMidSwapInSet &&
                        assignedInit?.participantId !== assignedAfter?.participantId
                      ) {
                        const splitTag = setRes.setKey === 'set5' ? '8分後' : '破10分';
                        return (
                          <td
                            key={`${seat.key}-${setRes.setKey}`}
                            className="border-r border-[#161A36]/8 px-1.5 py-1.5 last:border-r-0"
                          >
                            <div className="flex flex-col items-center gap-0.5 leading-tight">
                              {assignedInit ? (
                                <button
                                  type="button"
                                  onClick={() => onSelectParticipant(assignedInit.participantId)}
                                  className="rounded px-1.5 py-0.5 text-xs font-black hover:bg-[#161A36]/5"
                                  style={{
                                    color: getParticipantDisplayColor(assignedInit.participantName),
                                  }}
                                >
                                  {assignedInit.participantName}
                                </button>
                              ) : (
                                <span className="text-[10px] font-semibold text-[#64748B]">空位</span>
                              )}
                              <div className="flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 ring-1 ring-amber-200/80">
                                <span className="text-[9px] font-bold text-amber-800">
                                  {splitTag}
                                </span>
                                {assignedAfter ? (
                                  <button
                                    type="button"
                                    onClick={() => onSelectParticipant(assignedAfter.participantId)}
                                    className="text-xs font-black hover:underline"
                                    style={{
                                      color: getParticipantDisplayColor(
                                        assignedAfter.participantName
                                      ),
                                    }}
                                  >
                                    {assignedAfter.participantName}
                                  </button>
                                ) : (
                                  <span className="text-[10px] font-semibold text-[#64748B]">
                                    空位
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                        );
                      }

                      const assigned = assignedInit || assignedAfter!;
                      const color = getParticipantDisplayColor(assigned.participantName);
                      return (
                        <td
                          key={`${seat.key}-${setRes.setKey}`}
                          className="border-r border-[#161A36]/8 px-2 py-2 last:border-r-0"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectParticipant(assigned.participantId)}
                            title={`點擊檢視 ${assigned.participantName} 的個人 5 局雷達（本局正前：${
                              assigned.frontGirlAfter10?.name || assigned.frontGirlInit?.name || '無'
                            }）`}
                            className="inline-flex items-center justify-center rounded-lg px-2 py-1 text-sm font-black transition-[background-color,transform] duration-150 hover:-translate-y-0.5 hover:bg-[#161A36]/5"
                            style={{ color }}
                          >
                            {assigned.participantName}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 底部規則說明列 */}
          <div className="border-t border-[#161A36]/10 bg-[#F3F6FA] px-4 py-3 text-xs leading-relaxed text-[#334155] sm:px-5">
            <ul className="space-y-0.5 font-medium">
              {notes.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

interface PlanResultsSectionProps {
  planResult: FullMatchPlanResult;
  strategy: SolverStrategy;
  onStrategyChange: (strategy: SolverStrategy) => void;
  allowMidSetSwap?: boolean;
  onToggleMidSetSwap?: (nextAllow: boolean) => void;
  strategyPlans: Record<SolverStrategy, FullMatchPlanResult>;
  hasLockedPreset?: boolean;
  isUsingLockedPreset?: boolean;
  onUseLockedPreset?: () => void;
  onGenerateImageCard: () => void;
  onGenerateIndividualCard: (participantId: string) => void;
  isGeneratingImage: boolean;
}

export const PlanResultsSection: React.FC<PlanResultsSectionProps> = ({
  planResult,
  strategy,
  onStrategyChange,
  allowMidSetSwap = false,
  onToggleMidSetSwap,
  strategyPlans,
  hasLockedPreset,
  isUsingLockedPreset,
  onUseLockedPreset,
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

  // 全局拍攝器材視野模式（僅於座位雷達視覺化呈現時生效，完全不介入排班演算法計算，且一次同步全局所有雷達）
  const [selectedGear, setSelectedGear] = useState<CameraGearId>('phone_flagship');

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
    <section className="arena-surface rounded-3xl p-4 sm:p-7">
      {/* 頂部標題與主模式切換 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#161A36]/10 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="icon-medallion h-12 w-12 shrink-0 sm:h-14 sm:w-14">
            <img
              src="./images/icons/icon-radar.jpg"
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h2 className="text-xl font-black tracking-tight text-[#161A36] sm:text-2xl">
              即時最佳換位結果與個人攻略
            </h2>
            <p className="mt-0.5 text-sm text-[#525B7A]">
              切換全體圖說總覽或個人 5 局雷達，直接匯出分享圖卡
            </p>
          </div>
        </div>

        {/* 模式切換分段控制 */}
        <div className="flex items-center rounded-2xl bg-[#EAF3F1] p-1">
          <button
            type="button"
            onClick={() => setViewMode('group')}
            className={`rounded-xl px-4 py-2 text-sm font-black transition-[background-color,color] duration-200 ${
              viewMode === 'group'
                ? 'bg-[#161A36] text-white shadow-xs'
                : 'text-[#525B7A] hover:text-[#161A36]'
            }`}
          >
            全體換位總覽
          </button>
          <button
            type="button"
            onClick={() => setViewMode('individual')}
            className={`rounded-xl px-4 py-2 text-sm font-black transition-[background-color,color] duration-200 ${
              viewMode === 'individual'
                ? 'bg-[#161A36] text-white shadow-xs'
                : 'text-[#525B7A] hover:text-[#161A36]'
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
          {/* 排位策略模式切換列（支援附圖確認版與升級後 5 局聯合演算即時對比） */}
          <div className="mt-5 rounded-2xl border border-[#161A36]/10 bg-[#EAF3F1]/65 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-black text-[#161A36]">
                排位模式與演算法對比
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {hasLockedPreset && onUseLockedPreset && (
                  <button
                    type="button"
                    onClick={onUseLockedPreset}
                    className={`rounded-xl px-3 py-1 text-xs font-black transition-[background-color,color] duration-200 ${
                      isUsingLockedPreset
                        ? 'bg-[#162A56] text-[#7ADAD0] shadow-xs'
                        : 'bg-white text-[#161A36] ring-1 ring-[#161A36]/15 hover:bg-[#162A56] hover:text-white'
                    }`}
                  >
                    {isUsingLockedPreset ? '目前：附圖協調確認版' : '切回附圖協調確認版'}
                  </button>
                )}
                {onToggleMidSetSwap && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3 py-1 text-xs font-black text-[#161A36] ring-1 ring-[#161A36]/15">
                    <input
                      type="checkbox"
                      checked={allowMidSetSwap}
                      onChange={(e) => onToggleMidSetSwap(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#2AB7A9]"
                    />
                    <span>允許局中破 10 分換位</span>
                  </label>
                )}
                <span className="text-xs font-medium text-[#525B7A]">
                  {isUsingLockedPreset
                    ? '點選下方任一策略或勾選破 10 分換位即可改以即時演算法重算（附圖確認版維持原排版）'
                    : STRATEGY_CONFIGS[strategy].description}
                </span>
              </div>
            </div>
            <p className="mt-1.5 text-[11px] font-medium text-[#525B7A]">
              演算法權重：第 1、3、4 局重 11–25 分 · 第 2 局重開局 1–12 分（防 21 分提早離場） · 第 5 局 15 分制 8 分換位（極致視野自動允許第 5 局頻繁換位） · 跨區狙擊走廊（A21–24↔B 小號、C1–4↔B 大號）
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(['balanced', 'max_view', 'min_moves'] as SolverStrategy[]).map((modeKey) => {
                const cfg = STRATEGY_CONFIGS[modeKey];
                const summary = strategyPlans[modeKey]?.goldenSummary;
                const isActive = !isUsingLockedPreset && strategy === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    onClick={() => onStrategyChange(modeKey)}
                    className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-[background-color,border-color,color] duration-200 ${
                      isActive
                        ? 'border-[#161A36] bg-[#161A36] text-white shadow-sm ring-2 ring-[#5ECBC0]/60'
                        : 'border-[#161A36]/12 bg-white text-[#161A36] hover:border-[#2AB7A9] hover:bg-[#F4FAF8]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-black">
                        {cfg.label}
                      </span>
                      {summary && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono-num text-[11px] font-black ${
                            isActive
                              ? 'bg-white/15 text-[#E6B64E]'
                              : 'bg-[#EAF3F1] text-[#161A36]/80'
                          }`}
                        >
                          換位 {summary.totalMoves} 次
                        </span>
                      )}
                    </div>
                    {summary && (
                      <div
                        className={`flex flex-wrap items-center gap-1.5 font-mono-num text-xs font-bold ${
                          isActive ? 'text-white/85' : 'text-[#525B7A]'
                        }`}
                      >
                        <span>
                          前 3 局 ≥2 局：{summary.coreTwoSatisfiedCount ?? summary.coreAchievedCount}/{summary.eligibleFanCount}
                        </span>
                        <span>·</span>
                        <span>最低 {summary.minFinalScore} 分</span>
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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#EAF3F1]/70 p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#161A36]">局數檢視：</span>
                  <div className="inline-flex flex-wrap rounded-xl bg-white p-1 ring-1 ring-[#161A36]/10">
                    <button
                      type="button"
                      onClick={() => setActiveSetKey('all')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-[background-color,color] duration-200 ${
                        activeSetKey === 'all'
                          ? 'bg-[#161A36] text-white shadow-xs'
                          : 'text-[#525B7A] hover:text-[#161A36]'
                      }`}
                    >
                      全場 5 局總覽
                    </button>
                    {planResult.sets.map((s) => (
                      <button
                        key={s.setKey}
                        type="button"
                        onClick={() => setActiveSetKey(s.setKey)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-[background-color,color] duration-200 ${
                          activeSetKey === s.setKey
                            ? 'bg-[#161A36] text-white shadow-xs'
                            : 'text-[#525B7A] hover:text-[#161A36]'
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
                    className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#161A36] ring-1 ring-[#161A36]/15 transition-colors duration-200 hover:bg-[#EAF3F1]"
                  >
                    {copyTextSuccess ? '已複製 LINE 文字' : '複製 LINE 文字'}
                  </button>
                  <button
                    type="button"
                    onClick={onGenerateImageCard}
                    disabled={isGeneratingImage}
                    className="flex items-center gap-1.5 rounded-xl bg-[#161A36] px-4 py-2 text-xs font-black text-white shadow-xs transition-colors duration-200 hover:bg-[#232952]"
                  >
                    {isGeneratingImage && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    )}
                    <span>匯出五局換位指示圖</span>
                  </button>
                </div>
              </div>

              {/* 附圖風格「座位 × 5 局」五局換位指示總表 */}
              <FiveSetMatrixTable
                planResult={planResult}
                onSelectParticipant={(pId) => {
                  setSelectedParticipantId(pId);
                  setViewMode('individual');
                }}
              />

              {/* 精簡版全場狀態摘要列 */}
              {planResult.goldenSummary && planResult.goldenSummary.eligibleFanCount > 0 && (
                <div
                  className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-bold ${
                    (planResult.goldenSummary.coreTwoSatisfiedCount ?? 0) >=
                    planResult.goldenSummary.eligibleFanCount
                      ? 'border-emerald-300 bg-emerald-50/80 text-emerald-900'
                      : 'border-amber-300 bg-amber-50/90 text-amber-950'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono-num text-[11px] font-black text-white ${
                        (planResult.goldenSummary.coreTwoSatisfiedCount ?? 0) >=
                        planResult.goldenSummary.eligibleFanCount
                          ? 'bg-[#2AB7A9]'
                          : 'bg-amber-600'
                      }`}
                    >
                      前 3 局 ≥2 局滿足 {planResult.goldenSummary.coreTwoSatisfiedCount ?? planResult.goldenSummary.coreAchievedCount}/{planResult.goldenSummary.eligibleFanCount}
                    </span>
                    <span className="font-mono-num text-[11px] text-[#161A36]/80">
                      3/3 全滿 {planResult.goldenSummary.coreThreeSatisfiedCount ?? 0} 人 · 總換位 {planResult.goldenSummary.totalMoves} 次 · 最低 {planResult.goldenSummary.minFinalScore} 分
                    </span>
                  </div>
                  {(planResult.goldenSummary.extendedOnlyParticipantNames.length > 0 ||
                    planResult.goldenSummary.missingGoldenParticipantNames.length > 0) && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {planResult.goldenSummary.extendedOnlyParticipantNames.length > 0 && (
                        <span className="rounded bg-amber-200/70 px-1.5 py-0.5 text-amber-900">
                          僅延長達標：{planResult.goldenSummary.extendedOnlyParticipantNames.join('、')}
                        </span>
                      )}
                      {planResult.goldenSummary.missingGoldenParticipantNames.length > 0 && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-rose-700">
                          首推未進正前：{planResult.goldenSummary.missingGoldenParticipantNames.join('、')}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 各局換位結果卡片清單（圖說優先：誰 → 位置 → 看誰） */}
              <div className="mt-5 space-y-5">
                {displayedSets.map((setRes) => {
                  const setStation = expandedMatchSets.find((s) => s.setKey === setRes.setKey);
                  return (
                    <div
                      key={setRes.setKey}
                      className={`overflow-hidden rounded-2xl border p-3.5 sm:p-4 ${
                        setRes.isGuaranteedSet
                          ? 'border-[#212047]/10 bg-[#F4FAF8]'
                          : 'border-dashed border-[#212047]/20 bg-[#F8FAFC]'
                      }`}
                    >
                      {/* 單行局數標頭 */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-black text-white ${
                              setRes.isGuaranteedSet ? 'bg-[#5BAE84]' : 'bg-slate-500'
                            }`}
                          >
                            {setRes.setShortLabel}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              setRes.isGuaranteedSet
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {setRes.isGuaranteedSet ? '必打 ×1.0' : '延長 ×0.5'}
                          </span>
                        </div>
                        {setRes.unassignedSeats.length > 0 && (
                          <span className="text-[11px] font-bold text-[#212047]/55">
                            空位：
                            {setRes.unassignedSeats
                              .map((s) => s.label.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, ''))
                              .join('、')}
                          </span>
                        )}
                      </div>

                      {/* 全場 2F 座位與「誰看誰」圖說地圖 */}
                      <GroupSetVisualMap
                        setRes={setRes}
                        station={setStation}
                        selectedGear={selectedGear}
                        onSelectGear={setSelectedGear}
                      />

                      {/* 極簡「誰 → 座位 → 看誰」圖說膠囊列 */}
                      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                        {setRes.assignments.map((a) => {
                          const isMoved = a.needsMoveFromPrevSet;
                          const radarCardKey = `${setRes.setKey}_${a.participantId}`;
                          const isRadarExpanded = Boolean(expandedGroupRadars[radarCardKey]);
                          const participantObj = planResult.participants.find(
                            (p) => p.id === a.participantId
                          );
                          const seatShort = a.assignedSeat
                            ? a.assignedSeat.label.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, '')
                            : '無座';
                          const prevSeatShort = a.prevSeatLabel
                            ? a.prevSeatLabel.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, '')
                            : '';
                          const isAbsent = a.hasAnyAttendingTarget === false;
                          const frontGirl = a.frontGirlAfter10 || a.frontGirlInit;
                          const showSeparateFront =
                            Boolean(frontGirl) &&
                            (isAbsent || frontGirl?.id !== a.targetGirl.id);

                          let cardPrimaryRadar: TargetGirlRadarPill | undefined = undefined;
                          let cardAllRadars: TargetGirlRadarPill[] = [];
                          let cardIsFallbackRadar = false;
                          if (isRadarExpanded && setStation && a.assignedSeat) {
                            const orderedGirlIds = [
                              ...(participantObj?.targetGirlIds || [a.targetGirlId]),
                            ];
                            if (!orderedGirlIds.includes(a.targetGirlId)) {
                              orderedGirlIds.push(a.targetGirlId);
                            }
                            orderedGirlIds.forEach((gId, gIdx) => {
                              const r = computeTargetGirlRadar(a.assignedSeat, gId, setStation);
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
                                const r = computeTargetGirlRadar(a.assignedSeat, gId, setStation);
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
                              className={`rounded-xl border bg-white px-3 py-2.5 transition-all ${
                                isRadarExpanded ? 'md:col-span-2 ring-2 ring-[#5ECBC0]/70' : ''
                              } ${
                                isMoved
                                  ? 'border-amber-400/80 ring-1 ring-amber-200'
                                  : 'border-[#212047]/10'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                {/* 核心圖說：誰 [位置] → 看誰 */}
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-black text-[#212047]">
                                    {a.participantName}
                                  </span>
                                  <span className="rounded-lg bg-[#212047] px-2 py-0.5 font-mono-num text-xs font-black text-white">
                                    {seatShort}
                                  </span>
                                  {a.needsMidSetSwap && a.after10AssignedSeat && (
                                    <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-mono-num text-[10px] font-black text-amber-900 ring-1 ring-amber-300">
                                      ⇄ {a.midSetSwapLabel || '破10分換位'} →{' '}
                                      {a.after10AssignedSeat.label
                                        .replace(/\s*區\s*/g, '')
                                        .replace(/\s*號\s*/g, '')}
                                    </span>
                                  )}
                                  {isMoved ? (
                                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-800">
                                      ⇄ 自 {prevSeatShort}
                                    </span>
                                  ) : a.isNoMoveLocked ? (
                                    <span className="rounded bg-[#212047]/10 px-1.5 py-0.5 text-[10px] font-black text-[#212047]">
                                      鎖定
                                    </span>
                                  ) : null}

                                  <span className="text-xs font-black text-[#212047]/35">→</span>

                                  {/* 看誰（頭像 + 姓名） */}
                                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F4FAF8] py-0.5 pr-2 pl-0.5 ring-1 ring-[#212047]/10">
                                    <img
                                      src={`./images/avatars/${a.targetGirl.id}.jpg`}
                                      alt={a.targetGirl.name}
                                      className={`h-6 w-6 rounded-full object-cover ${
                                        isAbsent
                                          ? 'grayscale opacity-60 ring-1 ring-rose-400'
                                          : a.isPrimaryGoldenZone
                                            ? 'ring-2 ring-[#5BAE84]'
                                            : 'ring-1 ring-[#212047]/20'
                                      }`}
                                      onError={(e) => {
                                        (e.target as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                    <span className="text-xs font-black text-[#212047]">
                                      {a.targetGirl.name}
                                    </span>
                                    {isAbsent ? (
                                      <span className="rounded bg-rose-100 px-1 text-[9px] font-black text-rose-700">
                                        未出席
                                      </span>
                                    ) : a.isPrimaryGoldenZone ? (
                                      <span className="rounded bg-emerald-100 px-1 text-[9px] font-black text-emerald-800">
                                        ★ 黃金區
                                      </span>
                                    ) : null}
                                  </div>

                                  {/* 若正前直視女孩與目標不同，補上極簡正前頭像 */}
                                  {showSeparateFront && frontGirl && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-0.5 pr-2 pl-0.5 text-[10px] font-bold text-[#212047]/75">
                                      <img
                                        src={`./images/avatars/${frontGirl.id}.jpg`}
                                        alt={frontGirl.name}
                                        className="h-4 w-4 rounded-full object-cover"
                                        onError={(e) => {
                                          (e.target as HTMLElement).style.display = 'none';
                                        }}
                                      />
                                      <span>正前 {frontGirl.name}</span>
                                    </span>
                                  )}
                                </div>

                                {/* 右側極簡操作：雷達展開 + 個人頁 */}
                                {a.assignedSeat && (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => toggleGroupRadar(radarCardKey)}
                                      className={`rounded-full px-2.5 py-1 text-[10px] font-black transition-all ${
                                        isRadarExpanded
                                          ? 'bg-[#212047] text-[#7ADAD0]'
                                          : 'bg-[#E6F5F1] text-[#212047] hover:bg-[#5BAE84] hover:text-white'
                                      }`}
                                    >
                                      {isRadarExpanded ? '收起 ▴' : '雷達 ▾'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedParticipantId(a.participantId);
                                        setViewMode('individual');
                                      }}
                                      className="rounded-full px-2 py-1 text-[10px] font-bold text-[#3F8E67] hover:bg-[#E6F5F1]"
                                    >
                                      攻略 →
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* 展開後呈現個人第一視角雷達 */}
                              {isRadarExpanded && cardPrimaryRadar && (
                                <VisualSeatRadarCard
                                  radar={cardPrimaryRadar}
                                  allRadars={cardAllRadars}
                                  frontGirlInit={a.frontGirlInit}
                                  frontGirlAfter10={a.frontGirlAfter10}
                                  isFallbackFrontRadar={cardIsFallbackRadar}
                                  selectedGear={selectedGear}
                                  onSelectGear={setSelectedGear}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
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

              {/* 全局座位雷達拍攝器材視野切換列（一次同步 5 局所有雷達紅綠燈安全區，不影響排班） */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#161A36]/12 bg-[#141833] px-4 py-2.5 text-white">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-black text-[#7ADAD0]">全局雷達視野器材：</span>
                  <span className="text-[11px] text-white/70">
                    {CAMERA_GEAR_PROFILES[selectedGear].description}
                  </span>
                </div>
                <div className="inline-flex flex-wrap rounded-xl bg-white/10 p-0.5 font-mono-num text-xs font-black">
                  {(['phone_flagship', 'dslr_24_70', 'dslr_70_200'] as CameraGearId[]).map(
                    (gId) => (
                      <button
                        key={`ind-global-gear-${gId}`}
                        type="button"
                        onClick={() => setSelectedGear(gId)}
                        className={`rounded-lg px-2.5 py-1 transition-colors ${
                          selectedGear === gId
                            ? 'bg-[#5ECBC0] text-[#11152A]'
                            : 'text-white/80 hover:text-white'
                        }`}
                      >
                        {CAMERA_GEAR_PROFILES[gId].shortLabel}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* 個人時序換位卡片列表（精簡圖說為主，強調主推是否出現與本局加權分數） */}
              <div className="mt-5 space-y-3.5">
                {selectedItinerary.steps.map((step, idx) => {
                  const isMoved = step.needsMoveFromPrevSet;
                  const weightedScore = Math.round(step.score * step.weight * 10) / 10;
                  const oshiPresent = !step.isFallbackFrontRadar && selectedItinerary.hasAnyAttendingTarget;

                  return (
                    <div
                      key={step.setKey}
                      className={`relative overflow-hidden rounded-2xl border bg-white p-3.5 transition-all sm:p-4 ${
                        isMoved
                          ? 'border-amber-400/90 shadow-sm ring-1 ring-amber-300'
                          : 'border-[#212047]/10'
                      }`}
                    >
                      {/* 單列精簡聚焦標頭：局數 + 座位 + 主推是否出現 + 本局加權分數 + 換位狀態 */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono-num text-xs font-black ${
                              step.isGuaranteedSet
                                ? 'bg-[#212047] text-[#5ECBC0]'
                                : 'bg-slate-600 text-white'
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <span className="font-mono-num text-sm font-black text-[#212047]">
                            {step.setShortLabel}
                          </span>
                          <span className="rounded-lg bg-[#5ECBC0]/20 px-2.5 py-0.5 font-mono-num text-base font-black text-[#212047] ring-1 ring-[#5BAE84]/40">
                            {step.assignedSeat ? step.assignedSeat.label : '候補 / 無席'}
                          </span>

                          {/* 強調 1：主推是否有出現 */}
                          {oshiPresent ? (
                            step.isPrimaryGoldenZone ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#E2B855]/25 px-2.5 py-0.5 text-xs font-black text-[#8A6100] ring-1 ring-[#E2B855]">
                                ★ 主推【{selectedItinerary.targetGirl.name}】正前黃金區（{step.goldenPeriodText}）
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800 ring-1 ring-emerald-300">
                                ✓ {selectedItinerary.isPrimaryFallback ? '遞補主推' : '主推'}【{selectedItinerary.targetGirl.name}】有登場
                              </span>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-700 ring-1 ring-rose-300">
                              ✕ 主推【{selectedItinerary.targetGirl.name}】本場未出席
                            </span>
                          )}

                          {step.comboBadge && (
                            <span className="rounded-full bg-fuchsia-100 px-2 py-0.5 text-[11px] font-black text-fuchsia-800 ring-1 ring-fuchsia-300">
                              {step.comboBadge}
                            </span>
                          )}

                          {/* 強調 2：本局加權分數 */}
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#212047] px-2.5 py-0.5 font-mono-num text-xs font-black text-white">
                            <span>本局 {step.score} 分</span>
                            <span className="text-[#7ADAD0]">×{step.weight}</span>
                            <span className="text-[#E2B855]">＝ {weightedScore}</span>
                          </span>
                        </div>

                        {/* 換位狀態醒目標籤 */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {step.isNoMoveLocked && (
                            <span className="rounded-full bg-[#212047] px-2.5 py-0.5 font-mono-num text-[11px] font-black text-[#7ADAD0] ring-1 ring-[#5ECBC0]/60">
                              鎖定不換位
                            </span>
                          )}
                          {isMoved ? (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono-num text-xs font-black text-amber-900 ring-1 ring-amber-400">
                              換位（由 {step.prevSeatLabel}）
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#E6F5F1] px-2.5 py-0.5 font-mono-num text-xs font-bold text-[#3F8E67]">
                              ✓ 續留原座
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 觀眾面向球場圖說雷達 */}
                      {step.targetGirlRadar && (
                        <VisualSeatRadarCard
                          radar={step.targetGirlRadar}
                          allRadars={step.allTargetGirlRadars}
                          frontGirlInit={step.frontGirlInit}
                          frontGirlAfter10={step.frontGirlAfter10}
                          isFallbackFrontRadar={step.isFallbackFrontRadar}
                          selectedGear={selectedGear}
                          onSelectGear={setSelectedGear}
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
    </section>
  );
};
