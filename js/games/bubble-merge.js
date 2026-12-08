// 遊戲 1：合成泡泡（多形狀 2D 物理掉落與連鎖合成：支援圓形、橢圓、圓角正方形、六邊形）
import { sound } from '../audio.js?v=29';
import { storage } from '../storage.js?v=29';

const WORLD_W = 360;
const WORLD_H = 480;
const SPAWN_Y = 48;
const DANGER_Y = 96;
const GRAVITY = 1020;
const SUB_STEPS = 6;

// 雙模式設定：經典全圓形 vs 百變多形狀（3 號皆為圓形，4/9 號橢圓、6/10 號正方形、7 號六角形）
const MODE_TIERS = {
  classic: [
    { shape: 'circle', r: 16, score: 2,   c1: '#fda4af', c2: '#e11d48', name: '櫻桃泡' },
    { shape: 'circle', r: 21, score: 6,   c1: '#fdba74', c2: '#ea580c', name: '橘子泡' },
    { shape: 'circle', r: 26, score: 12,  c1: '#fde047', c2: '#ca8a04', name: '檸檬泡' },
    { shape: 'circle', r: 32, score: 24,  c1: '#86efac', c2: '#16a34a', name: '青蘋泡' },
    { shape: 'circle', r: 38, score: 44,  c1: '#5eead4', c2: '#0d9488', name: '薄荷泡' },
    { shape: 'circle', r: 44, score: 72,  c1: '#7dd3fc', c2: '#0284c7', name: '天空泡' },
    { shape: 'circle', r: 51, score: 110, c1: '#a5b4fc', c2: '#4f46e5', name: '星空泡' },
    { shape: 'circle', r: 58, score: 160, c1: '#d8b4fe', c2: '#9333ea', name: '紫晶泡' },
    { shape: 'circle', r: 65, score: 230, c1: '#f9a8d4', c2: '#db2777', name: '蜜桃泡' },
    { shape: 'circle', r: 73, score: 340, c1: '#fcd34d', c2: '#d97706', name: '琥珀泡' },
    { shape: 'circle', r: 80, score: 500, c1: '#f472b6', c2: '#6366f1', name: '彩虹巨泡', rainbow: true },
  ],
  shapes: [
    { shape: 'circle', r: 16,            score: 2,   c1: '#fda4af', c2: '#e11d48', name: '櫻桃圓泡' },
    { shape: 'circle', r: 21,            score: 6,   c1: '#fdba74', c2: '#ea580c', name: '橘子圓泡' },
    { shape: 'circle', r: 26,            score: 12,  c1: '#fde047', c2: '#ca8a04', name: '檸檬圓泡' },
    { shape: 'oval',   rx: 38, ry: 25,   score: 24,  c1: '#86efac', c2: '#16a34a', name: '青蘋橢圓' },
    { shape: 'circle', r: 37,            score: 44,  c1: '#5eead4', c2: '#0d9488', name: '薄荷圓泡' },
    { shape: 'square', half: 39, cr: 10, score: 72,  c1: '#7dd3fc', c2: '#0284c7', name: '天空方塊' },
    { shape: 'hex',    r: 49,            score: 110, c1: '#a5b4fc', c2: '#4f46e5', name: '星空六角' },
    { shape: 'circle', r: 56,            score: 160, c1: '#d8b4fe', c2: '#9333ea', name: '紫晶圓泡' },
    { shape: 'oval',   rx: 71, ry: 51,   score: 230, c1: '#f9a8d4', c2: '#db2777', name: '蜜桃大橢' },
    { shape: 'square', half: 62, cr: 15, score: 340, c1: '#fcd34d', c2: '#d97706', name: '琥珀方塊' },
    { shape: 'circle', r: 78,            score: 500, c1: '#f472b6', c2: '#6366f1', name: '彩虹巨泡', rainbow: true },
  ],
};

function buildTierMeta(tiers) {
  return tiers.map((t) => {
    let localVerts = null;
    let boundR = t.r || 20;
    let area = Math.PI * boundR * boundR;

    if (t.shape === 'oval') {
      const segs = 16;
      localVerts = [];
      for (let i = 0; i < segs; i++) {
        const a = (Math.PI * 2 * i) / segs;
        localVerts.push({ x: Math.cos(a) * t.rx, y: Math.sin(a) * t.ry });
      }
      boundR = Math.max(t.rx, t.ry);
      area = Math.PI * t.rx * t.ry;
    } else if (t.shape === 'square') {
      const h = t.half;
      const cr = t.cr;
      // 沿四個真實圓角弧線各取 4 點（共 16 點），讓物理碰撞框與繪製圓角 100% 貼合不內縮
      localVerts = [];
      const corners = [
        { cx: h - cr,  cy: -h + cr, a0: -Math.PI / 2, a1: 0 },
        { cx: h - cr,  cy: h - cr,  a0: 0,            a1: Math.PI / 2 },
        { cx: -h + cr, cy: h - cr,  a0: Math.PI / 2,  a1: Math.PI },
        { cx: -h + cr, cy: -h + cr, a0: Math.PI,      a1: Math.PI * 1.5 },
      ];
      for (const corner of corners) {
        for (let k = 0; k <= 3; k++) {
          const a = corner.a0 + ((corner.a1 - corner.a0) * k) / 3;
          localVerts.push({
            x: corner.cx + Math.cos(a) * cr,
            y: corner.cy + Math.sin(a) * cr,
          });
        }
      }
      boundR = Math.hypot(h - cr, h - cr) + cr;
      area = (h * 2) * (h * 2) - (4 - Math.PI) * cr * cr;
    } else if (t.shape === 'hex') {
      localVerts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 6;
        localVerts.push({ x: Math.cos(a) * t.r, y: Math.sin(a) * t.r });
      }
      boundR = t.r;
      area = 2.598 * t.r * t.r;
    }

    const equivR = Math.sqrt(area / Math.PI);
    const mass = Math.pow(equivR, 2.5);
    const inertia = 0.55 * mass * equivR * equivR;
    return { localVerts, boundR, equivR, mass, inertia };
  });
}

const MODE_META = {
  classic: buildTierMeta(MODE_TIERS.classic),
  shapes: buildTierMeta(MODE_TIERS.shapes),
};

// 目前啟用中的模式參考（切換模式時同步更新）
let TIERS = MODE_TIERS.classic;
let TIER_META = MODE_META.classic;

// 取得剛體當前世界座標頂點
function getWorldVerts(b) {
  const meta = TIER_META[b.tier];
  if (!meta.localVerts) return null;
  const cos = Math.cos(b.angle);
  const sin = Math.sin(b.angle);
  const out = new Array(meta.localVerts.length);
  for (let i = 0; i < meta.localVerts.length; i++) {
    const v = meta.localVerts[i];
    out[i] = {
      x: b.x + v.x * cos - v.y * sin,
      y: b.y + v.x * sin + v.y * cos,
    };
  }
  return out;
}

// SAT 投影多邊形至指定單位軸
function projectPoly(verts, ax, ay) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i].x * ax + verts[i].y * ay;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

// 取得凸多邊形在指定方向上的最遠支撐點（用來估算碰撞接觸點）
function getSupportPoint(verts, dx, dy) {
  let bestProj = -Infinity;
  let sumX = 0;
  let sumY = 0;
  let count = 0;
  for (let i = 0; i < verts.length; i++) {
    const p = verts[i].x * dx + verts[i].y * dy;
    if (p > bestProj + 0.8) {
      bestProj = p;
      sumX = verts[i].x;
      sumY = verts[i].y;
      count = 1;
    } else if (Math.abs(p - bestProj) <= 0.8) {
      sumX += verts[i].x;
      sumY += verts[i].y;
      count++;
    }
  }
  return { x: sumX / count, y: sumY / count };
}

// 通用 2D 碰撞偵測：支援 Circle-Circle、Circle-Poly、Poly-Poly（回傳法線 nx,ny 由 a 指向 b、overlap、接觸點 cx,cy）
function detectCollision(a, b, vertsA, vertsB) {
  const metaA = TIER_META[a.tier];
  const metaB = TIER_META[b.tier];

  // 快速外接圓過濾
  const dx0 = b.x - a.x;
  const dy0 = b.y - a.y;
  const maxR = metaA.boundR + metaB.boundR;
  const dSq0 = dx0 * dx0 + dy0 * dy0;
  if (dSq0 >= maxR * maxR) return null;

  // 1. 圓形 vs 圓形
  if (!vertsA && !vertsB) {
    const dist = Math.sqrt(dSq0) || 0.001;
    const nx = dx0 / dist;
    const ny = dy0 / dist;
    const overlap = maxR - dist;
    return {
      nx, ny, overlap,
      cx: a.x + nx * metaA.boundR,
      cy: a.y + ny * metaA.boundR,
    };
  }

  // 2. 圓形 vs 多邊形
  if (!vertsA || !vertsB) {
    const circle = !vertsA ? a : b;
    const poly = !vertsA ? b : a;
    const cR = !vertsA ? metaA.boundR : metaB.boundR;
    const verts = !vertsA ? vertsB : vertsA;

    let minOverlap = Infinity;
    let bestAx = 0;
    let bestAy = 0;

    // 檢查多邊形所有邊法線
    for (let i = 0; i < verts.length; i++) {
      const p1 = verts[i];
      const p2 = verts[(i + 1) % verts.length];
      let ex = p2.x - p1.x;
      let ey = p2.y - p1.y;
      const elen = Math.hypot(ex, ey) || 1;
      const ax = -ey / elen;
      const ay = ex / elen;

      const [minP, maxP] = projectPoly(verts, ax, ay);
      const cProj = circle.x * ax + circle.y * ay;
      const minC = cProj - cR;
      const maxC = cProj + cR;
      const ov = Math.min(maxP, maxC) - Math.max(minP, minC);
      if (ov <= 0) return null;
      if (ov < minOverlap) {
        minOverlap = ov;
        bestAx = ax;
        bestAy = ay;
      }
    }

    // 檢查圓心到最近多邊形頂點的軸
    let nearestDistSq = Infinity;
    let nearV = verts[0];
    for (let i = 0; i < verts.length; i++) {
      const vx = verts[i].x - circle.x;
      const vy = verts[i].y - circle.y;
      const d2 = vx * vx + vy * vy;
      if (d2 < nearestDistSq) {
        nearestDistSq = d2;
        nearV = verts[i];
      }
    }
    const vdx = nearV.x - circle.x;
    const vdy = nearV.y - circle.y;
    const vlen = Math.hypot(vdx, vdy);
    if (vlen > 0.0001) {
      const ax = vdx / vlen;
      const ay = vdy / vlen;
      const [minP, maxP] = projectPoly(verts, ax, ay);
      const cProj = circle.x * ax + circle.y * ay;
      const ov = Math.min(maxP, cProj + cR) - Math.max(minP, cProj - cR);
      if (ov <= 0) return null;
      if (ov < minOverlap) {
        minOverlap = ov;
        bestAx = ax;
        bestAy = ay;
      }
    }

    // 確保法線由 a 指向 b
    if (bestAx * dx0 + bestAy * dy0 < 0) {
      bestAx = -bestAx;
      bestAy = -bestAy;
    }

    // 接觸點取圓形表面沿法線方向
    const sign = !vertsA ? 1 : -1;
    return {
      nx: bestAx,
      ny: bestAy,
      overlap: minOverlap,
      cx: circle.x + bestAx * sign * cR,
      cy: circle.y + bestAy * sign * cR,
    };
  }

  // 3. 多邊形 vs 多邊形（SAT）
  let minOverlap = Infinity;
  let bestAx = 0;
  let bestAy = 0;

  const checkAxes = (verts) => {
    for (let i = 0; i < verts.length; i++) {
      const p1 = verts[i];
      const p2 = verts[(i + 1) % verts.length];
      const ex = p2.x - p1.x;
      const ey = p2.y - p1.y;
      const elen = Math.hypot(ex, ey) || 1;
      const ax = -ey / elen;
      const ay = ex / elen;

      const [minA, maxA] = projectPoly(vertsA, ax, ay);
      const [minB, maxB] = projectPoly(vertsB, ax, ay);
      const ov = Math.min(maxA, maxB) - Math.max(minA, minB);
      if (ov <= 0) return false;
      if (ov < minOverlap) {
        minOverlap = ov;
        bestAx = ax;
        bestAy = ay;
      }
    }
    return true;
  };

  if (!checkAxes(vertsA) || !checkAxes(vertsB)) return null;

  if (bestAx * dx0 + bestAy * dy0 < 0) {
    bestAx = -bestAx;
    bestAy = -bestAy;
  }

  const supA = getSupportPoint(vertsA, bestAx, bestAy);
  const supB = getSupportPoint(vertsB, -bestAx, -bestAy);
  return {
    nx: bestAx,
    ny: bestAy,
    overlap: minOverlap,
    cx: (supA.x + supB.x) * 0.5,
    cy: (supA.y + supB.y) * 0.5,
  };
}

// 依等級繪製迷你形狀預覽（用於「下一個」與底部進化條）
function createShapeBadgeHtml(tierIdx, sizePx) {
  const t = TIERS[tierIdx];
  const grad = t.rainbow
    ? 'linear-gradient(135deg, #fef08a, #f472b6, #818cf8, #06b6d4)'
    : `radial-gradient(circle at 32% 30%, ${t.c1}, ${t.c2})`;

  let w = sizePx;
  let h = sizePx;
  let radius = '50%';
  let clip = '';

  if (t.shape === 'oval') {
    w = Math.round(sizePx * 1.24);
    h = Math.round(sizePx * 0.84);
    radius = '50%';
  } else if (t.shape === 'square') {
    radius = `${Math.max(4, Math.round(sizePx * 0.24))}px`;
  } else if (t.shape === 'hex') {
    radius = '0';
    clip = 'clip-path: polygon(50% 0%, 95% 25%, 95% 75%, 50% 100%, 5% 75%, 5% 25%);';
  }

  return `<span class="bubble-evo-dot" title="Lv.${tierIdx + 1} ${t.name}" style="width:${w}px;height:${h}px;border-radius:${radius};background:${grad};${clip}">${tierIdx + 1}</span>`;
}

export function createBubbleMergeGame(container, ui) {
  let mode = 'classic'; // 'classic'（全圓形） | 'shapes'（多種形狀）
  TIERS = MODE_TIERS[mode];
  TIER_META = MODE_META[mode];

  const getScoreKey = () => (mode === 'classic' ? 'bubble-merge' : 'bubble-merge-shapes');

  let score = 0;
  let best = storage.getBestScore(getScoreKey());
  let bubbles = [];
  let particles = [];
  let floatTexts = [];
  let nextId = 1;

  let currentTier = randomSpawnTier();
  let nextTier = randomSpawnTier();
  let aimX = WORLD_W / 2;
  let canDrop = true;
  let dropCooldown = 0;
  let isGameOver = false;
  let dangerTimer = 0;
  let comboCount = 0;
  let comboResetTimer = 0;
  let pointerActive = false;
  let shakesLeft = 3;
  let shakeTimer = 0;
  let shakeGraceTimer = 0;
  let kickPending = false;
  let kickTimers = [];

  container.innerHTML = `
    <div class="game-container">
      <div class="fruit-mode-bar" style="max-width: 440px;">
        <div class="seg-control" id="bm-mode">
          <button class="seg-btn active" data-mode="classic">⚪ 經典圓形</button>
          <button class="seg-btn" data-mode="shapes">🔷 百變形狀</button>
        </div>
      </div>

      <div class="game-hud" style="max-width: 440px;">
        <div class="stat-group">
          <div class="stat-pill">
            <span class="stat-label">分數</span>
            <span class="stat-value" id="bm-score">0</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">最高分</span>
            <span class="stat-value" id="bm-best">${best.toLocaleString()}</span>
          </div>
        </div>
        <div class="stat-group">
          <div class="bubble-next-box" title="下一個泡泡">
            <span class="stat-label">下一個</span>
            <div class="bubble-next-preview" id="bm-next"></div>
          </div>
          <button class="btn btn-subtle" id="bm-shake" title="每局三次：叫小女孩衝過來踹框框一腳！">🦶 踹一腳 (<span id="bm-shake-cnt">3</span>)</button>
          <button class="btn btn-subtle" id="bm-restart" title="重新開始">↻ 重來</button>
        </div>
      </div>

      <div class="bubble-stage-outer">
        <div class="bubble-stage-wrap" id="bm-stage">
          <canvas class="bubble-canvas" id="bm-canvas"></canvas>
        </div>

        <!-- 衝刺飛踢小女孩 SVG（精準還原參考近照：圓潤焦糖棕齊瀏海鮑伯頭 + 圓大耳 + 小鼻點 + 乾燥玫瑰粉無袖洋裝） -->
        <svg class="kicker-actor" id="bm-kicker" viewBox="0 0 120 138" aria-hidden="true">
          <!-- 左手（後擺） -->
          <g class="arm-l">
            <path d="M46 86 C36 91 31 99 36 104 C40 107 47 101 51 93 Z" fill="#fff0dc" stroke="#1d1815" stroke-width="2.6" stroke-linejoin="round" />
          </g>

          <!-- 左腿 -->
          <g class="leg-l">
            <path d="M49 112 L46 131 L54 131 L57 112 Z" fill="#fff0dc" stroke="#1d1815" stroke-width="2.6" stroke-linejoin="round" />
            <ellipse cx="51" cy="132" rx="6.5" ry="3.2" fill="#ec929e" stroke="#1d1815" stroke-width="2.2" />
          </g>

          <!-- 右腿（飛踢腿） -->
          <g class="leg-r">
            <path d="M64 112 L70 131 L78 129 L72 111 Z" fill="#fff0dc" stroke="#1d1815" stroke-width="2.6" stroke-linejoin="round" />
            <ellipse cx="76" cy="130" rx="7" ry="3.4" fill="#ec929e" stroke="#1d1815" stroke-width="2.2" />
          </g>

          <!-- 乾燥玫瑰粉無袖洋裝 -->
          <path d="M45 78 L75 78 L82 115 C70 119 50 119 38 115 Z" fill="#ec929e" stroke="#1d1815" stroke-width="2.8" stroke-linejoin="round" />

          <!-- 右手（無袖圓肩 + 可愛手臂） -->
          <g class="arm-r">
            <path d="M51 82 C46 84 44 96 49 104 C53 108 59 104 59 95 C59 86 56 81 51 82 Z" fill="#fff0dc" stroke="#1d1815" stroke-width="2.6" stroke-linejoin="round" />
          </g>

          <!-- 鮑伯頭後方下緣（墊在臉後方，僅露臉頰底下髮尾） -->
          <path d="M19 50 L44 50 L44 85 L18 85 C17 76 17 62 19 50 Z" fill="#9d6328" stroke="#1d1815" stroke-width="2.8" stroke-linejoin="round" />
          <path d="M25 71 L24 84 M32 73 L32 84" stroke="#1d1815" stroke-width="2" stroke-linecap="round" />

          <!-- 圓潤豆豆臉與連體可愛圓大耳（面向右方） -->
          <path d="M36 44 C36 44 37 51 37 54 C30 53 26 59 29 66 C32 72 39 72 42 70 C47 78 58 83 71 82 C87 81 96 70 96 54 C96 45 94 40 94 40 Z" fill="#fff0dc" stroke="#1d1815" stroke-width="2.8" stroke-linejoin="round" />

          <!-- 瀏海下方柔和額頭陰影 -->
          <path d="M39 45 L94 42 L94 46 L40 49 Z" fill="#e6d2bf" opacity="0.7" />

          <!-- 焦糖棕鮑伯頭主體（頭頂至左後髮尾一體成形，耳朵上方完全無橫線接縫！） -->
          <path d="M18 85 C16 64 16 44 19 32 C24 14 41 6 61 7 C84 8 98 22 97 43 L40 47 C38 51 37 54 36 55 C30 52 26 57 28 65 C29 70 33 73 38 72 L36 85 Z" fill="#9d6328" stroke="#1d1815" stroke-width="2.8" stroke-linejoin="round" />
          <!-- 髮尾細線 -->
          <path d="M24 71 L24 84 M31 73 L31 84" stroke="#1d1815" stroke-width="2" stroke-linecap="round" />
          <!-- 4 條微弧齊瀏海分絲線 -->
          <path d="M46 28 Q45 38 41 46 M58 26 Q57 36 53 45 M71 26 Q71 36 68 44 M84 27 Q85 35 83 43" fill="none" stroke="#1d1815" stroke-width="2.1" stroke-linecap="round" />
          <!-- 左側後髮緣微暗陰影 -->
          <path d="M22 25 C19 36 19 52 20 82" fill="none" stroke="#7d4c1c" stroke-width="2.5" stroke-linecap="round" opacity="0.45" />

          <!-- 溫柔可愛表情（助跑與平時：細弧眉 + 大黑圓眼 + 小點鼻 + 單線小微笑） -->
          <g class="face-happy">
            <path d="M51 50 Q57 47 64 50" fill="none" stroke="#1d1815" stroke-width="2.1" stroke-linecap="round" />
            <path d="M77 48 Q84 45 90 48" fill="none" stroke="#1d1815" stroke-width="2.1" stroke-linecap="round" />
            <circle cx="58" cy="58" r="4.8" fill="#1d1815" />
            <circle cx="83" cy="56" r="4.8" fill="#1d1815" />
            <!-- 標誌性小鼻點 -->
            <path d="M73 63 Q74 64.5 73.5 65.5" fill="none" stroke="#1d1815" stroke-width="2" stroke-linecap="round" />
            <!-- 溫柔單線小微笑 -->
            <path d="M64 70 Q71 75 78 70" fill="none" stroke="#1d1815" stroke-width="2.3" stroke-linecap="round" />
          </g>

          <!-- 飛踢瞬間反差萌表情（斜眉 + 咬牙） -->
          <g class="face-fierce">
            <path d="M51 47 L64 52" stroke="#1d1815" stroke-width="2.5" stroke-linecap="round" />
            <path d="M90 46 L78 51" stroke="#1d1815" stroke-width="2.5" stroke-linecap="round" />
            <circle cx="58" cy="58" r="4.6" fill="#1d1815" />
            <circle cx="83" cy="56" r="4.6" fill="#1d1815" />
            <path d="M73 63 Q74 64.5 73.5 65.5" fill="none" stroke="#1d1815" stroke-width="2" stroke-linecap="round" />
            <path d="M64 70 Q71 68 78 70 Q76 76 70 76 Q65 76 64 70 Z" fill="#ffffff" stroke="#1d1815" stroke-width="2.2" stroke-linejoin="round" />
            <line x1="65" y1="72.5" x2="77" y2="72.5" stroke="#1d1815" stroke-width="1.3" />
          </g>
        </svg>

        <!-- 踹中衝擊星芒 -->
        <svg class="kick-burst" id="bm-burst" viewBox="0 0 80 80" aria-hidden="true">
          <polygon points="40,4 49,26 73,20 56,38 75,56 50,52 44,76 34,53 10,60 26,41 8,24 32,27" fill="#facc15" stroke="#ef4444" stroke-width="3.5" stroke-linejoin="round" />
          <text x="40" y="45" text-anchor="middle" fill="#b91c1c" font-size="16" font-weight="900">砰!</text>
        </svg>
      </div>

      <div class="bubble-evo-bar" id="bm-evo" aria-label="泡泡進化順序"></div>
    </div>
  `;

  const modeWrap = container.querySelector('#bm-mode');
  const scoreEl = container.querySelector('#bm-score');
  const bestEl = container.querySelector('#bm-best');
  const nextEl = container.querySelector('#bm-next');
  const shakeBtn = container.querySelector('#bm-shake');
  const shakeCntEl = container.querySelector('#bm-shake-cnt');
  const restartBtn = container.querySelector('#bm-restart');
  const stageOuter = container.querySelector('.bubble-stage-outer');
  const stageWrap = container.querySelector('#bm-stage');
  const kickerEl = container.querySelector('#bm-kicker');
  const burstEl = container.querySelector('#bm-burst');
  const canvas = container.querySelector('#bm-canvas');
  const evoBar = container.querySelector('#bm-evo');
  const ctx = canvas.getContext('2d');

  // 渲染底部進化順序條（隨目前模式顯示全圓形或百變形狀）
  function renderEvoBar() {
    evoBar.innerHTML = TIERS.map((_, idx) => {
      const size = Math.min(28, 15 + idx * 1.3);
      return createShapeBadgeHtml(idx, size);
    }).join('');
  }
  renderEvoBar();

  function randomSpawnTier() {
    // 前 5 階（含圓形與 3、4 號橢圓）隨機出現
    const weights = [28, 26, 22, 16, 8];
    let r = Math.random() * 100;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  function renderNextPreview() {
    const meta = TIER_META[nextTier];
    const size = Math.min(28, Math.max(16, meta.equivR * 0.72));
    nextEl.innerHTML = createShapeBadgeHtml(nextTier, size);
  }

  function resizeCanvas() {
    // 嚴格依剩餘空間計算精準 3:4 等比尺寸，保證正圓永遠是正圓、絕不拉扁
    const outerRect = stageOuter.getBoundingClientRect();
    const availW = Math.min(440, Math.max(180, outerRect.width));
    const availH = Math.max(240, outerRect.height);
    const exactW = Math.floor(Math.min(availW, availH * (WORLD_W / WORLD_H)));
    const exactH = Math.floor(exactW * (WORLD_H / WORLD_W));
    stageWrap.style.width = `${exactW}px`;
    stageWrap.style.height = `${exactH}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(exactW * dpr));
    canvas.height = Math.max(1, Math.round(exactH * dpr));
  }

  function clampAimX(x) {
    const r = TIER_META[currentTier].boundR;
    return Math.max(r + 4, Math.min(WORLD_W - r - 4, x));
  }

  function clientToWorldX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * WORLD_W;
  }

  function wakeAll() {
    for (const b of bubbles) {
      b.sleeping = false;
      b.stillTimer = 0;
    }
  }

  function dropBubble() {
    if (!canDrop || isGameOver) return;
    const tier = currentTier;
    const meta = TIER_META[tier];
    const x = clampAimX(aimX);

    bubbles.push({
      id: nextId++,
      tier,
      r: meta.boundR,
      x,
      y: SPAWN_Y,
      drawX: x,
      drawY: SPAWN_Y,
      vx: (Math.random() - 0.5) * 10,
      vy: 40,
      angle: 0,
      omega: 0,
      drawAngle: 0,
      age: 0,
      happyTimer: 0,
      stillTimer: 0,
      sleeping: false,
    });
    wakeAll();

    sound.playDrop();
    canDrop = false;
    dropCooldown = 0.42;
    currentTier = nextTier;
    nextTier = randomSpawnTier();
    aimX = clampAimX(aimX);
    renderNextPreview();
  }

  function spawnParticles(x, y, color1, color2, count = 14) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 140;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        r: 3 + Math.random() * 4.5,
        color: i % 2 === 0 ? color1 : color2,
        life: 0.48 + Math.random() * 0.2,
        maxLife: 0.65,
      });
    }
  }

  function addScore(pts, x, y, label = '') {
    score += pts;
    scoreEl.textContent = score.toLocaleString();
    const res = storage.updateBestScore(getScoreKey(), score);
    if (res.isNew) {
      best = res.best;
      bestEl.textContent = best.toLocaleString();
    }
    floatTexts.push({
      x,
      y,
      text: label ? `${label} +${pts}` : `+${pts}`,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  function clearKickAnimations() {
    kickTimers.forEach((id) => clearTimeout(id));
    kickTimers = [];
    kickPending = false;
    kickerEl.classList.remove('phase-run', 'phase-kick', 'phase-leave');
    burstEl.classList.remove('boom');
  }

  function updateShakeUI() {
    shakeCntEl.textContent = String(shakesLeft);
    shakeBtn.disabled = shakesLeft <= 0 || shakeTimer > 0 || kickPending || isGameOver;
  }

  function triggerShake() {
    if (isGameOver || shakesLeft <= 0 || shakeTimer > 0 || kickPending) return;
    if (bubbles.length < 2) {
      ui.showToast('場上至少要有 2 顆泡泡才能踹喔！', 1600);
      sound.playError();
      return;
    }

    shakesLeft--;
    kickPending = true;
    shakeGraceTimer = 2.6; // 涵蓋助跑 + 踹中搖晃 + 落下緩衝，絕不誤判 Game Over
    updateShakeUI();

    // 階段 1：小人噠噠噠衝刺跑過來
    kickerEl.classList.remove('phase-run', 'phase-kick', 'phase-leave');
    burstEl.classList.remove('boom');
    void kickerEl.offsetWidth;
    kickerEl.classList.add('phase-run');

    // 階段 2（0.42s）：凌空飛踢「砰！」踹中框框 -> 引爆漫畫星芒與強力物理搖晃
    kickTimers.push(setTimeout(() => {
      if (isGameOver) return;
      kickerEl.classList.remove('phase-run');
      kickerEl.classList.add('phase-kick');
      burstEl.classList.add('boom');
      sound.playKickHit?.();

      kickPending = false;
      shakeTimer = 1.05;
      wakeAll();

      // 被從左側猛踹一腳：泡泡向右上方大力飛起翻騰！
      for (const b of bubbles) {
        b.vy -= 240 + Math.random() * 130;
        b.vx += 180 + Math.random() * 200;
        if (TIERS[b.tier].shape !== 'circle') {
          b.omega += (Math.random() - 0.3) * 5.2;
        }
      }
    }, 420));

    // 階段 3（0.76s）：踹完瀟灑轉身溜走
    kickTimers.push(setTimeout(() => {
      kickerEl.classList.remove('phase-kick');
      kickerEl.classList.add('phase-leave');
    }, 760));

    // 清除狀態
    kickTimers.push(setTimeout(() => {
      kickerEl.classList.remove('phase-leave');
      burstEl.classList.remove('boom');
    }, 1360));

    sound.playKickRun?.();
  }

  function resetGame() {
    clearKickAnimations();
    TIERS = MODE_TIERS[mode];
    TIER_META = MODE_META[mode];
    score = 0;
    best = storage.getBestScore(getScoreKey());
    bubbles = [];
    particles = [];
    floatTexts = [];
    currentTier = randomSpawnTier();
    nextTier = randomSpawnTier();
    aimX = WORLD_W / 2;
    canDrop = true;
    dropCooldown = 0;
    isGameOver = false;
    dangerTimer = 0;
    comboCount = 0;
    comboResetTimer = 0;
    shakesLeft = 3;
    shakeTimer = 0;
    shakeGraceTimer = 0;
    stageWrap.style.transform = '';
    scoreEl.textContent = '0';
    bestEl.textContent = best.toLocaleString();
    updateShakeUI();
    renderEvoBar();
    renderNextPreview();
  }

  function triggerGameOver() {
    isGameOver = true;
    updateShakeUI();
    sound.playGameOver();
    const res = storage.updateBestScore(getScoreKey(), score);
    ui.showModal({
      title: '泡泡滿出來啦！',
      html: `
        <p style="font-size:16px;margin:4px 0 8px;">本局分數：<strong style="font-size:24px;color:var(--accent);">${score.toLocaleString()}</strong></p>
        <p style="margin:0;">${res.isNew ? '🎉 恭喜打破最高紀錄！' : `歷史最高分：${res.best.toLocaleString()}`}</p>
      `,
      actions: [
        { label: '回大廳', onClick: () => { ui.hideModal(); ui.goHome(); } },
        { label: '再玩一次', primary: true, onClick: () => { ui.hideModal(); resetGame(); } },
      ],
    });
  }

  // 處理單顆多形狀剛體與地板／左右牆壁的精準碰撞（包含偏心力矩讓正方形、橢圓自然倒平）
  function resolveWallBounds(b, applyImpulse = true) {
    const meta = TIER_META[b.tier];
    const verts = getWorldVerts(b);

    if (!verts) {
      // 圓形邊界碰撞
      if (b.x - meta.boundR < 0) {
        b.x = meta.boundR;
        if (applyImpulse) b.vx = Math.abs(b.vx) > 55 ? Math.abs(b.vx) * 0.56 : 0;
        b.contacts++;
      } else if (b.x + meta.boundR > WORLD_W) {
        b.x = WORLD_W - meta.boundR;
        if (applyImpulse) b.vx = Math.abs(b.vx) > 55 ? -Math.abs(b.vx) * 0.56 : 0;
        b.contacts++;
      }
      if (b.y + meta.boundR > WORLD_H) {
        b.y = WORLD_H - meta.boundR;
        if (applyImpulse) {
          b.vy = b.vy > 65 ? -b.vy * 0.52 : 0;
          b.vx *= Math.abs(b.vx) < 16 ? 0.8 : 0.992;
          if (Math.abs(b.vx) < 2) b.vx = 0;
        }
        b.contacts++;
      }
      return;
    }

    // 非圓形（橢圓、正方形、六邊形）：找最突出的頂點並施加真實偏心力矩
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
    let leftV = verts[0], rightV = verts[0], botSumX = 0, botCnt = 0;

    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      if (v.x < minX) { minX = v.x; leftV = v; }
      if (v.x > maxX) { maxX = v.x; rightV = v; }
      if (v.y > maxY + 0.6) {
        maxY = v.y;
        botSumX = v.x;
        botCnt = 1;
      } else if (Math.abs(v.y - maxY) <= 0.6) {
        botSumX += v.x;
        botCnt++;
      }
    }

    if (minX < 0) {
      b.x += -minX;
      b.contacts++;
      if (applyImpulse) {
        if (b.vx < 0) {
          const rest = Math.abs(b.vx) > 55 ? 0.52 : 0;
          const ry = leftV.y - b.y;
          const vn = b.vx - b.omega * ry;
          if (vn < 0) {
            const denom = 1 / meta.mass + (ry * ry) / meta.inertia;
            const j = -(1 + rest) * vn / denom;
            b.vx += j / meta.mass;
            b.omega -= (ry * j) / meta.inertia;
          }
        }
      }
    } else if (maxX > WORLD_W) {
      b.x -= (maxX - WORLD_W);
      b.contacts++;
      if (applyImpulse) {
        if (b.vx > 0) {
          const rest = Math.abs(b.vx) > 55 ? 0.52 : 0;
          const ry = rightV.y - b.y;
          const vn = -b.vx + b.omega * ry;
          if (vn < 0) {
            const denom = 1 / meta.mass + (ry * ry) / meta.inertia;
            const j = -(1 + rest) * vn / denom;
            b.vx -= j / meta.mass;
            b.omega += (ry * j) / meta.inertia;
          }
        }
      }
    }

    if (maxY > WORLD_H) {
      b.y -= (maxY - WORLD_H);
      b.contacts++;
      if (applyImpulse) {
        const cx = botSumX / botCnt;
        const rx = cx - b.x;
        const ry = WORLD_H - b.y;
        const vn = b.vy + b.omega * rx;
        if (vn > 0) {
          const rest = vn > 70 ? 0.48 : 0;
          const denom = 1 / meta.mass + (rx * rx) / meta.inertia;
          const j = -(1 + rest) * vn / denom;
          b.vy += j / meta.mass;
          // 偏心力矩：正方形角著地或橢圓斜立時自然倒平貼地
          b.omega += (rx * j) / meta.inertia;
        }
        // 地板水平摩擦與旋轉阻尼（避免貼地微抖）
        b.vx *= Math.abs(b.vx) < 20 ? 0.8 : 0.96;
        if (botCnt >= 2) {
          // 兩點以上平貼地板時穩定煞車
          b.omega *= 0.72;
        } else {
          b.omega *= 0.94;
        }
        if (Math.abs(b.vx) < 2) b.vx = 0;
        if (Math.abs(b.omega) < 0.05) b.omega = 0;
      }
    }
  }

  // 物理步進更新
  function stepPhysics(dt) {
    if (!canDrop) {
      dropCooldown -= dt;
      if (dropCooldown <= 0) canDrop = true;
    }

    if (comboResetTimer > 0) {
      comboResetTimer -= dt;
      if (comboResetTimer <= 0) comboCount = 0;
    }

    // 搖一搖動畫與物理同步加速度（強力翻騰模式）
    let shakeAccelX = 0;
    let shakeAccelY = 0;
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
      const decay = shakeTimer / 1.05;
      const phase = (1.05 - shakeTimer) * 34;
      const sinVal = Math.sin(phase);
      const cosVal = Math.cos(phase * 1.6);
      const offsetX = sinVal * 18 * decay;
      const offsetY = cosVal * 6 * decay;
      const rotDeg = sinVal * 3.2 * decay;
      stageWrap.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(2)}deg)`;
      shakeAccelX = sinVal * 5200 * decay;
      shakeAccelY = cosVal * 1100 * decay;
      if (shakeTimer === 0) {
        stageWrap.style.transform = '';
        updateShakeUI();
      }
    }
    if (shakeGraceTimer > 0) {
      shakeGraceTimer = Math.max(0, shakeGraceTimer - dt);
    }

    for (const b of bubbles) {
      b.frameStartX = b.x;
      b.frameStartY = b.y;
    }

    const subDt = dt / SUB_STEPS;
    const pendingMerges = [];
    const mergedIds = new Set();

    for (let s = 0; s < SUB_STEPS; s++) {
      // 1. 重力、位置與旋轉積分
      for (const b of bubbles) {
        b.stepStartX = b.x;
        b.stepStartY = b.y;
        b.contacts = 0;
        if (b.sleeping) continue;

        b.vy += (GRAVITY + shakeAccelY) * subDt;
        if (shakeAccelX !== 0) {
          b.vx += shakeAccelX * subDt;
        }
        b.vx *= 0.9985;
        b.vy *= 0.999;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;

        // 非圓形由真實剛體角速度驅動旋轉；圓形在幀尾由實際水平滾動距離驅動（永不原地自轉）
        if (TIERS[b.tier].shape !== 'circle') {
          b.omega = Math.max(-9, Math.min(9, b.omega * 0.99));
          b.angle += b.omega * subDt;
        }

        resolveWallBounds(b, true);
      }

      // 快取各剛體本步的世界座標頂點
      const len = bubbles.length;
      const vertsCache = new Array(len);
      for (let i = 0; i < len; i++) {
        vertsCache[i] = getWorldVerts(bubbles[i]);
      }

      // 2. 多形狀 SAT 碰撞偵測與真實剛體衝量回應
      for (let i = 0; i < len; i++) {
        const a = bubbles[i];
        if (mergedIds.has(a.id)) continue;
        for (let j = i + 1; j < len; j++) {
          const b = bubbles[j];
          if (mergedIds.has(b.id)) continue;
          if (a.sleeping && b.sleeping && a.tier !== b.tier) continue;

          const col = detectCollision(a, b, vertsCache[i], vertsCache[j]);
          if (!col) continue;

          // 同等級碰撞 -> 觸發合成
          if (a.tier === b.tier) {
            mergedIds.add(a.id);
            mergedIds.add(b.id);
            pendingMerges.push([a, b]);
            continue;
          }

          const relSpeed = Math.hypot(b.vx - a.vx, b.vy - a.vy);
          if (relSpeed > 24) {
            a.sleeping = false; a.stillTimer = 0;
            b.sleeping = false; b.stillTimer = 0;
          }

          a.contacts++;
          b.contacts++;

          const metaA = TIER_META[a.tier];
          const metaB = TIER_META[b.tier];
          const invMA = a.sleeping ? 0 : 1 / metaA.mass;
          const invMB = b.sleeping ? 0 : 1 / metaB.mass;
          const invIA = (a.sleeping || TIERS[a.tier].shape === 'circle') ? 0 : 1 / metaA.inertia;
          const invIB = (b.sleeping || TIERS[b.tier].shape === 'circle') ? 0 : 1 / metaB.inertia;
          const totalInvM = invMA + invMB;
          if (totalInvM === 0) continue;

          // 溫和初始位置分離
          const corr = col.overlap * 0.5;
          a.x -= col.nx * corr * (invMA / totalInvM);
          a.y -= col.ny * corr * (invMA / totalInvM);
          b.x += col.nx * corr * (invMB / totalInvM);
          b.y += col.ny * corr * (invMB / totalInvM);

          // 計算接觸點相對速度（包含非圓形旋轉帶來的偏心速度）
          const rax = col.cx - a.x;
          const ray = col.cy - a.y;
          const rbx = col.cx - b.x;
          const rby = col.cy - b.y;

          const vax = a.vx - a.omega * ray;
          const vay = a.vy + a.omega * rax;
          const vbx = b.vx - b.omega * rby;
          const vby = b.vy + b.omega * rbx;

          const rvx = vbx - vax;
          const rvy = vby - vay;
          const velAlongNormal = rvx * col.nx + rvy * col.ny;

          if (velAlongNormal < 0) {
            const impactSpeed = -velAlongNormal;
            const restitution = impactSpeed > 85 ? 0.66 : 0;
            const raCrossN = rax * col.ny - ray * col.nx;
            const rbCrossN = rbx * col.ny - rby * col.nx;
            const denom = totalInvM + raCrossN * raCrossN * invIA + rbCrossN * rbCrossN * invIB;
            const jImp = -(1 + restitution) * velAlongNormal / denom;

            a.vx -= jImp * col.nx * invMA;
            a.vy -= jImp * col.ny * invMA;
            b.vx += jImp * col.nx * invMB;
            b.vy += jImp * col.ny * invMB;

            if (invIA > 0) a.omega -= raCrossN * jImp * invIA * 0.85;
            if (invIB > 0) b.omega += rbCrossN * jImp * invIB * 0.85;
          }
        }
      }

      // 3. 純幾何位置約束求解（5 次迭代）：確保多形狀塞滿重壓下零重疊且絕不抖動
      for (let iter = 0; iter < 5; iter++) {
        for (let i = 0; i < len; i++) {
          vertsCache[i] = getWorldVerts(bubbles[i]);
        }
        for (let i = 0; i < len; i++) {
          const a = bubbles[i];
          if (mergedIds.has(a.id)) continue;
          for (let j = i + 1; j < len; j++) {
            const b = bubbles[j];
            if (mergedIds.has(b.id) || a.tier === b.tier) continue;
            if (a.sleeping && b.sleeping) continue;
            const col = detectCollision(a, b, vertsCache[i], vertsCache[j]);
            if (col && col.overlap > 0.02) {
              const invMA = a.sleeping ? 0 : 1 / TIER_META[a.tier].mass;
              const invMB = b.sleeping ? 0 : 1 / TIER_META[b.tier].mass;
              const totalInvM = invMA + invMB;
              if (totalInvM > 0) {
                const push = col.overlap * 0.88;
                a.x -= col.nx * push * (invMA / totalInvM);
                a.y -= col.ny * push * (invMA / totalInvM);
                b.x += col.nx * push * (invMB / totalInvM);
                b.y += col.ny * push * (invMB / totalInvM);
              }
            }
          }
        }
        for (const b of bubbles) {
          if (mergedIds.has(b.id) || b.sleeping) continue;
          resolveWallBounds(b, false);
        }
      }

      // 4. PBD 真實速度同步與止穩：消除假重力速度累積
      for (const b of bubbles) {
        if (mergedIds.has(b.id) || b.sleeping) continue;
        if (b.contacts >= 1) {
          const actualVx = (b.x - b.stepStartX) / subDt;
          const actualVy = (b.y - b.stepStartY) / subDt;
          if (b.vy > 0 && actualVy < b.vy * 0.5) {
            b.vy = Math.max(0, actualVy);
          }
          if (Math.abs(actualVx) < Math.abs(b.vx) * 0.5 && Math.abs(b.vx) < 45) {
            b.vx = actualVx;
          }
          if (b.contacts >= 2 && b.vx * b.vx + b.vy * b.vy < 140) {
            b.vx *= 0.76;
            b.vy *= 0.76;
            b.omega *= 0.75;
            if (Math.abs(b.vx) < 2) b.vx = 0;
            if (Math.abs(b.vy) < 2) b.vy = 0;
            if (Math.abs(b.omega) < 0.05) b.omega = 0;
          }
        }
      }
    }

    // 每幀結尾：更新睡眠鎖定、防抖繪製座標與圓形滾動角
    for (const b of bubbles) {
      if (mergedIds.has(b.id)) continue;
      const frameDx = b.x - b.frameStartX;
      const frameDy = b.y - b.frameStartY;
      const frameMove = Math.hypot(frameDx, frameDy);
      const speed = Math.hypot(b.vx, b.vy);
      const isCircle = TIERS[b.tier].shape === 'circle';

      if (!b.sleeping) {
        if (b.age > 0.45 && b.contacts >= 1 && frameMove < 0.45 && speed < 24 && Math.abs(b.omega) < 0.35) {
          b.stillTimer = (b.stillTimer || 0) + dt;
          if (b.stillTimer >= 0.35) {
            b.sleeping = true;
            b.vx = 0;
            b.vy = 0;
            b.omega = 0;
          }
        } else {
          b.stillTimer = 0;
        }

        if (isCircle && Math.abs(frameDx) > 0.35) {
          b.angle = (b.angle || 0) + frameDx / TIER_META[b.tier].equivR;
        }
      }

      // 繪製座標與角度防抖死區
      if (b.drawX === undefined) {
        b.drawX = b.x;
        b.drawY = b.y;
        b.drawAngle = b.angle;
      } else if (b.sleeping || (Math.hypot(b.x - b.drawX, b.y - b.drawY) < 0.5 && Math.abs(b.angle - b.drawAngle) < 0.015 && speed < 20)) {
        // 保持靜止繪製避免肉眼次像素閃動
      } else {
        b.drawX = b.x;
        b.drawY = b.y;
        b.drawAngle = b.angle;
      }
    }

    // 處理本幀所有合成
    if (pendingMerges.length > 0) {
      bubbles = bubbles.filter((b) => !mergedIds.has(b.id));
      wakeAll();
      for (const [a, b] of pendingMerges) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        comboCount++;
        comboResetTimer = 1.15;
        const bonusMul = comboCount > 1 ? 1 + (comboCount - 1) * 0.25 : 1;

        if (a.tier < TIERS.length - 1) {
          const newTier = a.tier + 1;
          const t = TIERS[newTier];
          const meta = TIER_META[newTier];
          const clampedX = Math.max(meta.boundR, Math.min(WORLD_W - meta.boundR, mx));
          const clampedY = Math.min(WORLD_H - meta.boundR, my);
          bubbles.push({
            id: nextId++,
            tier: newTier,
            r: meta.boundR,
            x: clampedX,
            y: clampedY,
            drawX: clampedX,
            drawY: clampedY,
            vx: (a.vx + b.vx) * 0.4,
            vy: Math.min((a.vy + b.vy) * 0.4, -100),
            angle: 0,
            omega: (Math.random() - 0.5) * 1.2,
            drawAngle: 0,
            age: 0.4,
            happyTimer: 0.9,
            stillTimer: 0,
            sleeping: false,
          });
          sound.playMerge(newTier + 1);
          spawnParticles(clampedX, clampedY, t.c1, t.c2, 14 + newTier);
          const pts = Math.round(t.score * bonusMul);
          addScore(pts, clampedX, clampedY - meta.equivR * 0.5, comboCount > 1 ? `${comboCount}連擊!` : '');
        } else {
          sound.playWin();
          spawnParticles(mx, my, '#fde047', '#ec4899', 36);
          addScore(Math.round(1000 * bonusMul), mx, my, '終極大爆發!');
        }
      }
    }

    // 檢查警戒線
    let overDanger = false;
    for (const b of bubbles) {
      b.age += dt;
      if (b.happyTimer > 0) b.happyTimer -= dt;
      if (b.age > 0.85 && b.y - TIER_META[b.tier].equivR < DANGER_Y) {
        overDanger = true;
      }
    }

    if (overDanger && shakeGraceTimer <= 0) {
      dangerTimer += dt;
      if (dangerTimer >= 2.5) triggerGameOver();
    } else {
      dangerTimer = Math.max(0, dangerTimer - dt * 2.5);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
      else {
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
      else ft.y -= 36 * dt;
    }
  }

  // 建立各形狀的 Canvas 路徑（在已 translate + rotate 後呼叫）
  function traceShapePath(t) {
    ctx.beginPath();
    if (t.shape === 'circle') {
      ctx.arc(0, 0, t.r, 0, Math.PI * 2);
    } else if (t.shape === 'oval') {
      ctx.ellipse(0, 0, t.rx, t.ry, 0, 0, Math.PI * 2);
    } else if (t.shape === 'square') {
      const h = t.half;
      const cr = t.cr;
      ctx.moveTo(-h + cr, -h);
      ctx.lineTo(h - cr, -h);
      ctx.quadraticCurveTo(h, -h, h, -h + cr);
      ctx.lineTo(h, h - cr);
      ctx.quadraticCurveTo(h, h, h - cr, h);
      ctx.lineTo(-h + cr, h);
      ctx.quadraticCurveTo(-h, h, -h, h - cr);
      ctx.lineTo(-h, -h + cr);
      ctx.quadraticCurveTo(-h, -h, -h + cr, -h);
      ctx.closePath();
    } else if (t.shape === 'hex') {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 - Math.PI / 6;
        const px = Math.cos(a) * t.r;
        const py = Math.sin(a) * t.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  // 繪製單顆多形狀水晶泡泡
  function drawBubble(x, y, tierIdx, happy = false, alpha = 1, angle = 0) {
    const t = TIERS[tierIdx];
    const meta = TIER_META[tierIdx];
    const drawR = meta.equivR;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);

    // 漸層填色
    const grad = ctx.createRadialGradient(-drawR * 0.3, -drawR * 0.3, drawR * 0.08, 0, 0, meta.boundR * 1.05);
    if (t.rainbow) {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.35, '#f472b6');
      grad.addColorStop(0.7, '#818cf8');
      grad.addColorStop(1, '#06b6d4');
    } else {
      grad.addColorStop(0, t.c1);
      grad.addColorStop(1, t.c2);
    }

    traceShapePath(t);
    ctx.fillStyle = grad;
    ctx.fill();

    // 晶透外框
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.stroke();

    // 頂部玻璃高光（隨形狀微調位置）
    ctx.beginPath();
    if (t.shape === 'square') {
      ctx.roundRect?.(-t.half * 0.68, -t.half * 0.72, t.half * 0.78, t.half * 0.24, 6);
      if (!ctx.roundRect) ctx.ellipse(-t.half * 0.32, -t.half * 0.52, t.half * 0.34, t.half * 0.14, -0.25, 0, Math.PI * 2);
    } else if (t.shape === 'oval') {
      ctx.ellipse(-t.rx * 0.26, -t.ry * 0.42, t.rx * 0.32, t.ry * 0.16, -0.25, 0, Math.PI * 2);
    } else {
      ctx.ellipse(-drawR * 0.28, -drawR * 0.34, drawR * 0.28, drawR * 0.15, -0.5, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.fill();

    // 可愛微表情（跟著形狀一起旋轉）
    const faceR = t.shape === 'oval' ? t.ry : drawR;
    const eyeY = -faceR * 0.06;
    const eyeX = faceR * 0.26;
    const eyeR = Math.max(1.8, faceR * 0.08);
    ctx.fillStyle = 'rgba(25, 25, 45, 0.74)';
    ctx.strokeStyle = 'rgba(25, 25, 45, 0.74)';
    ctx.lineWidth = Math.max(1.5, faceR * 0.065);
    ctx.lineCap = 'round';

    if (happy) {
      [-eyeX, eyeX].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY + 1, eyeR * 1.4, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
    } else {
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 微笑嘴型
    ctx.beginPath();
    ctx.arc(0, faceR * 0.06, faceR * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 底部柔和等級數字
    if (faceR >= 19) {
      ctx.font = `800 ${Math.round(faceR * 0.36)}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(String(tierIdx + 1), 0, faceR * 0.56);
    }

    ctx.restore();
  }

  function render() {
    // 使用單一等比縮放係數（scaleX === scaleY），數學上保證圓形 100% 為正圓
    const scale = Math.min(canvas.width / WORLD_W, canvas.height / WORLD_H);
    const offsetX = (canvas.width - WORLD_W * scale) * 0.5;
    const offsetY = (canvas.height - WORLD_H * scale) * 0.5;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 警戒線
    const inDanger = dangerTimer > 0.05;
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.lineWidth = inDanger ? 2.5 : 1.5;
    ctx.strokeStyle = inDanger
      ? `rgba(239, 68, 68, ${0.55 + Math.sin(performance.now() * 0.015) * 0.35})`
      : 'rgba(148, 163, 184, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, DANGER_Y);
    ctx.lineTo(WORLD_W, DANGER_Y);
    ctx.stroke();
    ctx.restore();

    if (inDanger) {
      const remain = Math.max(0, 2.5 - dangerTimer);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.font = '800 12px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`警戒 ${remain.toFixed(1)}s`, WORLD_W - 10, DANGER_Y - 6);
    }

    // 瞄準虛線與待落下泡泡
    if (canDrop && !isGameOver) {
      const previewX = clampAimX(aimX);
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.38)';
      ctx.beginPath();
      ctx.moveTo(previewX, SPAWN_Y);
      ctx.lineTo(previewX, WORLD_H);
      ctx.stroke();
      ctx.restore();

      drawBubble(previewX, SPAWN_Y, currentTier, false, 0.92, 0);
    }

    // 繪製所有泡泡
    for (const b of bubbles) {
      drawBubble(b.drawX ?? b.x, b.drawY ?? b.y, b.tier, b.happyTimer > 0, 1, b.drawAngle ?? b.angle ?? 0);
    }

    // 繪製粒子
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 繪製漂浮加分文字
    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = '900 16px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  let rafId = 0;
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    if (!isGameOver) stepPhysics(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function onPointerDown(e) {
    if (isGameOver) return;
    e.preventDefault();
    pointerActive = true;
    aimX = clampAimX(clientToWorldX(e.clientX));
    canvas.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (isGameOver) return;
    if (e.pointerType === 'mouse' || pointerActive) {
      aimX = clampAimX(clientToWorldX(e.clientX));
    }
  }

  function onPointerUp(e) {
    if (!pointerActive || isGameOver) return;
    pointerActive = false;
    aimX = clampAimX(clientToWorldX(e.clientX));
    dropBubble();
  }

  function onKeyDown(e) {
    if (isGameOver) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      aimX = clampAimX(aimX - 18);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      aimX = clampAimX(aimX + 18);
    } else if (e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      dropBubble();
    }
  }

  modeWrap.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.mode === mode) return;
      sound.playClick();
      modeWrap.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      resetGame();
    });
  });

  shakeBtn.addEventListener('click', () => {
    triggerShake();
  });

  restartBtn.addEventListener('click', () => {
    sound.playClick();
    resetGame();
  });

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', () => { pointerActive = false; });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', resizeCanvas);

  let resizeObs = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(() => resizeCanvas());
    resizeObs.observe(stageOuter);
  }

  renderNextPreview();
  resizeCanvas();
  requestAnimationFrame(resizeCanvas);
  rafId = requestAnimationFrame(loop);

  return () => {
    clearKickAnimations();
    resizeObs?.disconnect();
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', resizeCanvas);
  };
}
