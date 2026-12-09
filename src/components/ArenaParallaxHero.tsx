import React, { useEffect, useRef, useState } from 'react';
import { type MatchStationSchedule } from '../data/schedule';

interface ArenaParallaxHeroProps {
  currentMatch: MatchStationSchedule;
  onOpenConfigModal: () => void;
}

/**
 * 2.5D 三平面視差場館舞台（遵循 nano-banana-parallax 與 gemini-frontend-design）：
 * - z-scene: 2F 看台俯瞰排球主場實景（arena-scene.jpg）
 * - z-mid: 翡翠青與香檳金射燈光束＋排球網剪影（court-light-mid.jpg, screen blend）
 * - z-near: 近鏡頭外緣建築光弧與淺景深散景（反向指標視差）
 */
export const ArenaParallaxHero: React.FC<ArenaParallaxHeroProps> = ({
  currentMatch,
  onOpenConfigModal,
}) => {
  const stageRef = useRef<HTMLElement | null>(null);
  const [scrollY, setScrollY] = useState(0);
  const [pointer, setPointer] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePref = () => setReducedMotion(mq.matches);
    updatePref();
    mq.addEventListener('change', updatePref);

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setScrollY(Math.min(window.scrollY, 520));
        rafId = 0;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      mq.removeEventListener('change', updatePref);
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reducedMotion || e.pointerType !== 'mouse' || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2; // -1..1
    setPointer({ x: nx, y: ny });
  };

  const handlePointerLeave = () => {
    setPointer({ x: 0, y: 0 });
  };

  // 三平面物理位移量（遵循 overscan 邊界保護與 reduced-motion 關閉）
  const pScroll = reducedMotion ? 0 : scrollY;
  const px = reducedMotion ? 0 : pointer.x;
  const py = reducedMotion ? 0 : pointer.y;

  const sceneTransform = `translate3d(${(-px * 8).toFixed(1)}px, ${(pScroll * 0.16 - py * 5).toFixed(1)}px, 0) scale(1.08)`;
  const midTransform = `translate3d(${(px * 14).toFixed(1)}px, ${(pScroll * 0.34 + py * 8).toFixed(1)}px, 0) scale(1.1)`;
  const nearTransform = `translate3d(${(-px * 22).toFixed(1)}px, ${(pScroll * 0.52 - py * 12).toFixed(1)}px, 0) scale(1.06)`;

  return (
    <section
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="parallax-stage relative isolate overflow-hidden bg-[#0E1326] pt-32 pb-10 text-[#F4F8F7] sm:pt-28 sm:pb-14"
    >
      {/* Layer 1: z-scene 場館主體遠景 */}
      <div
        aria-hidden="true"
        className="parallax-layer pointer-events-none absolute inset-0 z-0"
        style={{ transform: sceneTransform }}
      >
        <img
          src="./images/parallax/arena-scene.jpg"
          alt=""
          className="h-full w-full object-cover object-[65%_48%]"
        />
        {/* 柔和左側負空間漸層，確保文字 WCAG AA 4.5:1+ 零雜訊對比 */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(102deg, rgba(11, 15, 32, 0.90) 0%, rgba(14, 19, 38, 0.72) 48%, rgba(14, 19, 38, 0.28) 100%)',
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-28"
          style={{
            background:
              'linear-gradient(to top, rgba(242, 247, 246, 0.16) 0%, rgba(14, 19, 38, 0) 100%)',
          }}
        />
      </div>

      {/* Layer 2: z-mid 射燈光束與排球網剪影（Screen Blend 夾層景深） */}
      <div
        aria-hidden="true"
        className="parallax-layer pointer-events-none absolute inset-0 z-10 opacity-75 mix-blend-screen"
        style={{ transform: midTransform }}
      >
        <img
          src="./images/parallax/court-light-mid.jpg"
          alt=""
          className="h-full w-full object-cover object-right-bottom"
        />
      </div>

      {/* 主內容容器（夾於 z-mid 與 z-near 之間，創造 2.5D 景深層次） */}
      <div className="relative z-20 mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-editorial text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.08] font-black tracking-tight text-[#F6FAF9]">
              把每一局的最佳視角留給本命
            </h1>
            <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#D3E0DF] sm:text-base">
              輸入手邊 2F ACE 集氣區座位與朋友志願，依當日官方輪換班表即時排出 5 局最佳換位與個人視角雷達。
            </p>
          </div>

          {/* 場次資訊與單一主動作（無裝飾膠囊與按鈕牆） */}
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <div className="text-left lg:text-right">
              <p className="font-mono-num text-base font-extrabold text-[#E6B64E] sm:text-lg">
                {currentMatch.dateLabel}
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#C8D6D6]">
                {currentMatch.themeName} · vs {currentMatch.opponent}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenConfigModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5ECBC0] px-4 py-2.5 text-sm font-black text-[#11152A] shadow-lg shadow-[#0B0F20]/40 transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#7ADAD0]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              <span>匯入或管理存檔字串</span>
            </button>
          </div>
        </div>
      </div>

      {/* Layer 3: z-near 近鏡頭邊緣光弧與散景框（反向位移強化 2.5D 立體感） */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="parallax-layer pointer-events-none absolute inset-0 z-30 h-full w-full opacity-55"
        style={{ transform: nearTransform }}
      >
        <defs>
          <radialGradient id="nearBokehTeal" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#5ECBC0" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#5ECBC0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="nearBokehGold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E6B64E" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#E6B64E" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* 左上近景光弧 */}
        <circle cx="-40" cy="40" r="180" fill="url(#nearBokehTeal)" />
        {/* 右下近景暖金散景 */}
        <circle cx="1430" cy="360" r="210" fill="url(#nearBokehGold)" />
        <circle cx="1310" cy="70" r="76" fill="url(#nearBokehTeal)" />
        {/* 細緻幾何場館邊線 */}
        <path
          d="M 0 385 Q 320 340 620 398"
          fill="none"
          stroke="#5ECBC0"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />
        <path
          d="M 1020 20 Q 1260 110 1440 68"
          fill="none"
          stroke="#E6B64E"
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
      </svg>
    </section>
  );
};
