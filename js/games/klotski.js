// 遊戲 2：經典華容道（Klotski）
import { sound } from '../audio.js';
import { storage } from '../storage.js';

const COLS = 4;
const ROWS = 5;

// 8 道由淺入深的經典華容道關卡（均經 BFS 驗證可解）
export const KLOTSKI_LEVELS = [
  {
    id: 'lv1',
    name: '1. 初出茅廬',
    par: 12,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 0, y: 2, w: 2, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 2, y: 2, w: 2, h: 1 },
      { id: 'zf', name: '張飛', type: 'v', x: 0, y: 0, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 1, y: 0, w: 1, h: 2 },
      { id: 'mc', name: '馬超', type: 'v', x: 2, y: 0, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 3, y: 0, w: 1, h: 2 },
      { id: 's1', name: '兵', type: 's', x: 0, y: 4, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 2, y: 3, w: 1, h: 1 },
      { id: 's3', name: '兵', type: 's', x: 2, y: 4, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 3, y: 4, w: 1, h: 1 },
    ],
  },
  {
    id: 'lv2',
    name: '2. 雙將開路',
    par: 60,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 0, y: 1, w: 2, h: 2 },
      { id: 'zf', name: '張飛', type: 'v', x: 2, y: 1, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 1, w: 1, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 0, y: 3, w: 2, h: 1 },
      { id: 'mc', name: '馬超', type: 'v', x: 2, y: 3, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 3, y: 3, w: 1, h: 2 },
      { id: 's1', name: '兵', type: 's', x: 0, y: 0, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 1, y: 0, w: 1, h: 1 },
      { id: 's3', name: '兵', type: 's', x: 2, y: 0, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 3, y: 0, w: 1, h: 1 },
    ],
  },
  {
    id: 'lv3',
    name: '3. 齊頭並進',
    par: 34,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 1, y: 0, w: 2, h: 2 },
      { id: 'zf', name: '張飛', type: 'v', x: 0, y: 0, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 0, w: 1, h: 2 },
      { id: 's1', name: '兵', type: 's', x: 0, y: 2, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 1, y: 2, w: 1, h: 1 },
      { id: 's3', name: '兵', type: 's', x: 2, y: 2, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 3, y: 2, w: 1, h: 1 },
      { id: 'mc', name: '馬超', type: 'v', x: 0, y: 3, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 3, y: 3, w: 1, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 1, y: 3, w: 2, h: 1 },
    ],
  },
  {
    id: 'lv4',
    name: '4. 兵分三路',
    par: 42,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 1, y: 0, w: 2, h: 2 },
      { id: 's1', name: '兵', type: 's', x: 0, y: 0, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 3, y: 0, w: 1, h: 1 },
      { id: 'zf', name: '張飛', type: 'v', x: 0, y: 1, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 1, w: 1, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 1, y: 2, w: 2, h: 1 },
      { id: 'mc', name: '馬超', type: 'v', x: 0, y: 3, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 3, y: 3, w: 1, h: 2 },
      { id: 's3', name: '兵', type: 's', x: 1, y: 3, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 2, y: 3, w: 1, h: 1 },
    ],
  },
  {
    id: 'lv5',
    name: '5. 指揮若定',
    par: 55,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 1, y: 0, w: 2, h: 2 },
      { id: 'zf', name: '張飛', type: 'v', x: 0, y: 0, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 0, w: 1, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 1, y: 2, w: 2, h: 1 },
      { id: 's1', name: '兵', type: 's', x: 0, y: 2, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 3, y: 2, w: 1, h: 1 },
      { id: 'mc', name: '馬超', type: 'v', x: 0, y: 3, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 3, y: 3, w: 1, h: 2 },
      { id: 's3', name: '兵', type: 's', x: 1, y: 3, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 2, y: 3, w: 1, h: 1 },
    ],
  },
  {
    id: 'lv6',
    name: '6. 屯兵東路',
    par: 64,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 0, y: 0, w: 2, h: 2 },
      { id: 'zf', name: '張飛', type: 'v', x: 2, y: 0, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 0, w: 1, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 0, y: 2, w: 2, h: 1 },
      { id: 's1', name: '兵', type: 's', x: 2, y: 2, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 3, y: 2, w: 1, h: 1 },
      { id: 'mc', name: '馬超', type: 'v', x: 0, y: 3, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 1, y: 3, w: 1, h: 2 },
      { id: 's3', name: '兵', type: 's', x: 2, y: 3, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 3, y: 3, w: 1, h: 1 },
    ],
  },
  {
    id: 'lv7',
    name: '7. 水洩不通',
    par: 72,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 1, y: 0, w: 2, h: 2 },
      { id: 'zf', name: '張飛', type: 'v', x: 0, y: 0, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 0, w: 1, h: 2 },
      { id: 'mc', name: '馬超', type: 'v', x: 0, y: 2, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'h', x: 1, y: 2, w: 2, h: 1 },
      { id: 'gy', name: '關羽', type: 'h', x: 1, y: 3, w: 2, h: 1 },
      { id: 's1', name: '兵', type: 's', x: 3, y: 2, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 3, y: 3, w: 1, h: 1 },
      { id: 's3', name: '兵', type: 's', x: 0, y: 4, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 3, y: 4, w: 1, h: 1 },
    ],
  },
  {
    id: 'lv8',
    name: '8. 橫刀立馬',
    par: 81,
    pieces: [
      { id: 'cc', name: '曹操', sub: '目標', type: 'boss', x: 1, y: 0, w: 2, h: 2 },
      { id: 'zf', name: '張飛', type: 'v', x: 0, y: 0, w: 1, h: 2 },
      { id: 'zy', name: '趙雲', type: 'v', x: 3, y: 0, w: 1, h: 2 },
      { id: 'mc', name: '馬超', type: 'v', x: 0, y: 2, w: 1, h: 2 },
      { id: 'hz', name: '黃忠', type: 'v', x: 3, y: 2, w: 1, h: 2 },
      { id: 'gy', name: '關羽', type: 'h', x: 1, y: 2, w: 2, h: 1 },
      { id: 's1', name: '兵', type: 's', x: 1, y: 3, w: 1, h: 1 },
      { id: 's2', name: '兵', type: 's', x: 2, y: 3, w: 1, h: 1 },
      { id: 's3', name: '兵', type: 's', x: 0, y: 4, w: 1, h: 1 },
      { id: 's4', name: '兵', type: 's', x: 3, y: 4, w: 1, h: 1 },
    ],
  },
];

export function createKlotskiGame(container, ui) {
  let clearedMap = storage.get('klotski_cleared', {});
  let levelIdx = 0;
  let pieces = [];
  let history = [];
  let moves = 0;
  let won = false;

  container.innerHTML = `
    <div class="game-container">
      <div class="klotski-level-strip" id="kl-levels"></div>

      <div class="game-hud" style="max-width: 420px;">
        <div class="stat-group">
          <div class="stat-pill">
            <span class="stat-label">步數</span>
            <span class="stat-value" id="kl-moves">0</span>
          </div>
          <div class="stat-pill">
            <span class="stat-label">最佳紀錄</span>
            <span class="stat-value" id="kl-best">--</span>
          </div>
        </div>
        <div class="game-toolbar">
          <button class="btn btn-subtle" id="kl-undo" disabled>↶ 悔棋</button>
          <button class="btn btn-subtle" id="kl-reset">↻ 重來</button>
        </div>
      </div>

      <div class="klotski-stage-outer" id="kl-outer">
        <div class="klotski-frame" id="kl-frame">
          <div class="klotski-board" id="kl-board">
            <div class="klotski-exit">出口 EXIT</div>
          </div>
        </div>
      </div>
    </div>
  `;

  const levelsEl = container.querySelector('#kl-levels');
  const movesEl = container.querySelector('#kl-moves');
  const bestEl = container.querySelector('#kl-best');
  const undoBtn = container.querySelector('#kl-undo');
  const resetBtn = container.querySelector('#kl-reset');
  const outerEl = container.querySelector('#kl-outer');
  const frameEl = container.querySelector('#kl-frame');
  const boardEl = container.querySelector('#kl-board');

  const pieceEls = new Map();
  let boardW = 0;
  let boardH = 0;
  // 全域單一拖曳狀態：保證同一時間只有被按住的那一顆方塊會動，游標碰到其他方塊絕不誤觸
  let activeDrag = null;

  function measureBoard() {
    const rect = boardEl.getBoundingClientRect();
    boardW = rect.width;
    boardH = rect.height;
  }

  function renderLevelChips() {
    levelsEl.innerHTML = '';
    KLOTSKI_LEVELS.forEach((lv, idx) => {
      const chip = document.createElement('button');
      chip.className = 'level-chip';
      if (idx === levelIdx) chip.classList.add('active');
      if (clearedMap[lv.id]) chip.classList.add('cleared');
      chip.textContent = lv.name;
      chip.addEventListener('click', () => {
        sound.playClick();
        loadLevel(idx);
      });
      levelsEl.appendChild(chip);
    });
  }

  function updateHud() {
    const lv = KLOTSKI_LEVELS[levelIdx];
    movesEl.textContent = String(moves);
    bestEl.textContent = clearedMap[lv.id] ? `${clearedMap[lv.id]} 步` : '--';
    undoBtn.disabled = history.length === 0;
  }

  function buildGrid(ignoreId = null) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    for (const p of pieces) {
      if (p.id === ignoreId) continue;
      for (let dy = 0; dy < p.h; dy++) {
        for (let dx = 0; dx < p.w; dx++) {
          grid[p.y + dy][p.x + dx] = p.id;
        }
      }
    }
    return grid;
  }

  function canPlace(p, nx, ny, grid) {
    if (nx < 0 || ny < 0 || nx + p.w > COLS || ny + p.h > ROWS) return false;
    for (let dy = 0; dy < p.h; dy++) {
      for (let dx = 0; dx < p.w; dx++) {
        if (grid[ny + dy][nx + dx] !== null) return false;
      }
    }
    return true;
  }

  function getMaxSteps(p, dirX, dirY) {
    const grid = buildGrid(p.id);
    let step = 0;
    while (canPlace(p, p.x + dirX * (step + 1), p.y + dirY * (step + 1), grid)) {
      step++;
    }
    return step;
  }

  function applyPieceStyle(p, el, offsetPxX = 0, offsetPxY = 0) {
    if (!boardW || !boardH) measureBoard();
    const cellW = boardW / COLS;
    const cellH = boardH / ROWS;
    const tx = p.x * cellW + offsetPxX;
    const ty = p.y * cellH + offsetPxY;
    el.style.width = `${(p.w / COLS) * 100}%`;
    el.style.height = `${(p.h / ROWS) * 100}%`;
    el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  }

  function fitKlotskiFrame() {
    // 嚴格保持 4:5 正比例，確保每顆 1x1 兵與 2x2 曹操永遠為正方格不變形
    const rect = outerEl.getBoundingClientRect();
    const availW = Math.min(390, Math.max(180, rect.width - 8));
    const availH = Math.min(500, Math.max(220, rect.height - 8));
    const exactW = Math.floor(Math.min(availW, availH * (COLS / ROWS)));
    const exactH = Math.floor(exactW * (ROWS / COLS));
    frameEl.style.width = `${exactW}px`;
    frameEl.style.height = `${exactH}px`;
  }

  function layoutAllPieces() {
    fitKlotskiFrame();
    measureBoard();
    pieces.forEach((p) => {
      const el = pieceEls.get(p.id);
      if (el) applyPieceStyle(p, el, 0, 0);
    });
  }

  function commitMove(p, nx, ny, fromX = p.x, fromY = p.y) {
    if (nx === fromX && ny === fromY) {
      applyPieceStyle(p, pieceEls.get(p.id), 0, 0);
      return false;
    }
    history.push({ id: p.id, fromX, fromY });
    p.x = nx;
    p.y = ny;
    moves++;
    sound.playSlide();
    applyPieceStyle(p, pieceEls.get(p.id), 0, 0);
    updateHud();
    checkWin();
    return true;
  }

  function checkWin() {
    const boss = pieces.find((p) => p.type === 'boss');
    if (boss && boss.x === 1 && boss.y === 3) {
      won = true;
      const lv = KLOTSKI_LEVELS[levelIdx];
      const prev = clearedMap[lv.id];
      const isNew = !prev || moves < prev;
      if (isNew) {
        clearedMap[lv.id] = moves;
        storage.set('klotski_cleared', clearedMap);
      }
      renderLevelChips();
      updateHud();
      sound.playWin();

      const hasNext = levelIdx < KLOTSKI_LEVELS.length - 1;
      setTimeout(() => {
        ui.showModal({
          title: '🎉 曹操成功脫困！',
          html: `
            <p style="margin:4px 0 8px;">關卡：<strong>${lv.name}</strong></p>
            <p style="font-size:16px;margin:4px 0 8px;">使用步數：<strong style="font-size:24px;color:var(--accent);">${moves}</strong> 步</p>
            <p style="margin:0;">${isNew ? '🏆 刷新本關最佳紀錄！' : `本關最佳：${clearedMap[lv.id]} 步`}</p>
          `,
          actions: [
            { label: '重玩本關', onClick: () => { ui.hideModal(); loadLevel(levelIdx); } },
            ...(hasNext
              ? [{ label: '下一關 ▶', primary: true, onClick: () => { ui.hideModal(); loadLevel(levelIdx + 1); } }]
              : [{ label: '回大廳', primary: true, onClick: () => { ui.hideModal(); ui.goHome(); } }]),
          ],
        });
      }, 240);
    }
  }

  // 統一的單點拖曳管理器（軌道黏性鎖定 + 防止誤觸其他方塊 + 拼好即停）
  function startPieceDrag(p, el, e) {
    if (won || activeDrag) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();

    measureBoard();
    activeDrag = {
      piece: p,
      el,
      pointerId: e.pointerId,
      originX: p.x,
      originY: p.y,
      anchorClientX: e.clientX,
      anchorClientY: e.clientY,
      downClientX: e.clientX,
      downClientY: e.clientY,
      cellW: boardW / COLS,
      cellH: boardH / ROWS,
      lockedAxis: null, // 'x' | 'y'（鎖定後軌道更黏，不會亂飄）
      curOffsetX: 0,
      curOffsetY: 0,
      steppedDuringDrag: false,
    };

    el.classList.add('dragging');
    try {
      el.setPointerCapture?.(e.pointerId);
    } catch {
      // 忽略部分瀏覽器 capture 例外
    }
  }

  function onGlobalPointerMove(e) {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    if (won) {
      finishGlobalDrag(e);
      return;
    }

    const d = activeDrag;
    const p = d.piece;
    const dx = e.clientX - d.anchorClientX;
    const dy = e.clientY - d.anchorClientY;

    const leftMax = getMaxSteps(p, -1, 0);
    const rightMax = getMaxSteps(p, 1, 0);
    const upMax = getMaxSteps(p, 0, -1);
    const downMax = getMaxSteps(p, 0, 1);

    const canX = (dx < 0 && leftMax > 0) || (dx > 0 && rightMax > 0);
    const canY = (dy < 0 && upMax > 0) || (dy > 0 && downMax > 0);

    // 1. 尚未鎖定軌道：需超過 8px 死區才進入軌道，避免輕微抖動亂滑
    if (!d.lockedAxis) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) >= Math.abs(dy) && canX) {
        d.lockedAxis = 'x';
      } else if (Math.abs(dy) > Math.abs(dx) && canY) {
        d.lockedAxis = 'y';
      } else if (canX) {
        d.lockedAxis = 'x';
      } else if (canY) {
        d.lockedAxis = 'y';
      } else {
        return;
      }
    } else {
      // 2. 已鎖定軌道：只有停在格點附近（未偏離軌道）且垂直拉動超過 18px 才允許轉彎
      if (d.lockedAxis === 'x' && Math.abs(d.curOffsetX) < d.cellW * 0.14 && Math.abs(dy) > 18 && canY) {
        d.lockedAxis = 'y';
        d.curOffsetX = 0;
        d.anchorClientX = e.clientX;
      } else if (d.lockedAxis === 'y' && Math.abs(d.curOffsetY) < d.cellH * 0.14 && Math.abs(dx) > 18 && canX) {
        d.lockedAxis = 'x';
        d.curOffsetY = 0;
        d.anchorClientY = e.clientY;
      }
    }

    if (d.lockedAxis === 'x') {
      const clamped = Math.max(-leftMax * d.cellW, Math.min(rightMax * d.cellW, dx));
      if (Math.abs(clamped) >= d.cellW * 0.68) {
        const step = clamped > 0 ? 1 : -1;
        p.x += step;
        d.anchorClientX += step * d.cellW;
        d.anchorClientY = e.clientY;
        d.steppedDuringDrag = true;
        d.curOffsetX = Math.max(-getMaxSteps(p, -1, 0) * d.cellW, Math.min(getMaxSteps(p, 1, 0) * d.cellW, e.clientX - d.anchorClientX));
        d.curOffsetY = 0;
        // 若曹操已抵出口，立刻結算過關不再亂滑
        if (p.type === 'boss' && p.x === 1 && p.y === 3) {
          d.curOffsetX = 0;
          finishGlobalDrag(e);
          return;
        }
      } else {
        d.curOffsetX = clamped;
        d.curOffsetY = 0;
      }
    } else if (d.lockedAxis === 'y') {
      const clamped = Math.max(-upMax * d.cellH, Math.min(downMax * d.cellH, dy));
      if (Math.abs(clamped) >= d.cellH * 0.68) {
        const step = clamped > 0 ? 1 : -1;
        p.y += step;
        d.anchorClientY += step * d.cellH;
        d.anchorClientX = e.clientX;
        d.steppedDuringDrag = true;
        d.curOffsetX = 0;
        d.curOffsetY = Math.max(-getMaxSteps(p, 0, -1) * d.cellH, Math.min(getMaxSteps(p, 0, 1) * d.cellH, e.clientY - d.anchorClientY));
        if (p.type === 'boss' && p.x === 1 && p.y === 3) {
          d.curOffsetY = 0;
          finishGlobalDrag(e);
          return;
        }
      } else {
        d.curOffsetX = 0;
        d.curOffsetY = clamped;
      }
    }

    applyPieceStyle(p, d.el, d.curOffsetX, d.curOffsetY);
  }

  function finishGlobalDrag(e) {
    if (!activeDrag) return;
    if (e && e.pointerId !== undefined && e.pointerId !== activeDrag.pointerId) return;

    const d = activeDrag;
    activeDrag = null;
    d.el.classList.remove('dragging');
    try {
      d.el.releasePointerCapture?.(d.pointerId);
    } catch {
      // 忽略
    }

    const p = d.piece;
    const totalMove = e ? Math.hypot(e.clientX - d.downClientX, e.clientY - d.downClientY) : 999;

    if (totalMove < 8 && !d.steppedDuringDrag) {
      // 輕點快移：若該方塊只有唯一可移動方向，自動移動一格
      const dirs = [
        [1, 0], [-1, 0], [0, 1], [0, -1],
      ].filter(([dx, dy]) => getMaxSteps(p, dx, dy) > 0);

      if (dirs.length === 1) {
        commitMove(p, p.x + dirs[0][0], p.y + dirs[0][1], d.originX, d.originY);
      } else {
        applyPieceStyle(p, d.el, 0, 0);
      }
      return;
    }

    // 放手時超過 35% 格寬即吸附進下一格，否則彈回當前格點，軌道更乾脆不亂滑
    let finalX = p.x;
    let finalY = p.y;
    if (d.lockedAxis === 'x' && Math.abs(d.curOffsetX) >= d.cellW * 0.35) {
      const step = d.curOffsetX > 0 ? 1 : -1;
      if (getMaxSteps(p, step, 0) > 0) finalX += step;
    } else if (d.lockedAxis === 'y' && Math.abs(d.curOffsetY) >= d.cellH * 0.35) {
      const step = d.curOffsetY > 0 ? 1 : -1;
      if (getMaxSteps(p, 0, step) > 0) finalY += step;
    }

    commitMove(p, finalX, finalY, d.originX, d.originY);
  }

  function attachDrag(p, el) {
    el.addEventListener('pointerdown', (e) => startPieceDrag(p, el, e));
  }

  function loadLevel(idx) {
    activeDrag = null;
    levelIdx = idx;
    won = false;
    moves = 0;
    history = [];
    const lv = KLOTSKI_LEVELS[levelIdx];
    pieces = lv.pieces.map((p) => ({ ...p }));

    // 清除舊方塊但保留出口標示
    boardEl.querySelectorAll('.klotski-piece').forEach((n) => n.remove());
    pieceEls.clear();

    pieces.forEach((p) => {
      const el = document.createElement('div');
      el.className = `klotski-piece type-${p.type}`;
      el.innerHTML = `
        <div class="klotski-piece-inner">
          <span class="klotski-piece-name">${p.name}</span>
          ${p.sub ? `<span class="klotski-piece-sub">${p.sub}</span>` : ''}
        </div>
      `;
      applyPieceStyle(p, el);
      attachDrag(p, el);
      boardEl.appendChild(el);
      pieceEls.set(p.id, el);
    });

    renderLevelChips();
    updateHud();
  }

  undoBtn.addEventListener('click', () => {
    if (history.length === 0 || won) return;
    const last = history.pop();
    const p = pieces.find((item) => item.id === last.id);
    if (p) {
      p.x = last.fromX;
      p.y = last.fromY;
      moves = Math.max(0, moves - 1);
      sound.playClick();
      applyPieceStyle(p, pieceEls.get(p.id));
      updateHud();
    }
  });

  resetBtn.addEventListener('click', () => {
    sound.playClick();
    loadLevel(levelIdx);
  });

  const onWindowBlur = () => finishGlobalDrag(null);
  window.addEventListener('resize', layoutAllPieces);
  window.addEventListener('pointermove', onGlobalPointerMove);
  window.addEventListener('pointerup', finishGlobalDrag);
  window.addEventListener('pointercancel', finishGlobalDrag);
  window.addEventListener('blur', onWindowBlur);

  let resizeObs = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObs = new ResizeObserver(() => layoutAllPieces());
    resizeObs.observe(outerEl);
  }

  loadLevel(0);
  requestAnimationFrame(layoutAllPieces);

  return () => {
    activeDrag = null;
    resizeObs?.disconnect();
    window.removeEventListener('resize', layoutAllPieces);
    window.removeEventListener('pointermove', onGlobalPointerMove);
    window.removeEventListener('pointerup', finishGlobalDrag);
    window.removeEventListener('pointercancel', finishGlobalDrag);
    window.removeEventListener('blur', onWindowBlur);
  };
}
