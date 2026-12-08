// 遊戲 3：水果消消樂合集（三大模式：平面連連看 / 立體麻將 2 消 / 三消堆疊 3 消）
import { sound } from '../audio.js';
import { storage } from '../storage.js';

// 18 種高辨識度精繪 SVG 水果
const FRUITS = [
  {
    id: 'strawberry',
    name: '草莓',
    bg: '#ffe4e6',
    svg: `<svg viewBox="0 0 64 64"><path d="M32 56C20 52 13 38 15 26C17 18 24 15 32 16C40 15 47 18 49 26C51 38 44 52 32 56Z" fill="#f43f5e"/><path d="M22 17C24 11 30 9 32 14C34 9 40 11 42 17C38 19 35 19 32 17C29 19 26 19 22 17Z" fill="#22c55e"/><circle cx="24" cy="28" r="1.8" fill="#fef08a"/><circle cx="32" cy="25" r="1.8" fill="#fef08a"/><circle cx="40" cy="28" r="1.8" fill="#fef08a"/><circle cx="27" cy="38" r="1.8" fill="#fef08a"/><circle cx="37" cy="38" r="1.8" fill="#fef08a"/><circle cx="32" cy="46" r="1.8" fill="#fef08a"/></svg>`,
  },
  {
    id: 'orange',
    name: '柳橙',
    bg: '#ffedd5',
    svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="36" r="20" fill="#fb923c"/><circle cx="25" cy="29" r="5" fill="#fed7aa" opacity="0.65"/><path d="M32 16C33 10 39 8 43 11C40 15 36 17 32 16Z" fill="#22c55e"/><path d="M32 17V10" stroke="#92400e" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'lemon',
    name: '檸檬',
    bg: '#fef9c3',
    svg: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="34" rx="22" ry="16" transform="rotate(-20 32 34)" fill="#facc15"/><circle cx="13" cy="41" r="4" fill="#eab308"/><circle cx="51" cy="27" r="4" fill="#eab308"/><path d="M23 26C28 23 36 22 41 24" stroke="#fef9c3" stroke-width="3.5" stroke-linecap="round"/><path d="M34 15C38 10 44 10 46 15C41 17 37 17 34 15Z" fill="#22c55e"/></svg>`,
  },
  {
    id: 'apple',
    name: '青蘋果',
    bg: '#dcfce7',
    svg: `<svg viewBox="0 0 64 64"><path d="M32 20C24 16 13 22 14 35C15 48 24 56 32 53C40 56 49 48 50 35C51 22 40 16 32 20Z" fill="#4ade80"/><path d="M23 28C20 32 20 38 22 42" stroke="#bbf7d0" stroke-width="3.5" stroke-linecap="round"/><path d="M32 20C32 14 34 11 36 9" stroke="#92400e" stroke-width="3" stroke-linecap="round"/><path d="M33 15C38 10 44 11 45 16C40 18 36 18 33 15Z" fill="#16a34a"/></svg>`,
  },
  {
    id: 'watermelon',
    name: '西瓜',
    bg: '#fce7f3',
    svg: `<svg viewBox="0 0 64 64"><path d="M10 26C10 44 20 54 32 54C44 54 54 44 54 26Z" fill="#16a34a"/><path d="M14 26C14 41 22 49 32 49C42 49 50 41 50 26Z" fill="#dcfce7"/><path d="M17 26C17 38 24 45 32 45C40 45 47 38 47 26Z" fill="#ef4444"/><circle cx="25" cy="33" r="2" fill="#1f2937"/><circle cx="32" cy="38" r="2" fill="#1f2937"/><circle cx="39" cy="33" r="2" fill="#1f2937"/><circle cx="32" cy="30" r="2" fill="#1f2937"/></svg>`,
  },
  {
    id: 'grape',
    name: '葡萄',
    bg: '#f3e8ff',
    svg: `<svg viewBox="0 0 64 64"><path d="M32 10V18" stroke="#78350f" stroke-width="3" stroke-linecap="round"/><path d="M32 15C38 10 45 12 45 17C40 19 35 18 32 15Z" fill="#22c55e"/><circle cx="24" cy="24" r="7" fill="#9333ea"/><circle cx="32" cy="24" r="7" fill="#a855f7"/><circle cx="40" cy="24" r="7" fill="#9333ea"/><circle cx="20" cy="34" r="7" fill="#7e22ce"/><circle cx="28" cy="34" r="7" fill="#a855f7"/><circle cx="36" cy="34" r="7" fill="#9333ea"/><circle cx="44" cy="34" r="7" fill="#7e22ce"/><circle cx="26" cy="44" r="7" fill="#9333ea"/><circle cx="36" cy="44" r="7" fill="#a855f7"/><circle cx="31" cy="52" r="6.5" fill="#7e22ce"/></svg>`,
  },
  {
    id: 'cherry',
    name: '櫻桃',
    bg: '#fee2e2',
    svg: `<svg viewBox="0 0 64 64"><path d="M22 38C24 24 30 16 36 12C35 20 38 28 42 38" fill="none" stroke="#15803d" stroke-width="3" stroke-linecap="round"/><circle cx="21" cy="44" r="11" fill="#dc2626"/><circle cx="43" cy="45" r="11" fill="#b91c1c"/><circle cx="17" cy="40" r="3" fill="#fca5a5"/><circle cx="39" cy="41" r="3" fill="#fca5a5"/></svg>`,
  },
  {
    id: 'peach',
    name: '水蜜桃',
    bg: '#ffedd5',
    svg: `<svg viewBox="0 0 64 64"><path d="M32 54C18 49 12 36 16 25C19 18 27 17 32 22C37 17 45 18 48 25C52 36 46 49 32 54Z" fill="#fb7185"/><path d="M32 22C27 28 28 40 32 54" stroke="#fda4af" stroke-width="2.5" fill="none"/><path d="M32 20C36 13 43 12 46 17C41 20 36 21 32 20Z" fill="#22c55e"/></svg>`,
  },
  {
    id: 'pineapple',
    name: '鳳梨',
    bg: '#fef3c7',
    svg: `<svg viewBox="0 0 64 64"><path d="M24 22L20 10L29 17L32 7L35 17L44 10L40 22Z" fill="#16a34a"/><rect x="19" y="21" width="26" height="34" rx="13" fill="#f59e0b"/><path d="M23 28L41 44M23 39L38 52M41 28L23 44M41 39L26 52" stroke="#b45309" stroke-width="2" opacity="0.55"/></svg>`,
  },
  {
    id: 'kiwi',
    name: '奇異果',
    bg: '#ecfccb',
    svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="#854d0e"/><circle cx="32" cy="32" r="18" fill="#84cc16"/><ellipse cx="32" cy="32" rx="7" ry="6" fill="#ecfccb"/><circle cx="32" cy="20" r="1.6" fill="#1f2937"/><circle cx="32" cy="44" r="1.6" fill="#1f2937"/><circle cx="20" cy="32" r="1.6" fill="#1f2937"/><circle cx="44" cy="32" r="1.6" fill="#1f2937"/><circle cx="23" cy="23" r="1.6" fill="#1f2937"/><circle cx="41" cy="23" r="1.6" fill="#1f2937"/><circle cx="23" cy="41" r="1.6" fill="#1f2937"/><circle cx="41" cy="41" r="1.6" fill="#1f2937"/></svg>`,
  },
  {
    id: 'banana',
    name: '香蕉',
    bg: '#fef9c3',
    svg: `<svg viewBox="0 0 64 64"><path d="M16 44C26 52 46 46 50 22C50 18 47 16 45 18C41 34 29 40 18 39C14 39 13 42 16 44Z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/><path d="M46 18L49 12" stroke="#78350f" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'blueberry',
    name: '藍莓',
    bg: '#dbeafe',
    svg: `<svg viewBox="0 0 64 64"><circle cx="24" cy="38" r="13" fill="#2563eb"/><circle cx="41" cy="36" r="14" fill="#3b82f6"/><circle cx="33" cy="23" r="11" fill="#1d4ed8"/><circle cx="37" cy="31" r="3" fill="#93c5fd"/><path d="M30 14L33 17L36 14" stroke="#1e3a8a" stroke-width="2.5" fill="none"/></svg>`,
  },
  {
    id: 'mango',
    name: '芒果',
    bg: '#fef3c7',
    svg: `<svg viewBox="0 0 64 64"><path d="M42 16C52 24 50 42 36 51C24 58 14 50 16 39C18 28 30 12 42 16Z" fill="#f59e0b"/><path d="M39 20C45 26 44 37 36 44" stroke="#fde047" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M42 16L46 10" stroke="#78350f" stroke-width="3" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'pear',
    name: '梨子',
    bg: '#ecfccb',
    svg: `<svg viewBox="0 0 64 64"><path d="M32 16C26 16 24 23 22 29C19 36 16 42 20 49C24 55 40 55 44 49C48 42 45 36 42 29C40 23 38 16 32 16Z" fill="#a3e635"/><path d="M32 16V9" stroke="#78350f" stroke-width="3" stroke-linecap="round"/><path d="M33 13C38 9 43 10 44 15C39 17 35 16 33 13Z" fill="#16a34a"/><circle cx="25" cy="40" r="3" fill="#d9f99d"/></svg>`,
  },
  {
    id: 'dragonfruit',
    name: '火龍果',
    bg: '#fce7f3',
    svg: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="34" rx="18" ry="22" fill="#db2777"/><ellipse cx="32" cy="34" rx="13" ry="17" fill="#fdf2f8"/><circle cx="28" cy="28" r="1.5" fill="#1f2937"/><circle cx="36" cy="28" r="1.5" fill="#1f2937"/><circle cx="32" cy="34" r="1.5" fill="#1f2937"/><circle cx="27" cy="40" r="1.5" fill="#1f2937"/><circle cx="37" cy="40" r="1.5" fill="#1f2937"/><path d="M22 14L28 18M42 14L36 18M15 24L20 26M49 24L44 26" stroke="#22c55e" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'avocado',
    name: '酪梨',
    bg: '#dcfce7',
    svg: `<svg viewBox="0 0 64 64"><path d="M32 10C22 10 15 28 16 40C17 50 24 56 32 56C40 56 47 50 48 40C49 28 42 10 32 10Z" fill="#15803d"/><path d="M32 15C25 15 20 29 21 40C22 47 26 51 32 51C38 51 42 47 43 40C44 29 39 15 32 15Z" fill="#bef264"/><circle cx="32" cy="40" r="9" fill="#92400e"/><circle cx="29" cy="37" r="2.5" fill="#d97706"/></svg>`,
  },
  {
    id: 'coconut',
    name: '椰子',
    bg: '#f1f5f9',
    svg: `<svg viewBox="0 0 64 64"><circle cx="32" cy="34" r="21" fill="#78350f"/><circle cx="32" cy="34" r="16" fill="#ffffff"/><circle cx="32" cy="34" r="11" fill="#e2e8f0"/><path d="M25 29C27 26 30 25 33 25" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'pomegranate',
    name: '石榴',
    bg: '#ffe4e6',
    svg: `<svg viewBox="0 0 64 64"><path d="M24 18L27 11L32 15L37 11L40 18Z" fill="#be123c"/><circle cx="32" cy="36" r="19" fill="#e11d48"/><circle cx="38" cy="39" r="10" fill="#fda4af"/><circle cx="35" cy="36" r="2.2" fill="#9f1239"/><circle cx="41" cy="36" r="2.2" fill="#9f1239"/><circle cx="38" cy="42" r="2.2" fill="#9f1239"/><circle cx="34" cy="42" r="2.2" fill="#9f1239"/></svg>`,
  },
];

const MODE_LABELS = {
  link: '平面連連看',
  mahjong: '立體麻將（2消）',
  triple: '三消堆疊（3消）',
};

const DIFF_LABELS = {
  easy: '輕鬆',
  medium: '經典',
  hard: '挑戰',
};

const LINK_DIFFS = {
  easy:   { cols: 6,  rows: 6,  types: 9  },
  medium: { cols: 8,  rows: 6,  types: 12 },
  hard:   { cols: 10, rows: 8,  types: 18 },
};

// 產生立體麻將（2 消）牌陣座標（半格制：每張牌佔 2x2 半格）
function buildMahjongLayout(diffKey) {
  const slots = [];
  const addRect = (z, x0, y0, nx, ny) => {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        slots.push({ gx: x0 + i * 2, gy: y0 + j * 2, z });
      }
    }
  };
  if (diffKey === 'easy') {
    // 雙峰小亭：24 + 4 + 2 = 30 張（15 對），開局即有 10 張自由牌，絕不死鎖
    addRect(0, 0, 0, 6, 4);
    addRect(1, 4, 2, 2, 2);
    slots.push({ gx: 4, gy: 3, z: 2 }, { gx: 6, gy: 3, z: 2 });
    return { slots, types: 10 };
  }
  if (diffKey === 'medium') {
    // 雙塔城堡：24 + 12 + 8 + 2 = 46 張（23 對）
    addRect(0, 0, 0, 6, 4);
    addRect(1, 2, 1, 4, 3);
    addRect(2, 1, 2, 2, 2);
    addRect(2, 7, 2, 2, 2);
    slots.push({ gx: 2, gy: 3, z: 3 }, { gx: 8, gy: 3, z: 3 });
    return { slots, types: 14 };
  }
  // 挑戰：四層巨殿 30 + 20 + 12 + 4 = 66 張（33 對）
  addRect(0, 0, 0, 6, 5);
  addRect(1, 1, 1, 5, 4);
  addRect(2, 2, 2, 4, 3);
  addRect(3, 4, 3, 2, 2);
  return { slots, types: 18 };
}

// 產生三消堆疊（3 消）牌陣座標（嚴格為 3 的倍數）
function buildTripleLayout(diffKey) {
  const slots = [];
  const addRect = (z, x0, y0, nx, ny) => {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        slots.push({ gx: x0 + i * 2, gy: y0 + j * 2, z });
      }
    }
  };
  if (diffKey === 'easy') {
    // 16 + 9 + 9 + 2 = 36 張（12 組）
    addRect(0, 0, 0, 4, 4);
    addRect(1, 1, 1, 3, 3);
    addRect(2, 1, 1, 3, 3);
    addRect(3, 2, 3, 2, 1);
    return { slots, types: 9 };
  }
  if (diffKey === 'medium') {
    // 20 + 16 + 12 + 9 + 3 = 60 張（20 組）
    addRect(0, 0, 0, 5, 4);
    addRect(1, 1, 0, 4, 4);
    addRect(2, 1, 1, 4, 3);
    addRect(3, 2, 1, 3, 3);
    addRect(4, 2, 3, 3, 1);
    return { slots, types: 12 };
  }
  // 挑戰：30 + 20 + 20 + 12 + 8 = 90 張（30 組）
  addRect(0, 0, 0, 6, 5);
  addRect(1, 1, 1, 5, 4);
  addRect(2, 1, 1, 5, 4);
  addRect(3, 2, 2, 4, 3);
  addRect(4, 2, 3, 4, 2);
  return { slots, types: 15 };
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createFruitLinkGame(container, ui) {
  let mode = 'link'; // 'link' | 'mahjong' | 'triple'
  let diffKey = 'medium';

  // 共用狀態
  let score = 0;
  let combo = 0;
  let lastMatchTime = 0;
  let elapsed = 0;
  let timerId = null;
  let hintsLeft = 5;
  let undosLeft = 3;
  let busy = false;

  // 平面連連看狀態
  let rows = 6;
  let cols = 8;
  let board = [];
  let linkSelected = null;
  let remainingPairs = 0;

  // 立體麻將 & 三消堆疊共用狀態
  let stackTiles = []; // { id, gx, gy, z, fruitIdx, removed }
  let mahjongSelectedId = null;
  let tray = []; // 三消 7 格暫存槽：[{ tileId, fruitIdx, gx, gy, z }]
  let trayUndoStack = [];

  container.innerHTML = `
    <div class="game-container">
      <div class="fruit-mode-bar">
        <div class="seg-control" id="fl-mode">
          <button class="seg-btn active" data-mode="link">🔗 平面連連看</button>
          <button class="seg-btn" data-mode="mahjong">🧱 立體麻將</button>
          <button class="seg-btn" data-mode="triple">🧺 三消堆疊</button>
        </div>
      </div>

      <div class="game-hud" style="max-width: 720px;">
        <div class="stat-group">
          <div class="stat-pill">
            <span class="stat-label">分數</span>
            <span class="stat-value" id="fl-score">0</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label" id="fl-left-label">剩餘配對</span>
            <span class="stat-value" id="fl-left">0</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">時間</span>
            <span class="stat-value" id="fl-time">00:00</span>
          </div>
          <span class="combo-badge hidden" id="fl-combo"></span>
        </div>

        <div class="seg-control" id="fl-diff">
          <button class="seg-btn" data-diff="easy">輕鬆</button>
          <button class="seg-btn active" data-diff="medium">經典</button>
          <button class="seg-btn" data-diff="hard">挑戰</button>
        </div>
      </div>

      <div class="game-toolbar">
        <button class="btn btn-subtle hidden" id="fl-undo">↶ 撤回 (<span id="fl-undo-cnt">3</span>)</button>
        <button class="btn btn-subtle" id="fl-hint">💡 提示 (<span id="fl-hint-cnt">5</span>)</button>
        <button class="btn btn-subtle" id="fl-shuffle">🔀 洗牌</button>
        <button class="btn btn-subtle" id="fl-restart">↻ 開新局</button>
      </div>

      <div class="fruit-board-wrap" id="fl-wrap">
        <div class="fruit-grid" id="fl-grid"></div>
        <svg class="fruit-path-svg" id="fl-svg"></svg>
        <div class="fruit-stack-stage hidden" id="fl-stack"></div>
        <div class="triple-tray hidden" id="fl-tray"></div>
      </div>
    </div>
  `;

  const scoreEl = container.querySelector('#fl-score');
  const leftLabelEl = container.querySelector('#fl-left-label');
  const leftEl = container.querySelector('#fl-left');
  const timeEl = container.querySelector('#fl-time');
  const comboEl = container.querySelector('#fl-combo');
  const undoBtn = container.querySelector('#fl-undo');
  const undoCntEl = container.querySelector('#fl-undo-cnt');
  const hintBtn = container.querySelector('#fl-hint');
  const hintCntEl = container.querySelector('#fl-hint-cnt');
  const shuffleBtn = container.querySelector('#fl-shuffle');
  const restartBtn = container.querySelector('#fl-restart');
  const modeWrap = container.querySelector('#fl-mode');
  const diffWrap = container.querySelector('#fl-diff');
  const boardWrap = container.querySelector('#fl-wrap');
  const gridEl = container.querySelector('#fl-grid');
  const svgEl = container.querySelector('#fl-svg');
  const stackEl = container.querySelector('#fl-stack');
  const trayEl = container.querySelector('#fl-tray');

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function addMatchScore(basePts = 20) {
    const now = performance.now();
    if (now - lastMatchTime <= 3400) {
      combo++;
    } else {
      combo = 1;
    }
    lastMatchTime = now;
    const pts = basePts + (combo - 1) * 10;
    score += pts;
    scoreEl.textContent = score.toLocaleString();
    storage.updateBestScore('fruit-link', score);

    if (combo >= 2) {
      comboEl.textContent = `🔥 ${combo} 連擊`;
      comboEl.classList.remove('hidden');
    } else {
      comboEl.classList.add('hidden');
    }
    sound.playMatch(combo);
  }

  function handleWin() {
    clearInterval(timerId);
    timerId = null;
    const timeBonus = Math.max(0, 300 - elapsed) * 2;
    score += timeBonus;
    scoreEl.textContent = score.toLocaleString();
    const res = storage.updateBestScore('fruit-link', score);
    sound.playWin();

    ui.showModal({
      title: '🍓 全部水果消除完成！',
      html: `
        <p style="margin:4px 0 6px;">模式：<strong>${MODE_LABELS[mode]}</strong> · ${DIFF_LABELS[diffKey]}</p>
        <p style="margin:4px 0 6px;">耗時：<strong>${formatTime(elapsed)}</strong> · 時間獎勵：<strong>+${timeBonus}</strong></p>
        <p style="font-size:16px;margin:6px 0 8px;">總分：<strong style="font-size:24px;color:var(--accent);">${score.toLocaleString()}</strong></p>
        <p style="margin:0;">${res.isNew ? '🏆 恭喜刷新最高分紀錄！' : `歷史最高分：${res.best.toLocaleString()}`}</p>
      `,
      actions: [
        { label: '回大廳', onClick: () => { ui.hideModal(); ui.goHome(); } },
        { label: '再玩一局', primary: true, onClick: () => { ui.hideModal(); startNewGame(); } },
      ],
    });
  }

  // =========================================================================
  // 模式 1：平面連連看（原版四川省規則）
  // =========================================================================
  function isLineClear(r1, c1, r2, c2) {
    if (r1 === r2) {
      const minC = Math.min(c1, c2);
      const maxC = Math.max(c1, c2);
      for (let c = minC + 1; c < maxC; c++) {
        if (board[r1][c] !== null) return false;
      }
      return true;
    }
    if (c1 === c2) {
      const minR = Math.min(r1, r2);
      const maxR = Math.max(r1, r2);
      for (let r = minR + 1; r < maxR; r++) {
        if (board[r][c1] !== null) return false;
      }
      return true;
    }
    return false;
  }

  function pathLength(pts) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
    }
    return total;
  }

  function findConnectPath(r1, c1, r2, c2) {
    if (r1 === r2 && c1 === c2) return null;
    if (board[r1][c1] === null || board[r1][c1] !== board[r2][c2]) return null;

    if ((r1 === r2 || c1 === c2) && isLineClear(r1, c1, r2, c2)) {
      return [[r1, c1], [r2, c2]];
    }
    if (board[r1][c2] === null && isLineClear(r1, c1, r1, c2) && isLineClear(r1, c2, r2, c2)) {
      return [[r1, c1], [r1, c2], [r2, c2]];
    }
    if (board[r2][c1] === null && isLineClear(r1, c1, r2, c1) && isLineClear(r2, c1, r2, c2)) {
      return [[r1, c1], [r2, c1], [r2, c2]];
    }

    let bestPath = null;
    let bestLen = Infinity;
    for (let r = 0; r <= rows + 1; r++) {
      if (r === r1 || r === r2) continue;
      if (board[r][c1] === null && board[r][c2] === null) {
        if (isLineClear(r1, c1, r, c1) && isLineClear(r, c1, r, c2) && isLineClear(r, c2, r2, c2)) {
          const cand = [[r1, c1], [r, c1], [r, c2], [r2, c2]];
          const len = pathLength(cand);
          if (len < bestLen) { bestLen = len; bestPath = cand; }
        }
      }
    }
    for (let c = 0; c <= cols + 1; c++) {
      if (c === c1 || c === c2) continue;
      if (board[r1][c] === null && board[r2][c] === null) {
        if (isLineClear(r1, c1, r1, c) && isLineClear(r1, c, r2, c) && isLineClear(r2, c, r2, c2)) {
          const cand = [[r1, c1], [r1, c], [r2, c], [r2, c2]];
          const len = pathLength(cand);
          if (len < bestLen) { bestLen = len; bestPath = cand; }
        }
      }
    }
    return bestPath;
  }

  function findLinkPlayablePair() {
    const byType = new Map();
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const val = board[r][c];
        if (val !== null) {
          if (!byType.has(val)) byType.set(val, []);
          byType.get(val).push([r, c]);
        }
      }
    }
    for (const positions of byType.values()) {
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const [r1, c1] = positions[i];
          const [r2, c2] = positions[j];
          if (findConnectPath(r1, c1, r2, c2)) return [[r1, c1], [r2, c2]];
        }
      }
    }
    return null;
  }

  function cellToSvgPoint(r, c) {
    const wrapRect = boardWrap.getBoundingClientRect();
    const firstCell = gridEl.querySelector('[data-r="1"][data-c="1"]');
    const lastCell = gridEl.querySelector(`[data-r="${rows}"][data-c="${cols}"]`);
    if (!firstCell || !lastCell) return [0, 0];
    const fRect = firstCell.getBoundingClientRect();
    const lRect = lastCell.getBoundingClientRect();
    const stepX = cols > 1 ? (lRect.left - fRect.left) / (cols - 1) : fRect.width;
    const stepY = rows > 1 ? (lRect.top - fRect.top) / (rows - 1) : fRect.height;
    return [
      (fRect.left - wrapRect.left) + fRect.width / 2 + (c - 1) * stepX,
      (fRect.top - wrapRect.top) + fRect.height / 2 + (r - 1) * stepY,
    ];
  }

  function drawConnectionPath(path) {
    const pts = path.map(([r, c]) => cellToSvgPoint(r, c).join(',')).join(' ');
    svgEl.innerHTML = `<polyline class="fruit-path-line" points="${pts}" /><polyline class="fruit-path-glow" points="${pts}" />`;
  }

  function handleLinkClick(r, c) {
    if (busy || board[r][c] === null) return;
    clearHints();
    const cellEl = gridEl.querySelector(`[data-r="${r}"][data-c="${c}"]`);
    if (!cellEl) return;

    if (!linkSelected) {
      linkSelected = { r, c, el: cellEl };
      cellEl.classList.add('selected');
      sound.playClick();
      return;
    }
    if (linkSelected.r === r && linkSelected.c === c) {
      linkSelected.el.classList.remove('selected');
      linkSelected = null;
      sound.playClick();
      return;
    }

    const path = findConnectPath(linkSelected.r, linkSelected.c, r, c);
    if (path) {
      busy = true;
      const prev = linkSelected;
      linkSelected = null;
      cellEl.classList.add('selected');
      addMatchScore(20);
      drawConnectionPath(path);
      prev.el.classList.add('clearing');
      cellEl.classList.add('clearing');

      const r1 = prev.r;
      const c1 = prev.c;
      setTimeout(() => {
        board[r1][c1] = null;
        board[r][c] = null;
        prev.el.className = 'fruit-cell empty';
        cellEl.className = 'fruit-cell empty';
        svgEl.innerHTML = '';
        remainingPairs--;
        leftEl.textContent = String(remainingPairs);
        busy = false;
        if (remainingPairs === 0) {
          handleWin();
        } else if (!findLinkPlayablePair()) {
          setTimeout(() => {
            ui.showToast('無可連線配對，自動為你洗牌！');
            shuffleLinkBoard(false);
          }, 180);
        }
      }, 240);
    } else {
      linkSelected.el.classList.remove('selected');
      sound.playError();
      linkSelected = { r, c, el: cellEl };
      cellEl.classList.add('selected');
    }
  }

  function shuffleLinkBoard(showNotice = false) {
    const coords = [];
    const values = [];
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        if (board[r][c] !== null) {
          coords.push([r, c]);
          values.push(board[r][c]);
        }
      }
    }
    if (coords.length < 2) return;
    for (let attempt = 0; attempt < 40; attempt++) {
      shuffleArray(values);
      coords.forEach(([r, c], idx) => { board[r][c] = values[idx]; });
      if (findLinkPlayablePair()) break;
    }
    linkSelected = null;
    renderLinkGrid();
    if (showNotice) ui.showToast('🔀 已重新排列水果！');
  }

  function fitLinkGrid() {
    if (mode !== 'link') return;
    const rect = boardWrap.getBoundingClientRect();
    const availW = Math.max(160, rect.width - 16);
    const availH = Math.max(160, rect.height - 16);
    const gap = window.innerWidth <= 520 ? 4 : 5;
    const cellW = (availW - gap * (cols - 1)) / cols;
    const cellH = (availH - gap * (rows - 1)) / rows;
    const cellSize = Math.max(20, Math.floor(Math.min(cellW, cellH)));
    const gridW = cellSize * cols + gap * (cols - 1);
    gridEl.style.width = `${gridW}px`;
    gridEl.style.maxWidth = '100%';
  }

  function renderLinkGrid() {
    boardWrap.style.maxWidth = '720px';
    gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    gridEl.innerHTML = '';
    svgEl.innerHTML = '';
    for (let r = 1; r <= rows; r++) {
      for (let c = 1; c <= cols; c++) {
        const fruitIdx = board[r][c];
        const cell = document.createElement('button');
        cell.dataset.r = String(r);
        cell.dataset.c = String(c);
        if (fruitIdx === null) {
          cell.className = 'fruit-cell empty';
        } else {
          const fruit = FRUITS[fruitIdx];
          cell.className = 'fruit-cell';
          cell.style.setProperty('--tile-bg', fruit.bg);
          cell.setAttribute('aria-label', fruit.name);
          cell.innerHTML = fruit.svg;
          cell.addEventListener('click', () => handleLinkClick(r, c));
        }
        gridEl.appendChild(cell);
      }
    }
  }

  function initLinkMode() {
    const cfg = LINK_DIFFS[diffKey];
    const isPortrait = window.innerWidth < 600;
    cols = isPortrait ? Math.min(cfg.cols, cfg.rows) : Math.max(cfg.cols, cfg.rows);
    rows = isPortrait ? Math.max(cfg.cols, cfg.rows) : Math.min(cfg.cols, cfg.rows);
    remainingPairs = (rows * cols) / 2;
    linkSelected = null;

    leftLabelEl.textContent = '剩餘配對';
    leftEl.textContent = String(remainingPairs);

    const pool = [];
    for (let i = 0; i < remainingPairs; i++) {
      const f = i % cfg.types;
      pool.push(f, f);
    }
    board = Array.from({ length: rows + 2 }, () => Array(cols + 2).fill(null));
    for (let attempt = 0; attempt < 30; attempt++) {
      shuffleArray(pool);
      let idx = 0;
      for (let r = 1; r <= rows; r++) {
        for (let c = 1; c <= cols; c++) {
          board[r][c] = pool[idx++];
        }
      }
      if (findLinkPlayablePair()) break;
    }
    renderLinkGrid();
    requestAnimationFrame(fitLinkGrid);
  }

  // =========================================================================
  // 模式 2 & 3 共用：立體牌自由判定與立體舞台渲染
  // =========================================================================
  function isCoveredAbove(tile) {
    return stackTiles.some(
      (o) => !o.removed && o.z > tile.z && Math.abs(o.gx - tile.gx) < 2 && Math.abs(o.gy - tile.gy) < 2
    );
  }

  function isTileFree(tile) {
    if (tile.removed) return false;
    if (isCoveredAbove(tile)) return false;
    if (mode === 'triple') return true; // 三消模式只要上方沒被壓住就能點

    // 立體麻將模式：左或右至少一邊沒有同層鄰居阻擋
    const blockedLeft = stackTiles.some(
      (o) => !o.removed && o.z === tile.z && o.gx === tile.gx - 2 && Math.abs(o.gy - tile.gy) < 2
    );
    const blockedRight = stackTiles.some(
      (o) => !o.removed && o.z === tile.z && o.gx === tile.gx + 2 && Math.abs(o.gy - tile.gy) < 2
    );
    return !blockedLeft || !blockedRight;
  }

  function findMahjongPlayablePair() {
    const freeTiles = stackTiles.filter((t) => isTileFree(t));
    for (let i = 0; i < freeTiles.length; i++) {
      for (let j = i + 1; j < freeTiles.length; j++) {
        if (freeTiles[i].fruitIdx === freeTiles[j].fruitIdx) {
          return [freeTiles[i], freeTiles[j]];
        }
      }
    }
    return null;
  }

  function renderStackStage() {
    const activeTiles = stackTiles.filter((t) => !t.removed);
    stackEl.innerHTML = '';
    if (activeTiles.length === 0) return;

    const rect = stackEl.getBoundingClientRect();
    const stageW = rect.width || 320;
    const stageH = rect.height || 300;

    // 依整組牌陣邊界計算自適應方塊大小並置中
    let maxGx = 0;
    let maxGy = 0;
    let maxZ = 0;
    stackTiles.forEach((t) => {
      if (t.gx + 2 > maxGx) maxGx = t.gx + 2;
      if (t.gy + 2 > maxGy) maxGy = t.gy + 2;
      if (t.z > maxZ) maxZ = t.z;
    });

    const layerShiftX = 3;
    const layerShiftY = 4;
    const padX = maxZ * layerShiftX + 16;
    const padY = maxZ * layerShiftY + 18;
    const halfStep = Math.min((stageW - padX) / maxGx, (stageH - padY) / maxGy);
    const tileSize = Math.max(30, Math.min(68, halfStep * 2));
    const unit = tileSize / 2;

    const totalW = maxGx * unit;
    const totalH = maxGy * unit;
    const originX = (stageW - totalW) / 2 + (maxZ * layerShiftX) / 2;
    const originY = (stageH - totalH) / 2 + (maxZ * layerShiftY) / 2;

    // 依層數、Y、X 排序讓立體陰影遮擋自然
    const sorted = [...activeTiles].sort((a, b) => a.z - b.z || a.gy - b.gy || a.gx - b.gx);

    sorted.forEach((tile) => {
      const free = isTileFree(tile);
      const fruit = FRUITS[tile.fruitIdx];
      const el = document.createElement('button');
      el.className = 'stack-tile';
      el.dataset.id = String(tile.id);
      if (!free) el.classList.add('locked');
      if (mode === 'mahjong' && mahjongSelectedId === tile.id) el.classList.add('selected');

      el.style.width = `${tileSize - 3}px`;
      el.style.height = `${tileSize - 3}px`;
      el.style.left = `${originX + tile.gx * unit - tile.z * layerShiftX}px`;
      el.style.top = `${originY + tile.gy * unit - tile.z * layerShiftY}px`;
      el.style.zIndex = String(tile.z * 100 + tile.gy * 2 + tile.gx);
      el.style.setProperty('--tile-bg', fruit.bg);
      el.setAttribute('aria-label', fruit.name);
      el.innerHTML = fruit.svg;

      el.addEventListener('click', () => {
        if (mode === 'mahjong') {
          handleMahjongClick(tile, el);
        } else {
          handleTripleClick(tile, el);
        }
      });

      stackEl.appendChild(el);
    });
  }

  // =========================================================================
  // 模式 2：立體麻將（2 消）
  // =========================================================================
  function handleMahjongClick(tile, el) {
    if (busy || tile.removed) return;
    if (!isTileFree(tile)) {
      sound.playError();
      return;
    }
    clearHints();

    if (mahjongSelectedId === null) {
      mahjongSelectedId = tile.id;
      el.classList.add('selected');
      sound.playClick();
      return;
    }
    if (mahjongSelectedId === tile.id) {
      mahjongSelectedId = null;
      el.classList.remove('selected');
      sound.playClick();
      return;
    }

    const prevTile = stackTiles.find((t) => t.id === mahjongSelectedId);
    const prevEl = stackEl.querySelector(`[data-id="${mahjongSelectedId}"]`);

    if (prevTile && prevTile.fruitIdx === tile.fruitIdx) {
      busy = true;
      mahjongSelectedId = null;
      el.classList.add('selected');
      addMatchScore(25);
      prevEl?.classList.add('clearing');
      el.classList.add('clearing');

      setTimeout(() => {
        prevTile.removed = true;
        tile.removed = true;
        const leftCount = stackTiles.filter((t) => !t.removed).length;
        leftEl.textContent = String(leftCount / 2);
        renderStackStage();
        busy = false;

        if (leftCount === 0) {
          handleWin();
        } else if (!findMahjongPlayablePair()) {
          setTimeout(() => {
            ui.showToast('無可配對自由牌，自動為你洗牌！');
            shuffleStackTiles(false);
          }, 180);
        }
      }, 220);
    } else {
      prevEl?.classList.remove('selected');
      sound.playError();
      mahjongSelectedId = tile.id;
      el.classList.add('selected');
    }
  }

  function shuffleStackTiles(showNotice = false) {
    const active = stackTiles.filter((t) => !t.removed);
    if (active.length < 2) return;
    const fruits = active.map((t) => t.fruitIdx);

    for (let attempt = 0; attempt < 40; attempt++) {
      shuffleArray(fruits);
      active.forEach((t, idx) => { t.fruitIdx = fruits[idx]; });
      if (mode === 'triple' || findMahjongPlayablePair()) break;
    }
    mahjongSelectedId = null;
    renderStackStage();
    if (showNotice) ui.showToast('🔀 已重新排列水果！');
  }

  function initMahjongMode() {
    const { slots, types } = buildMahjongLayout(diffKey);
    const pairCount = slots.length / 2;
    const pool = [];
    for (let i = 0; i < pairCount; i++) {
      const f = i % types;
      pool.push(f, f);
    }
    stackTiles = slots.map((s, idx) => ({
      id: idx + 1,
      gx: s.gx,
      gy: s.gy,
      z: s.z,
      fruitIdx: 0,
      removed: false,
    }));
    for (let attempt = 0; attempt < 40; attempt++) {
      shuffleArray(pool);
      stackTiles.forEach((t, idx) => { t.fruitIdx = pool[idx]; });
      if (findMahjongPlayablePair()) break;
    }
    mahjongSelectedId = null;
    leftLabelEl.textContent = '剩餘配對';
    leftEl.textContent = String(pairCount);
    requestAnimationFrame(renderStackStage);
  }

  // =========================================================================
  // 模式 3：三消堆疊（羊了個羊 / Tile Master · 3 消）
  // =========================================================================
  function renderTray() {
    trayEl.innerHTML = '';
    trayEl.classList.toggle('danger', tray.length >= 6);
    for (let i = 0; i < 7; i++) {
      const slot = document.createElement('div');
      slot.className = 'tray-slot';
      const item = tray[i];
      if (item) {
        const fruit = FRUITS[item.fruitIdx];
        slot.classList.add('filled');
        slot.style.setProperty('--tile-bg', fruit.bg);
        slot.dataset.tid = String(item.tileId);
        slot.innerHTML = fruit.svg;
      }
      trayEl.appendChild(slot);
    }
    undoBtn.disabled = undosLeft <= 0 || trayUndoStack.length === 0;
  }

  function handleTripleClick(tile, el) {
    if (busy || tile.removed) return;
    if (!isTileFree(tile)) {
      sound.playError();
      return;
    }
    if (tray.length >= 7) return;
    clearHints();
    sound.playClick();

    tile.removed = true;
    const entry = { tileId: tile.id, fruitIdx: tile.fruitIdx };
    trayUndoStack.push(entry);

    // 同種水果自動靠在一起排整齊
    let insertIdx = tray.length;
    for (let i = tray.length - 1; i >= 0; i--) {
      if (tray[i].fruitIdx === tile.fruitIdx) {
        insertIdx = i + 1;
        break;
      }
    }
    tray.splice(insertIdx, 0, entry);

    renderStackStage();
    renderTray();

    // 檢查暫存槽內是否有 3 個相同水果
    const sameItems = tray.filter((x) => x.fruitIdx === tile.fruitIdx);
    if (sameItems.length >= 3) {
      busy = true;
      const toRemoveIds = new Set(sameItems.slice(0, 3).map((x) => x.tileId));
      addMatchScore(30);

      trayEl.querySelectorAll('.tray-slot.filled').forEach((s) => {
        if (toRemoveIds.has(Number(s.dataset.tid))) {
          s.classList.add('matching');
        }
      });

      setTimeout(() => {
        tray = tray.filter((x) => !toRemoveIds.has(x.tileId));
        trayUndoStack = trayUndoStack.filter((x) => !toRemoveIds.has(x.tileId));
        renderTray();

        const remainAll = stackTiles.filter((t) => !t.removed).length + tray.length;
        leftEl.textContent = String(Math.ceil(remainAll / 3));
        busy = false;

        if (remainAll === 0) {
          handleWin();
        }
      }, 240);
    } else if (tray.length >= 7) {
      // 7 格暫存槽已滿且沒有 3 消 -> 失敗結算
      clearInterval(timerId);
      timerId = null;
      sound.playGameOver();
      setTimeout(() => {
        ui.showModal({
          title: '🧺 暫存槽滿了！',
          html: `
            <p style="margin:4px 0 8px;">還差一點點就通關了，要不要再挑戰一次？</p>
            <p style="font-size:16px;margin:4px 0;">本局分數：<strong style="font-size:22px;color:var(--accent);">${score.toLocaleString()}</strong></p>
          `,
          actions: [
            { label: '回大廳', onClick: () => { ui.hideModal(); ui.goHome(); } },
            { label: '再來一局', primary: true, onClick: () => { ui.hideModal(); startNewGame(); } },
          ],
        });
      }, 220);
    }
  }

  function initTripleMode() {
    const { slots, types } = buildTripleLayout(diffKey);
    const groupCount = slots.length / 3;
    const pool = [];
    for (let i = 0; i < groupCount; i++) {
      const f = i % types;
      pool.push(f, f, f);
    }
    shuffleArray(pool);
    stackTiles = slots.map((s, idx) => ({
      id: idx + 1,
      gx: s.gx,
      gy: s.gy,
      z: s.z,
      fruitIdx: pool[idx],
      removed: false,
    }));
    tray = [];
    trayUndoStack = [];
    undosLeft = 3;
    undoCntEl.textContent = String(undosLeft);

    leftLabelEl.textContent = '剩餘組數';
    leftEl.textContent = String(groupCount);
    renderTray();
    requestAnimationFrame(renderStackStage);
  }

  // =========================================================================
  // 共用功能：清除提示、提示按鈕、洗牌、撤回、開新局
  // =========================================================================
  function clearHints() {
    gridEl.querySelectorAll('.fruit-cell.hinted').forEach((el) => el.classList.remove('hinted'));
    stackEl.querySelectorAll('.stack-tile.hinted').forEach((el) => el.classList.remove('hinted'));
  }

  function startNewGame() {
    clearInterval(timerId);
    score = 0;
    combo = 0;
    elapsed = 0;
    hintsLeft = 5;
    busy = false;

    scoreEl.textContent = '0';
    timeEl.textContent = '00:00';
    hintCntEl.textContent = String(hintsLeft);
    hintBtn.disabled = false;
    comboEl.classList.add('hidden');

    // 依模式顯示對應容器
    const isLink = mode === 'link';
    const isTriple = mode === 'triple';
    gridEl.classList.toggle('hidden', !isLink);
    svgEl.classList.toggle('hidden', !isLink);
    stackEl.classList.toggle('hidden', isLink);
    trayEl.classList.toggle('hidden', !isTriple);
    undoBtn.classList.toggle('hidden', !isTriple);

    if (mode === 'link') {
      initLinkMode();
    } else if (mode === 'mahjong') {
      boardWrap.style.maxWidth = '720px';
      initMahjongMode();
    } else {
      boardWrap.style.maxWidth = '720px';
      initTripleMode();
    }

    timerId = setInterval(() => {
      elapsed++;
      timeEl.textContent = formatTime(elapsed);
    }, 1000);
  }

  // 綁定模式切換
  modeWrap.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.mode === mode) return;
      sound.playClick();
      modeWrap.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      startNewGame();
    });
  });

  // 綁定難度切換
  diffWrap.querySelectorAll('.seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick();
      diffWrap.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      diffKey = btn.dataset.diff;
      startNewGame();
    });
  });

  // 撤回按鈕（三消模式）
  undoBtn.addEventListener('click', () => {
    if (busy || mode !== 'triple' || undosLeft <= 0 || trayUndoStack.length === 0) return;
    const last = trayUndoStack.pop();
    const trayIdx = tray.findIndex((x) => x.tileId === last.tileId);
    if (trayIdx !== -1) tray.splice(trayIdx, 1);
    const tile = stackTiles.find((t) => t.id === last.tileId);
    if (tile) tile.removed = false;

    undosLeft--;
    undoCntEl.textContent = String(undosLeft);
    sound.playClick();
    renderStackStage();
    renderTray();
  });

  // 提示按鈕（支援三種模式）
  hintBtn.addEventListener('click', () => {
    if (busy || hintsLeft <= 0) return;
    clearHints();

    if (mode === 'link') {
      const pair = findLinkPlayablePair();
      if (!pair) { shuffleLinkBoard(true); return; }
      pair.forEach(([r, c]) => {
        gridEl.querySelector(`[data-r="${r}"][data-c="${c}"]`)?.classList.add('hinted');
      });
    } else if (mode === 'mahjong') {
      const pair = findMahjongPlayablePair();
      if (!pair) { shuffleStackTiles(true); return; }
      pair.forEach((t) => {
        stackEl.querySelector(`[data-id="${t.id}"]`)?.classList.add('hinted');
      });
    } else {
      // 三消模式：優先找能跟暫存槽裡湊 3 消或成對的自由牌
      const freeTiles = stackTiles.filter((t) => isTileFree(t));
      if (freeTiles.length === 0) return;
      const trayCounts = new Map();
      tray.forEach((x) => trayCounts.set(x.fruitIdx, (trayCounts.get(x.fruitIdx) || 0) + 1));

      let target = freeTiles.find((t) => trayCounts.get(t.fruitIdx) === 2)
        || freeTiles.find((t) => trayCounts.get(t.fruitIdx) === 1);

      if (!target) {
        // 若暫存槽為空或無對應，找自由牌裡數量最多的水果
        const freeCounts = new Map();
        freeTiles.forEach((t) => freeCounts.set(t.fruitIdx, (freeCounts.get(t.fruitIdx) || 0) + 1));
        target = freeTiles.sort((a, b) => (freeCounts.get(b.fruitIdx) || 0) - (freeCounts.get(a.fruitIdx) || 0))[0];
      }
      if (target) {
        stackEl.querySelector(`[data-id="${target.id}"]`)?.classList.add('hinted');
      }
    }

    hintsLeft--;
    hintCntEl.textContent = String(hintsLeft);
    if (hintsLeft <= 0) hintBtn.disabled = true;
    sound.playClick();
  });

  shuffleBtn.addEventListener('click', () => {
    if (busy) return;
    sound.playClick();
    if (mode === 'link') {
      shuffleLinkBoard(true);
    } else {
      shuffleStackTiles(true);
    }
  });

  restartBtn.addEventListener('click', () => {
    sound.playClick();
    startNewGame();
  });

  const onResize = () => {
    if (mode === 'link') fitLinkGrid();
    else renderStackStage();
  };
  window.addEventListener('resize', onResize);

  startNewGame();

  return () => {
    clearInterval(timerId);
    window.removeEventListener('resize', onResize);
  };
}
