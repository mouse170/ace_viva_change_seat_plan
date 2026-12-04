import { type FullMatchPlanResult } from './seatPlannerEngine';
import { MEMBERS } from '../data/members';

/**
 * 載入圖片快取輔助函式
 */
const imageCache = new Map<string, HTMLImageElement>();

function preloadImage(src: string): Promise<HTMLImageElement | null> {
  if (imageCache.has(src)) {
    const cached = imageCache.get(src)!;
    if (cached.complete && cached.naturalWidth > 0) return Promise.resolve(cached);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = src;
  });
}

/**
 * 繪製圓角矩形
 */
function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fillColor?: string,
  strokeColor?: string,
  strokeWidth: number = 1
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 繪製圓形頭像
 */
function drawCircularAvatar(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  fallbackText: string,
  cx: number,
  cy: number,
  radius: number,
  borderColor: string = '#5ECBC0',
  borderWidth: number = 2
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (img && img.naturalWidth > 0) {
    ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = '#212047';
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.round(radius * 0.9)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackText.slice(0, 2), cx, cy);
  }

  ctx.restore();

  // 繪製圓框
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;
  ctx.stroke();
  ctx.restore();
}

/**
 * 核心渲染器：將整場換位排班結果輸出為 Canvas Data URL
 */
export async function renderFullMatchPlanCard(
  planResult: FullMatchPlanResult
): Promise<string> {
  // 預先載入所有相關女孩的頭像圖片
  const avatarPromises: Promise<any>[] = [];
  MEMBERS.forEach((m) => {
    avatarPromises.push(preloadImage(`./images/avatars/${m.id}.jpg`));
    avatarPromises.push(preloadImage(`./images/members/${m.id}.jpg`));
  });
  await Promise.all(avatarPromises);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get 2d context');

  // 計算圖卡動態高度
  const cardWidth = 1080; // 高解析度標準寬度
  const headerHeight = 220;
  const heldSeatsBarHeight = 90;
  const numSets = planResult.sets.length;
  const numParticipants = planResult.participants.length;

  // 每個局數區塊高度：標題 55 + 每位參與者卡片 105 + 底部空位/尺標 50 + 間距 25
  const singleParticipantCardHeight = 105;
  const setPanelHeight = 70 + numParticipants * singleParticipantCardHeight + 50;
  const footerHeight = 140;

  const totalHeight = headerHeight + heldSeatsBarHeight + numSets * (setPanelHeight + 25) + footerHeight;

  canvas.width = cardWidth;
  canvas.height = totalHeight;

  // 背景：優雅深海藍灰漸層
  const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  bgGrad.addColorStop(0, '#191838');
  bgGrad.addColorStop(0.15, '#212047');
  bgGrad.addColorStop(0.85, '#212047');
  bgGrad.addColorStop(1, '#161530');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cardWidth, totalHeight);

  // 頂部金屬薄荷綠裝飾光條
  const glowGrad = ctx.createLinearGradient(0, 0, cardWidth, 0);
  glowGrad.addColorStop(0, '#5ECBC0');
  glowGrad.addColorStop(0.5, '#5BAE84');
  glowGrad.addColorStop(1, '#E2B855');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, cardWidth, 8);

  // 1. Header 區塊
  let curY = 45;
  ctx.save();
  // 標籤
  drawRoundedRect(ctx, 40, curY, 260, 32, 16, 'rgba(94, 203, 192, 0.16)', '#5ECBC0', 1.5);
  ctx.fillStyle = '#7ADAD0';
  ctx.font = 'bold 14px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ACE VIVA · SEAT SHIFT PLAN', 170, curY + 16);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('連莊女孩主場換位排班表', 40, curY + 75);

  ctx.fillStyle = '#E2B855';
  ctx.font = 'bold 20px "Noto Sans TC", sans-serif';
  ctx.fillText(`${planResult.match.dateLabel} · vs ${planResult.match.opponent}（${planResult.match.themeName}）`, 40, curY + 112);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = '500 15px "Noto Sans TC", sans-serif';
  ctx.fillText(`臺中市國立臺灣體育運動大學體育館 · 2F ACE 集氣區觀眾第一視角`, 40, curY + 140);
  ctx.restore();

  // 2. 手邊持有座位列
  curY = headerHeight;
  drawRoundedRect(ctx, 40, curY, cardWidth - 80, 68, 16, 'rgba(255, 255, 255, 0.06)', 'rgba(94, 203, 192, 0.3)', 1);
  ctx.save();
  ctx.fillStyle = '#5ECBC0';
  ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`手邊持有席位（共 ${planResult.heldSeats.length} 席）：`, 60, curY + 34);

  // 繪製座位標籤膠囊
  let seatBadgeX = 270;
  for (const s of planResult.heldSeats) {
    if (seatBadgeX > cardWidth - 140) break;
    const badgeW = 92;
    drawRoundedRect(ctx, seatBadgeX, curY + 18, badgeW, 32, 8, '#212047', '#5BAE84', 1.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px "JetBrains Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, seatBadgeX + badgeW / 2, curY + 34);
    seatBadgeX += badgeW + 10;
  }
  ctx.restore();

  // 3. 各局換位分配面板
  curY += heldSeatsBarHeight;

  for (let sIdx = 0; sIdx < planResult.sets.length; sIdx++) {
    const setResult = planResult.sets[sIdx];
    const panelY = curY;
    const panelW = cardWidth - 80;
    const currentPanelH = 70 + setResult.assignments.length * singleParticipantCardHeight + 50;

    // 面板背景
    drawRoundedRect(ctx, 40, panelY, panelW, currentPanelH, 20, 'rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.12)', 1.5);

    // 局數標題列（前 3 局必打局翡翠綠，第 4–5 延長局灰藍）
    ctx.save();
    drawRoundedRect(
      ctx,
      55,
      panelY + 18,
      140,
      36,
      10,
      setResult.isGuaranteedSet ? '#5BAE84' : '#64748B',
      undefined,
      0
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 18px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(setResult.setShortLabel, 125, panelY + 36);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`（${setResult.setLabel} 換位分配結果）`, 210, panelY + 36);
    ctx.restore();

    // 參與者卡片清單
    let cardY = panelY + 70;
    for (const a of setResult.assignments) {
      const isMoved = a.needsMoveFromPrevSet;
      // 參與者小卡背景
      drawRoundedRect(
        ctx,
        55,
        cardY,
        panelW - 30,
        92,
        14,
        isMoved ? 'rgba(226, 184, 85, 0.08)' : 'rgba(33, 32, 71, 0.65)',
        isMoved ? '#E2B855' : 'rgba(94, 203, 192, 0.25)',
        isMoved ? 2 : 1
      );

      // (A) 參與者姓名與座位
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 20px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(a.participantName, 75, cardY + 16);

      // 分配到的座位號大標記
      if (a.assignedSeat) {
        drawRoundedRect(ctx, 75, cardY + 48, 120, 30, 8, '#5ECBC0', undefined, 0);
        ctx.fillStyle = '#212047';
        ctx.font = '900 16px "JetBrains Mono", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.assignedSeat.label, 135, cardY + 63);
      } else {
        drawRoundedRect(ctx, 75, cardY + 48, 120, 30, 8, 'rgba(255,255,255,0.2)', undefined, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('候補 / 無席', 135, cardY + 63);
      }
      ctx.restore();

      // (B) 心儀女孩資訊與頭像
      const avatarX = 250;
      const avatarY = cardY + 46;
      const avatarRadius = 28;
      const girlAvatarImg = imageCache.get(`./images/avatars/${a.targetGirl.id}.jpg`) || null;
      drawCircularAvatar(ctx, girlAvatarImg, a.targetGirl.name, avatarX, avatarY, avatarRadius, '#5ECBC0', 2.5);

      ctx.save();
      ctx.fillStyle = '#7ADAD0';
      ctx.font = 'bold 12px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`TARGET #${a.targetGirl.number}`, avatarX + 38, cardY + 16);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 19px "Noto Sans TC", sans-serif';
      ctx.fillText(a.targetGirl.name, avatarX + 38, cardY + 34);

      // 評級徽章
      let badgeBg = '#5BAE84';
      if (a.rankLevel === 'perfect') badgeBg = '#E2B855';
      if (a.rankLevel === 'poor') badgeBg = 'rgba(255,255,255,0.2)';
      drawRoundedRect(ctx, avatarX + 38, cardY + 60, 110, 22, 6, badgeBg, undefined, 0);
      ctx.fillStyle = a.rankLevel === 'perfect' ? '#212047' : '#FFFFFF';
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.rankBadge, avatarX + 93, cardY + 71);
      ctx.restore();

      // (C) 正對女孩資訊與方位描述
      ctx.save();
      const frontX = 540;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('本座正前方直視女孩：', frontX, cardY + 18);

      const frontText = a.frontGirlAfter10
        ? `破10分: ${a.frontGirlAfter10.name} (#${a.frontGirlAfter10.number}) · 0-10分: ${a.frontGirlInit ? a.frontGirlInit.name : '無'}`
        : '無站位對應';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
      ctx.fillText(frontText, frontX, cardY + 40);

      // 方位說明
      ctx.fillStyle = '#A3E3DA';
      ctx.font = '500 13px "Noto Sans TC", sans-serif';
      ctx.fillText(`視角分析：${a.viewNote}`, frontX, cardY + 65);
      ctx.restore();

      // (D) 換位標籤提醒
      if (isMoved && a.prevSeatLabel) {
        ctx.save();
        const moveTagX = panelW - 170;
        drawRoundedRect(ctx, moveTagX, cardY + 24, 150, 44, 8, '#E2B855', undefined, 0);
        ctx.fillStyle = '#212047';
        ctx.font = '900 13px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚠️ 本局起身換位', moveTagX + 75, cardY + 38);
        ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
        ctx.fillText(`由 ${a.prevSeatLabel} 移入`, moveTagX + 75, cardY + 54);
        ctx.restore();
      }

      cardY += singleParticipantCardHeight;
    }

    // 底部空位資訊
    if (setResult.unassignedSeats.length > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `本局未指派之閒置座位：${setResult.unassignedSeats.map((s) => s.label).join('、')}`,
        60,
        panelY + currentPanelH - 22
      );
      ctx.restore();
    }

    curY += currentPanelH + 25;
  }

  // 4. Footer 區塊
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.font = '500 13px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const nowStr = new Date().toLocaleString('zh-TW', { hour12: false });
  ctx.fillText(
    `本圖卡由 ACE VIVA 粉絲排班換位工具自動生成 · 產出時間：${nowStr}`,
    cardWidth / 2,
    totalHeight - 75
  );
  ctx.fillText(
    `https://mouse170.github.io/ace_viva_change_seat_plan/ · 非官方自製工具，站位以官方實際公告為準`,
    cardWidth / 2,
    totalHeight - 50
  );
  ctx.restore();

  return canvas.toDataURL('image/png', 0.95);
}

/**
 * 繪製單一參與者的「個人專屬換位攻略圖卡」
 */
export async function renderIndividualPlanCard(
  itinerary: import('./seatPlannerEngine').IndividualPlanItinerary,
  match: import('../data/schedule').MatchStationSchedule
): Promise<string> {
  // 預先載入女孩頭像圖片
  const avatarUrls = new Set<string>();
  avatarUrls.add(`./images/avatars/${itinerary.targetGirl.id}.jpg`);
  itinerary.steps.forEach((s) => {
    if (s.frontGirlInit) avatarUrls.add(`./images/avatars/${s.frontGirlInit.id}.jpg`);
    if (s.frontGirlAfter10) avatarUrls.add(`./images/avatars/${s.frontGirlAfter10.id}.jpg`);
    s.allTargetGirlRadars?.forEach((r) => {
      avatarUrls.add(`./images/avatars/${r.targetGirlId}.jpg`);
    });
  });
  await Promise.all(Array.from(avatarUrls).map((url) => preloadImage(url)));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get 2d context');

  const cardWidth = 840;
  const headerHeight = 240;
  const stepCardHeight = 348;
  const numSteps = itinerary.steps.length;
  const stepsTotalHeight = numSteps * (stepCardHeight + 16);
  const footerHeight = 140;
  const totalHeight = headerHeight + stepsTotalHeight + footerHeight;

  canvas.width = cardWidth;
  canvas.height = totalHeight;

  // 背景：深海藍漸層
  const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  bgGrad.addColorStop(0, '#191838');
  bgGrad.addColorStop(0.2, '#212047');
  bgGrad.addColorStop(0.85, '#212047');
  bgGrad.addColorStop(1, '#15142E');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, cardWidth, totalHeight);

  // 頂部彩色條紋
  const glowGrad = ctx.createLinearGradient(0, 0, cardWidth, 0);
  glowGrad.addColorStop(0, '#5ECBC0');
  glowGrad.addColorStop(0.5, '#5BAE84');
  glowGrad.addColorStop(1, '#E2B855');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, cardWidth, 8);

  // 1. Header 區塊
  let curY = 40;
  ctx.save();
  // 標籤
  drawRoundedRect(ctx, 40, curY, 260, 30, 15, 'rgba(94, 203, 192, 0.16)', '#5ECBC0', 1.5);
  ctx.fillStyle = '#7ADAD0';
  ctx.font = 'bold 13px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PERSONAL SEAT ITINERARY', 170, curY + 15);

  // 朋友姓名
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 34px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`【${itinerary.participant.name}】專屬換位攻略卡`, 40, curY + 70);

  // 賽事資訊
  ctx.fillStyle = '#E2B855';
  ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
  ctx.fillText(`${match.dateLabel} · vs ${match.opponent}（${match.themeName}）`, 40, curY + 105);
  ctx.restore();

  // 首推女孩資訊膠囊卡
  const oshiCardY = curY + 125;
  drawRoundedRect(ctx, 40, oshiCardY, cardWidth - 80, 80, 18, 'rgba(255, 255, 255, 0.06)', 'rgba(94, 203, 192, 0.35)', 1.5);

  const targetAvatarImg = imageCache.get(`./images/avatars/${itinerary.targetGirl.id}.jpg`) || null;
  drawCircularAvatar(ctx, targetAvatarImg, itinerary.targetGirl.name, 85, oshiCardY + 40, 30, '#5ECBC0', 2.5);

  ctx.save();
  ctx.fillStyle = '#7ADAD0';
  ctx.font = 'bold 12px "JetBrains Mono", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`TARGET GIRL · 第一志願心儀女孩`, 130, oshiCardY + 16);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 22px "Noto Sans TC", sans-serif';
  ctx.fillText(`#${itinerary.targetGirl.number} ${itinerary.targetGirl.name}`, 130, oshiCardY + 36);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
  ctx.fillText(`${itinerary.targetGirl.roleBadge} · 2F ACE 集氣區應援`, 320, oshiCardY + 43);
  ctx.restore();

  // 2. 各局換位行程時序清單
  curY = headerHeight + 10;

  itinerary.steps.forEach((step, sIdx) => {
    const cardY = curY;
    const cardW = cardWidth - 80;
    const isMoved = step.needsMoveFromPrevSet;

    // 單局卡片背景
    drawRoundedRect(
      ctx,
      40,
      cardY,
      cardW,
      stepCardHeight,
      20,
      isMoved ? 'rgba(226, 184, 85, 0.08)' : 'rgba(255, 255, 255, 0.05)',
      isMoved ? '#E2B855' : 'rgba(255, 255, 255, 0.12)',
      isMoved ? 2 : 1.5
    );

    // (A) 左側局數標記（前 3 局必打局翡翠綠，第 4–5 延長局灰藍）
    ctx.save();
    drawRoundedRect(
      ctx,
      60,
      cardY + 20,
      110,
      36,
      10,
      step.isGuaranteedSet ? '#5BAE84' : '#64748B',
      undefined,
      0
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 16px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(step.setShortLabel, 115, cardY + 38);

    ctx.fillStyle = step.isGuaranteedSet ? 'rgba(122, 218, 208, 0.9)' : 'rgba(255, 255, 255, 0.65)';
    ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
    ctx.fillText(step.isGuaranteedSet ? '必打局 · 權重 1.0' : '延長局 · 權重 0.5', 115, cardY + 68);
    ctx.restore();

    // (B) 中間座位大徽章
    ctx.save();
    const seatBoxX = 195;
    if (step.assignedSeat) {
      drawRoundedRect(ctx, seatBoxX, cardY + 20, 180, 52, 12, '#5ECBC0', undefined, 0);
      ctx.fillStyle = '#212047';
      ctx.font = '900 24px "JetBrains Mono", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(step.assignedSeat.label, seatBoxX + 90, cardY + 46);
    } else {
      drawRoundedRect(ctx, seatBoxX, cardY + 20, 180, 52, 12, 'rgba(255,255,255,0.15)', undefined, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('候補 / 無席', seatBoxX + 90, cardY + 46);
    }
    ctx.restore();

    // (C) 視野評級徽章
    let rankBg = '#5BAE84';
    if (step.rankLevel === 'perfect') rankBg = '#E2B855';
    if (step.rankLevel === 'poor') rankBg = 'rgba(255,255,255,0.2)';
    drawRoundedRect(ctx, 390, cardY + 28, 120, 34, 10, rankBg, undefined, 0);
    ctx.save();
    ctx.fillStyle = step.rankLevel === 'perfect' ? '#212047' : '#FFFFFF';
    ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(step.rankBadge, 450, cardY + 45);
    ctx.restore();

    // (D) 換位行動指引標籤（右側）
    ctx.save();
    const actionBoxX = 530;
    if (isMoved && step.prevSeatLabel) {
      drawRoundedRect(ctx, actionBoxX, cardY + 20, 240, 52, 12, '#E2B855', undefined, 0);
      ctx.fillStyle = '#212047';
      ctx.font = '900 15px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚠️ 本局起身換位', actionBoxX + 120, cardY + 36);
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.fillText(`由 ${step.prevSeatLabel} 移入本座`, actionBoxX + 120, cardY + 54);
    } else {
      drawRoundedRect(ctx, actionBoxX, cardY + 20, 240, 52, 12, 'rgba(94, 203, 192, 0.15)', '#5ECBC0', 1.5);
      ctx.fillStyle = '#7ADAD0';
      ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(step.isNoMoveLocked ? '✓ 鎖定不換位' : '✓ 局間續留本座', actionBoxX + 120, cardY + 36);
      ctx.font = '500 12px "Noto Sans TC", sans-serif';
      ctx.fillText(
        step.isNoMoveLocked ? '依個人特殊選項維持原座' : '無須起身更換看台席位',
        actionBoxX + 120,
        cardY + 54
      );
    }
    ctx.restore();

    // (E) 下半部正對女孩（雙時段）與高可讀性面向球場雷達視角圖
    ctx.save();
    const bottomInfoY = cardY + 84;
    const bottomInfoH = 248;
    drawRoundedRect(ctx, 60, bottomInfoY, cardW - 40, bottomInfoH, 14, 'rgba(17, 26, 46, 0.92)', 'rgba(94, 203, 192, 0.35)', 1.2);

    // 雙時段正前方直視（放大字體與頭像至清晰易讀）
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('正前直視：', 76, bottomInfoY + 22);

    let curPillX = 152;
    if (step.frontGirlInit) {
      const fInitImg = imageCache.get(`./images/avatars/${step.frontGirlInit.id}.jpg`) || null;
      drawCircularAvatar(ctx, fInitImg, step.frontGirlInit.name, curPillX + 12, bottomInfoY + 22, 12, '#5ECBC0', 1.8);
      ctx.fillStyle = '#5ECBC0';
      ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
      ctx.fillText(`0-10分 ${step.frontGirlInit.name}`, curPillX + 30, bottomInfoY + 22);
      curPillX += 155;
    }

    if (step.frontGirlAfter10) {
      const fAfterImg = imageCache.get(`./images/avatars/${step.frontGirlAfter10.id}.jpg`) || null;
      drawCircularAvatar(ctx, fAfterImg, step.frontGirlAfter10.name, curPillX + 12, bottomInfoY + 22, 12, '#F59E0B', 1.8);
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
      ctx.fillText(`破10分 ${step.frontGirlAfter10.name}`, curPillX + 30, bottomInfoY + 22);
    }

    if (step.isFallbackFrontRadar) {
      ctx.fillStyle = '#FCD34D';
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('原志願未出席 · 顯示正前女孩雷達', cardW + 8, bottomInfoY + 22);
    }

    // 視覺化高可讀雷達視角圖（支援所有推或未出席時的正前女孩呈現）
    const radarsList =
      step.allTargetGirlRadars && step.allTargetGirlRadars.length > 0
        ? step.allTargetGirlRadars
        : step.targetGirlRadar
          ? [step.targetGirlRadar]
          : [];

    if (radarsList.length > 0) {
      const primaryRadar = radarsList[0];
      const barX = 72;
      const barY = bottomInfoY + 42;
      const barW = cardW - 64;
      const barH = 152;
      drawRoundedRect(ctx, barX, barY, barW, barH, 10, 'rgba(11, 17, 32, 0.96)', 'rgba(255, 255, 255, 0.14)', 1);

      // 看台面向球場三區橫樑（放大字體至 12px）
      const colW = barW / 3;
      drawRoundedRect(ctx, barX, barY, colW, 24, 6, 'rgba(56, 189, 248, 0.15)', undefined, 0);
      drawRoundedRect(ctx, barX + colW, barY, colW, 24, 6, 'rgba(52, 211, 153, 0.15)', undefined, 0);
      drawRoundedRect(ctx, barX + colW * 2, barY, colW, 24, 6, 'rgba(251, 191, 36, 0.15)', undefined, 0);

      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#7DD3FC';
      ctx.fillText('◀ 左手邊 2F C 區 (24→1)', barX + colW / 2, barY + 12);
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText('正中央 2F B 區 (24→1)', barX + colW * 1.5, barY + 12);
      ctx.fillStyle = '#FCD34D';
      ctx.fillText('右手邊 2F A 區 (24→1) ▶', barX + colW * 2.5, barY + 12);

      // 雷達畫布座標參數（100% 對齊 74.4 物理座標與 1.2 席樓梯間隔）
      const padX = 14;
      const plotW = barW - padX * 2;
      const toCanvasX = (pct: number) => barX + padX + (pct / 100) * plotW;

      const seatCanvasX = toCanvasX(primaryRadar.initial.seatXPercent);
      const seatCanvasY = barY + barH - 22;
      const fovLeftCanvasX = toCanvasX(primaryRadar.after10.fovLeftXPercent);
      const fovRightCanvasX = toCanvasX(primaryRadar.after10.fovRightXPercent);

      // 區間樓梯分隔虛線（C | B 與 B | A）
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(barX + colW, barY + 24);
      ctx.lineTo(barX + colW, barY + barH - 6);
      ctx.moveTo(barX + colW * 2, barY + 24);
      ctx.lineTo(barX + colW * 2, barY + barH - 6);
      ctx.stroke();
      ctx.restore();

      // ±8 席黃金好拍扇形光錐
      const coneGrad = ctx.createLinearGradient(0, seatCanvasY, 0, barY + 26);
      coneGrad.addColorStop(0, 'rgba(94, 203, 192, 0.30)');
      coneGrad.addColorStop(1, 'rgba(94, 203, 192, 0.04)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(seatCanvasX, seatCanvasY);
      ctx.lineTo(Math.max(barX + 6, fovLeftCanvasX), barY + 26);
      ctx.lineTo(Math.min(barX + barW - 6, fovRightCanvasX), barY + 26);
      ctx.closePath();
      ctx.fill();

      // 繪製所有推的射線與放大版頭像 + 距離膠囊（含防撞 2 層錯開）
      const palette = ['#F59E0B', '#F472B6', '#38BDF8', '#A78BFA'];
      const sortedRadars = radarsList
        .map((r, origIdx) => ({ r, origIdx, x: toCanvasX(r.after10.targetXPercent) }))
        .sort((a, b) => a.x - b.x);
      const lastTierX = [-999, -999];

      sortedRadars.forEach(({ r, origIdx, x: afterX }) => {
        const color = palette[origIdx % palette.length];
        const initX = toCanvasX(r.initial.targetXPercent);
        let tier = 0;
        if (afterX - lastTierX[0] < 135 && afterX - lastTierX[1] >= 135) {
          tier = 1;
        } else if (afterX - lastTierX[0] < 135) {
          tier = lastTierX[0] <= lastTierX[1] ? 0 : 1;
        }
        lastTierX[tier] = afterX;
        const targetY = barY + 46 + tier * 36;

        // 開局虛線射線 + 小圓點
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(seatCanvasX, seatCanvasY);
        ctx.lineTo(initX, targetY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(initX, targetY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 破 10 分主力實線射線
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = origIdx === 0 ? 2.6 : 2.0;
        ctx.beginPath();
        ctx.moveTo(seatCanvasX, seatCanvasY);
        ctx.lineTo(afterX, targetY);
        ctx.stroke();
        ctx.restore();

        // 破 10 分女孩放大圓形頭像（r=15）
        const gImg = imageCache.get(`./images/avatars/${r.targetGirlId}.jpg`) || null;
        drawCircularAvatar(ctx, gImg, r.targetGirlName, afterX, targetY, 15, color, 2.2);

        // 清楚標示「女孩名 + 距離自己幾席」之放大膠囊（12px black）
        const diff = r.after10.seatsToCoreCenter;
        const off = r.after10.signedSeatOffset;
        const shortDist =
          off === 0
            ? '▲0席'
            : off < 0
              ? `◀左${diff}席`
              : `右${diff}席▶`;
        const prefix = step.isFallbackFrontRadar ? '' : `${r.preferenceOrder || origIdx + 1}推`;
        const labelText = `${prefix}${r.targetGirlName} ${shortDist}`;
        ctx.font = '900 12px "Noto Sans TC", sans-serif';
        const labelW = Math.max(88, ctx.measureText(labelText).width + 14);
        const labelX = Math.max(barX + 6, Math.min(barX + barW - labelW - 6, afterX - labelW / 2));
        const labelY = targetY + 17;
        drawRoundedRect(ctx, labelX, labelY, labelW, 19, 9, 'rgba(14, 21, 38, 0.96)', color, 1.2);
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(labelText, labelX + labelW / 2, labelY + 9.5);
      });

      // 底部觀眾座位圓點與放大座標膠囊
      ctx.fillStyle = '#5ECBC0';
      ctx.beginPath();
      ctx.arc(seatCanvasX, seatCanvasY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(seatCanvasX, seatCanvasY, 2.2, 0, Math.PI * 2);
      ctx.fill();

      const seatTag = `▲ 你：${primaryRadar.seatLabel.replace(/\s*區\s*/g, '').replace(/\s*號\s*/g, '')}`;
      ctx.font = '900 12px "Noto Sans TC", sans-serif';
      const seatTagW = Math.max(84, ctx.measureText(seatTag).width + 18);
      const seatTagX = Math.max(barX + 6, Math.min(barX + barW - seatTagW - 6, seatCanvasX - seatTagW / 2));
      drawRoundedRect(ctx, seatTagX, seatCanvasY + 4, seatTagW, 18, 9, '#212047', '#5ECBC0', 1.4);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(seatTag, seatTagX + seatTagW / 2, seatCanvasY + 13);

      // 下方相對距離速覽列（13px bold，一眼看清距離自己多遠）
      const summaryY = barY + barH + 18;
      const summaryParts = radarsList.slice(0, 3).map((r, idx) => {
        const prefix = step.isFallbackFrontRadar ? '正前' : `${r.preferenceOrder || idx + 1}推`;
        const aOff = r.after10.signedSeatOffset;
        const aText =
          aOff === 0 ? '正前0席' : aOff < 0 ? `左前${Math.abs(aOff)}席` : `右前${aOff}席`;
        const iOff = r.initial.signedSeatOffset;
        const iText =
          iOff === 0 ? '正前0席' : iOff < 0 ? `左前${Math.abs(iOff)}席` : `右前${iOff}席`;
        return `${prefix}${r.targetGirlName}：破10分${aText}／開局${iText}`;
      });
      ctx.fillStyle = '#E2F8F5';
      ctx.font = 'bold 12.5px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(summaryParts.join('  |  '), barX + 4, summaryY, barW - 8);
    }
    ctx.restore();

    curY += stepCardHeight + 16;
  });

  // 3. Footer 區塊
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.font = '500 13px "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const nowStr = new Date().toLocaleString('zh-TW', { hour12: false });
  ctx.fillText(
    `本圖卡由 ACE VIVA 粉絲排班換位工具自動生成 · 產出時間：${nowStr}`,
    cardWidth / 2,
    totalHeight - 75
  );
  ctx.fillText(
    `https://mouse170.github.io/ace_viva_change_seat_plan/ · 非官方自製工具，站位以球團實際公告為準`,
    cardWidth / 2,
    totalHeight - 50
  );
  ctx.restore();

  return canvas.toDataURL('image/png', 0.95);
}
