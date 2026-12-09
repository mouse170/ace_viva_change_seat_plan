import { type FullMatchPlanResult, STRATEGY_CONFIGS } from './seatPlannerEngine';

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

function getCanvasParticipantColor(name: string): string {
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
  const palette = ['#1D4ED8', '#0F766E', '#B45309', '#A21CAF', '#15803D', '#991B1B', '#6D28D9'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}

/**
 * 核心渲染器：輸出附圖風格「座位 × 5 局」高解析五局換位指示圖（1200px 寬）
 */
export async function renderFullMatchPlanCard(
  planResult: FullMatchPlanResult
): Promise<string> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get 2d context');

  const cardWidth = 1200;
  const headerH = 156;
  const tableTopPad = 36;
  const tableHeaderH = 62;
  const rowH = 64;
  const seatCount = Math.max(1, planResult.heldSeats.length);
  const tableH = tableHeaderH + seatCount * rowH;

  const hasToolVacancy = planResult.sets.some((s) => s.unassignedSeats.length > 0);
  const notes =
    planResult.presetNotes && planResult.presetNotes.length > 0
      ? planResult.presetNotes
      : [
          '每局結束後換位；女孩破 10 分換站時，座位不再更動。',
          hasToolVacancy
            ? '工具人空位為本局無人使用之可調度席位。'
            : '前 3 局優先滿足每人至少 2 局志願，第 4、5 局視賽況進行。',
        ];
  const notesBlockH = 36 + notes.length * 30 + 36;
  const totalHeight = headerH + tableTopPad + tableH + notesBlockH;

  canvas.width = cardWidth;
  canvas.height = totalHeight;

  // 整體柔和冰灰底色（對齊附圖清晰明亮版面）
  ctx.fillStyle = '#F2F5FA';
  ctx.fillRect(0, 0, cardWidth, totalHeight);

  // 1. 深海藍頂部主標列
  ctx.fillStyle = '#153160';
  ctx.fillRect(0, 0, cardWidth, headerH);

  const dateShort = planResult.match.dateLabel.split(' ')[0] || planResult.match.dateLabel;
  let mainTitle = `${dateShort}｜五局換位指示圖`;
  let subTitle = `${planResult.participants.length} 人座位安排 · ${STRATEGY_CONFIGS[planResult.strategy].label}`;
  if (planResult.presetTitle) {
    const parts = planResult.presetTitle.split('（');
    mainTitle = parts[0];
    subTitle = parts[1] ? parts[1].replace(/）$/, '') : subTitle;
  }

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mainTitle, cardWidth / 2, 62);

  ctx.fillStyle = '#DBE7F7';
  ctx.font = '700 24px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
  ctx.fillText(subTitle, cardWidth / 2, 114);
  ctx.restore();

  // 2. 座位 × 5 局矩陣表
  const marginX = 36;
  const tableW = cardWidth - marginX * 2;
  const tableX = marginX;
  const tableY = headerH + tableTopPad;

  const seatColW = 190;
  const setCount = planResult.sets.length || 5;
  const setColW = (tableW - seatColW) / setCount;

  // 表格底色與外框
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(tableX, tableY, tableW, tableH);

  // 表頭底色
  ctx.fillStyle = '#1A386A';
  ctx.fillRect(tableX, tableY, tableW, tableHeaderH);

  // 表頭文字
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 24px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('座位', tableX + seatColW / 2, tableY + tableHeaderH / 2);

  planResult.sets.forEach((s, idx) => {
    const colCenterX = tableX + seatColW + idx * setColW + setColW / 2;
    ctx.fillText(s.setShortLabel.replace(/\s+/g, ''), colCenterX, tableY + tableHeaderH / 2);
  });
  ctx.restore();

  // 各席位資料列
  planResult.heldSeats.forEach((seat, rIdx) => {
    const y = tableY + tableHeaderH + rIdx * rowH;

    // 左欄區域淡色底
    const zoneBg =
      seat.zone === 'A' ? '#EAF2FC' : seat.zone === 'B' ? '#E9F6EE' : '#FEF3E2';
    ctx.fillStyle = zoneBg;
    ctx.fillRect(tableX, y, seatColW, rowH);

    // 座位文字
    ctx.save();
    ctx.fillStyle = '#142646';
    ctx.font = '900 24px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(seat.label, tableX + seatColW / 2, y + rowH / 2);

    // 5 局格線與人員姓名
    planResult.sets.forEach((setRes, sIdx) => {
      const cellX = tableX + seatColW + sIdx * setColW;
      const assigned = setRes.assignments.find((a) => a.assignedSeat?.key === seat.key);
      if (assigned) {
        ctx.fillStyle = getCanvasParticipantColor(assigned.participantName);
        ctx.font = '900 24px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
        ctx.fillText(assigned.participantName, cellX + setColW / 2, y + rowH / 2);
      } else {
        ctx.fillStyle = '#6B7280';
        ctx.font = '700 20px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
        ctx.fillText('工具人空位', cellX + setColW / 2, y + rowH / 2);
      }
    });
    ctx.restore();
  });

  // 繪製格線（水平 + 垂直）
  ctx.save();
  ctx.strokeStyle = '#CFD8E6';
  ctx.lineWidth = 1.5;

  // 外框
  ctx.strokeRect(tableX, tableY, tableW, tableH);

  // 水平線
  for (let r = 1; r <= seatCount; r++) {
    const y = tableY + tableHeaderH + r * rowH;
    ctx.beginPath();
    ctx.moveTo(tableX, y);
    ctx.lineTo(tableX + tableW, y);
    ctx.stroke();
  }

  // 垂直線（表頭淡白線 + 內容灰藍線）
  for (let c = 0; c < setCount; c++) {
    const x = tableX + seatColW + c * setColW;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.moveTo(x, tableY);
    ctx.lineTo(x, tableY + tableHeaderH);
    ctx.stroke();

    ctx.strokeStyle = '#CFD8E6';
    ctx.beginPath();
    ctx.moveTo(x, tableY + tableHeaderH);
    ctx.lineTo(x, tableY + tableH);
    ctx.stroke();
  }
  ctx.restore();

  // 3. 底部規則說明
  ctx.save();
  let noteY = tableY + tableH + 34;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  notes.forEach((line, idx) => {
    ctx.fillStyle = idx === notes.length - 1 ? '#475569' : '#1E293B';
    ctx.font =
      idx === notes.length - 1
        ? '600 18px "Plus Jakarta Sans", "Noto Sans TC", sans-serif'
        : '800 19px "Plus Jakarta Sans", "Noto Sans TC", sans-serif';
    ctx.fillText(line, tableX + 4, noteY);
    noteY += 30;
  });
  ctx.restore();

  return canvas.toDataURL('image/png', 0.96);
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
