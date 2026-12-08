// 遊戲 1：合成泡泡（2D 物理掉落與連鎖合成）
import { sound } from '../audio.js';
import { storage } from '../storage.js';

const WORLD_W = 360;
const WORLD_H = 480;
const SPAWN_Y = 44;
const DANGER_Y = 92;
const GRAVITY = 1050;
const SUB_STEPS = 8;

// 11 階水晶泡泡設定
const TIERS = [
  { r: 16, score: 2,   c1: '#fda4af', c2: '#e11d48', name: '櫻桃泡' },
  { r: 21, score: 6,   c1: '#fdba74', c2: '#ea580c', name: '橘子泡' },
  { r: 26, score: 12,  c1: '#fde047', c2: '#ca8a04', name: '檸檬泡' },
  { r: 32, score: 24,  c1: '#86efac', c2: '#16a34a', name: '青蘋泡' },
  { r: 38, score: 44,  c1: '#5eead4', c2: '#0d9488', name: '薄荷泡' },
  { r: 44, score: 72,  c1: '#7dd3fc', c2: '#0284c7', name: '天空泡' },
  { r: 51, score: 110, c1: '#a5b4fc', c2: '#4f46e5', name: '星空泡' },
  { r: 58, score: 160, c1: '#d8b4fe', c2: '#9333ea', name: '紫晶泡' },
  { r: 65, score: 230, c1: '#f9a8d4', c2: '#db2777', name: '蜜桃泡' },
  { r: 73, score: 340, c1: '#fcd34d', c2: '#d97706', name: '琥珀泡' },
  { r: 82, score: 500, c1: '#f472b6', c2: '#6366f1', name: '彩虹巨泡', rainbow: true },
];

export function createBubbleMergeGame(container, ui) {
  let score = 0;
  let best = storage.getBestScore('bubble-merge');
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

  // 建立介面
  container.innerHTML = `
    <div class="game-container">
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
          <button class="btn btn-subtle" id="bm-restart" title="重新開始">↻ 重來</button>
        </div>
      </div>

      <div class="bubble-stage-wrap" id="bm-stage">
        <canvas class="bubble-canvas" id="bm-canvas"></canvas>
      </div>

      <div class="bubble-evo-bar" id="bm-evo" aria-label="泡泡進化順序"></div>
    </div>
  `;

  const scoreEl = container.querySelector('#bm-score');
  const bestEl = container.querySelector('#bm-best');
  const nextEl = container.querySelector('#bm-next');
  const restartBtn = container.querySelector('#bm-restart');
  const stageWrap = container.querySelector('#bm-stage');
  const canvas = container.querySelector('#bm-canvas');
  const evoBar = container.querySelector('#bm-evo');
  const ctx = canvas.getContext('2d');

  // 渲染底部進化順序條
  TIERS.forEach((t, idx) => {
    const dot = document.createElement('span');
    dot.className = 'bubble-evo-dot';
    const size = Math.min(30, 14 + idx * 1.5);
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.background = `radial-gradient(circle at 32% 30%, ${t.c1}, ${t.c2})`;
    dot.textContent = idx + 1;
    dot.title = `Lv.${idx + 1} ${t.name}`;
    evoBar.appendChild(dot);
  });

  function randomSpawnTier() {
    // 前 5 階隨機出現，小泡泡機率稍高
    const weights = [30, 28, 22, 13, 7];
    let r = Math.random() * 100;
    for (let i = 0; i < weights.length; i++) {
      r -= weights[i];
      if (r <= 0) return i;
    }
    return 0;
  }

  function renderNextPreview() {
    const t = TIERS[nextTier];
    const size = Math.min(30, Math.max(16, t.r * 0.72));
    nextEl.innerHTML = `
      <span class="bubble-evo-dot" style="width:${size}px;height:${size}px;background:radial-gradient(circle at 32% 30%, ${t.c1}, ${t.c2})">
        ${nextTier + 1}
      </span>
    `;
  }

  function resizeCanvas() {
    const rect = stageWrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
  }

  function clampAimX(x) {
    const r = TIERS[currentTier].r;
    return Math.max(r + 4, Math.min(WORLD_W - r - 4, x));
  }

  function clientToWorldX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * WORLD_W;
  }

  function dropBubble() {
    if (!canDrop || isGameOver) return;
    const tier = currentTier;
    const r = TIERS[tier].r;
    const x = clampAimX(aimX);

    bubbles.push({
      id: nextId++,
      tier,
      r,
      x,
      y: SPAWN_Y,
      drawX: x,
      drawY: SPAWN_Y,
      vx: (Math.random() - 0.5) * 10,
      vy: 40,
      angle: 0,
      scale: 1,
      age: 0,
      happyTimer: 0,
      stillTimer: 0,
      sleeping: false,
    });
    // 投放新泡泡時喚醒所有泡泡，確保堆疊能自然回應新的碰撞
    for (const b of bubbles) {
      b.sleeping = false;
      b.stillTimer = 0;
    }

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
    const res = storage.updateBestScore('bubble-merge', score);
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

  function resetGame() {
    score = 0;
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
    scoreEl.textContent = '0';
    renderNextPreview();
  }

  function triggerGameOver() {
    isGameOver = true;
    sound.playGameOver();
    const res = storage.updateBestScore('bubble-merge', score);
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

  // 物理步進更新
  function stepPhysics(dt) {
    if (!canDrop) {
      dropCooldown -= dt;
      if (dropCooldown <= 0) {
        canDrop = true;
      }
    }

    if (comboResetTimer > 0) {
      comboResetTimer -= dt;
      if (comboResetTimer <= 0) comboCount = 0;
    }

    // 記錄本幀開始前的真實座標，用於幀尾依「實際水平滾動距離」直接驅動笑臉旋轉（數學上 100% 杜絕原地自轉）
    for (const b of bubbles) {
      b.frameStartX = b.x;
      b.frameStartY = b.y;
    }

    const subDt = dt / SUB_STEPS;
    const pendingMerges = [];
    const mergedIds = new Set();

    for (let s = 0; s < SUB_STEPS; s++) {
      // 重力與位置積分（睡眠中的球跳過重力，徹底消除三角夾縫持續受壓抖動）
      for (const b of bubbles) {
        b.stepStartX = b.x;
        b.stepStartY = b.y;
        b.contacts = 0;
        if (b.sleeping) continue;

        b.vy += GRAVITY * subDt;
        b.vx *= 0.9985;
        b.vy *= 0.999;
        b.x += b.vx * subDt;
        b.y += b.vy * subDt;

        // 邊界牆壁與地板碰撞（高速 Q 彈、低速直接止穩防抖）
        if (b.x - b.r < 0) {
          b.x = b.r;
          b.vx = Math.abs(b.vx) > 55 ? Math.abs(b.vx) * 0.58 : 0;
          b.contacts++;
        } else if (b.x + b.r > WORLD_W) {
          b.x = WORLD_W - b.r;
          b.vx = Math.abs(b.vx) > 55 ? -Math.abs(b.vx) * 0.58 : 0;
          b.contacts++;
        }

        if (b.y + b.r > WORLD_H) {
          b.y = WORLD_H - b.r;
          if (b.vy > 65) {
            b.vy = -b.vy * 0.54;
          } else {
            b.vy = 0;
          }
          b.vx *= Math.abs(b.vx) < 16 ? 0.8 : 0.992;
          if (Math.abs(b.vx) < 2) b.vx = 0;
          b.contacts++;
        }
      }

      // 圓形碰撞檢測與回應
      const len = bubbles.length;
      for (let i = 0; i < len; i++) {
        const a = bubbles[i];
        if (mergedIds.has(a.id)) continue;
        for (let j = i + 1; j < len; j++) {
          const b = bubbles[j];
          if (mergedIds.has(b.id)) continue;
          if (a.sleeping && b.sleeping && a.tier !== b.tier) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.r + b.r;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist) {
            // 同等級碰撞 -> 觸發合成
            if (a.tier === b.tier) {
              mergedIds.add(a.id);
              mergedIds.add(b.id);
              pendingMerges.push([a, b]);
              continue;
            }

            // 若有明顯移動中的球撞到睡眠球，立刻喚醒雙方
            const relSpeed = Math.hypot(b.vx - a.vx, b.vy - a.vy);
            if (relSpeed > 24) {
              a.sleeping = false; a.stillTimer = 0;
              b.sleeping = false; b.stillTimer = 0;
            }

            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            a.contacts++;
            b.contacts++;

            // 依 r^2.5 計算質量：保留「小球推不太動大球、能微推中球」的真實差距
            const massA = Math.pow(a.r, 2.5);
            const massB = Math.pow(b.r, 2.5);
            const totalMass = massA + massB;
            const ratioA = massB / totalMass;
            const ratioB = massA / totalMass;

            // 溫和初始分離，後續由純幾何約束求解確保零重疊且不製造抖動
            const corr = overlap * 0.5;
            if (!a.sleeping) { a.x -= nx * corr * ratioA; a.y -= ny * corr * ratioA; }
            if (!b.sleeping) { b.x += nx * corr * ratioB; b.y += ny * corr * ratioB; }

            // 沿法線方向速度衝量交換：高速碰撞保持高彈性，低速擠壓時彈性歸零
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const impactSpeed = -velAlongNormal;
              const restitution = impactSpeed > 85 ? 0.7 : 0;
              const jImp = -(1 + restitution) * velAlongNormal / (1 / massA + 1 / massB);
              if (!a.sleeping) {
                a.vx -= (jImp / massA) * nx;
                a.vy -= (jImp / massA) * ny;
              }
              if (!b.sleeping) {
                b.vx += (jImp / massB) * nx;
                b.vy += (jImp / massB) * ny;
              }
            }
          }
        }
      }

      // 純幾何位置約束求解（5 次迭代）：只修正清醒球的位置，確保塞滿重壓下零重疊且不抖動
      for (let iter = 0; iter < 5; iter++) {
        for (let i = 0; i < len; i++) {
          const a = bubbles[i];
          if (mergedIds.has(a.id)) continue;
          for (let j = i + 1; j < len; j++) {
            const b = bubbles[j];
            if (mergedIds.has(b.id) || a.tier === b.tier) continue;
            if (a.sleeping && b.sleeping) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.r + b.r;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq) || 0.001;
              const overlap = minDist - dist;
              if (overlap > 0.02) {
                const nx = dx / dist;
                const ny = dy / dist;
                const massA = a.sleeping ? 1e12 : Math.pow(a.r, 2.5);
                const massB = b.sleeping ? 1e12 : Math.pow(b.r, 2.5);
                const totalMass = massA + massB;
                const push = overlap * 0.9;
                if (!a.sleeping) {
                  a.x -= nx * push * (massB / totalMass);
                  a.y -= ny * push * (massB / totalMass);
                }
                if (!b.sleeping) {
                  b.x += nx * push * (massA / totalMass);
                  b.y += ny * push * (massA / totalMass);
                }
              }
            }
          }
        }
        // 同步鎖緊邊界牆壁與地板，避免被擠出框外
        for (const b of bubbles) {
          if (mergedIds.has(b.id) || b.sleeping) continue;
          if (b.x - b.r < 0) b.x = b.r;
          else if (b.x + b.r > WORLD_W) b.x = WORLD_W - b.r;
          if (b.y + b.r > WORLD_H) b.y = WORLD_H - b.r;
        }
      }

      // PBD 真實速度同步與止穩：球被下方球或牆壁撐住沒動時，立刻清除累積的假重力速度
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
            if (Math.abs(b.vx) < 2) b.vx = 0;
            if (Math.abs(b.vy) < 2) b.vy = 0;
          }
        }
      }
    }

    // 每幀結尾：更新睡眠狀態、平滑繪製座標（消除次像素微抖）與真實水平滾動旋轉
    for (const b of bubbles) {
      if (mergedIds.has(b.id)) continue;
      const frameDx = b.x - b.frameStartX;
      const frameDy = b.y - b.frameStartY;
      const frameMove = Math.hypot(frameDx, frameDy);
      const speed = Math.hypot(b.vx, b.vy);

      if (!b.sleeping) {
        // 連續 0.35 秒在夾縫或底部幾乎沒動，立刻進入睡眠鎖定，完全停止微抖
        if (b.age > 0.45 && b.contacts >= 2 && frameMove < 0.45 && speed < 24) {
          b.stillTimer = (b.stillTimer || 0) + dt;
          if (b.stillTimer >= 0.35) {
            b.sleeping = true;
            b.vx = 0;
            b.vy = 0;
          }
        } else {
          b.stillTimer = 0;
        }

        if (Math.abs(frameDx) > 0.35) {
          b.angle = (b.angle || 0) + frameDx / b.r;
        }
      }

      // 繪製座標防抖死區：若與上次繪製位置差不到 0.5px 且低速，維持原位避免肉眼閃動
      if (b.drawX === undefined) {
        b.drawX = b.x;
        b.drawY = b.y;
      } else if (b.sleeping || (Math.hypot(b.x - b.drawX, b.y - b.drawY) < 0.5 && speed < 20)) {
        // 保持 drawX / drawY 靜止不動
      } else {
        b.drawX = b.x;
        b.drawY = b.y;
      }
    }

    // 處理本幀所有合成（合成發生時喚醒全場泡泡，讓上方泡泡自然落下填補空間）
    if (pendingMerges.length > 0) {
      bubbles = bubbles.filter((b) => !mergedIds.has(b.id));
      for (const b of bubbles) {
        b.sleeping = false;
        b.stillTimer = 0;
      }
      for (const [a, b] of pendingMerges) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        comboCount++;
        comboResetTimer = 1.15;
        const bonusMul = comboCount > 1 ? 1 + (comboCount - 1) * 0.25 : 1;

        if (a.tier < TIERS.length - 1) {
          const newTier = a.tier + 1;
          const t = TIERS[newTier];
          const clampedX = Math.max(t.r, Math.min(WORLD_W - t.r, mx));
          const clampedY = Math.min(WORLD_H - t.r, my);
          bubbles.push({
            id: nextId++,
            tier: newTier,
            r: t.r,
            x: clampedX,
            y: clampedY,
            drawX: clampedX,
            drawY: clampedY,
            vx: (a.vx + b.vx) * 0.4,
            vy: Math.min((a.vy + b.vy) * 0.4, -110),
            angle: (a.angle + b.angle) * 0.5,
            scale: 1,
            age: 0.4,
            happyTimer: 0.9,
            stillTimer: 0,
            sleeping: false,
          });
          sound.playMerge(newTier + 1);
          spawnParticles(clampedX, clampedY, t.c1, t.c2, 14 + newTier);
          const pts = Math.round(t.score * bonusMul);
          addScore(pts, clampedX, clampedY - t.r * 0.5, comboCount > 1 ? `${comboCount}連擊!` : '');
        } else {
          // 兩顆最高階彩虹巨泡相遇：超級大爆發！
          sound.playWin();
          spawnParticles(mx, my, '#fde047', '#ec4899', 36);
          addScore(Math.round(1000 * bonusMul), mx, my, '終極大爆發!');
        }
      }
    }

    // 更新泡泡狀態與檢查警戒線
    let overDanger = false;
    for (const b of bubbles) {
      b.age += dt;
      if (b.happyTimer > 0) b.happyTimer -= dt;
      if (b.age > 0.85 && b.y - b.r < DANGER_Y) {
        overDanger = true;
      }
    }

    if (overDanger) {
      dangerTimer += dt;
      if (dangerTimer >= 2.5) {
        triggerGameOver();
      }
    } else {
      dangerTimer = Math.max(0, dangerTimer - dt * 2.5);
    }

    // 更新粒子與漂浮文字
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
      } else {
        ft.y -= 36 * dt;
      }
    }
  }

  // 繪製單顆水晶泡泡（球體高光固定於環境光，表情與數字隨球體真實旋轉）
  function drawBubble(x, y, r, tierIdx, scale = 1, happy = false, alpha = 1, angle = 0) {
    const t = TIERS[tierIdx];
    const drawR = r * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // 漸層球體
    const grad = ctx.createRadialGradient(-drawR * 0.32, -drawR * 0.32, drawR * 0.08, 0, 0, drawR);
    if (t.rainbow) {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.35, '#f472b6');
      grad.addColorStop(0.7, '#818cf8');
      grad.addColorStop(1, '#06b6d4');
    } else {
      grad.addColorStop(0, t.c1);
      grad.addColorStop(1, t.c2);
    }

    ctx.beginPath();
    ctx.arc(0, 0, drawR, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // 外圈柔邊
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.stroke();

    // 頂部玻璃高光（維持固定環境光方向，立體感更真實）
    ctx.beginPath();
    ctx.ellipse(-drawR * 0.3, -drawR * 0.34, drawR * 0.28, drawR * 0.16, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fill();

    // 可愛微表情與等級數字：跟著球體真實旋轉
    ctx.rotate(angle);
    const eyeY = -drawR * 0.04;
    const eyeX = drawR * 0.24;
    const eyeR = Math.max(1.8, drawR * 0.075);
    ctx.fillStyle = 'rgba(25, 25, 45, 0.72)';
    ctx.strokeStyle = 'rgba(25, 25, 45, 0.72)';
    ctx.lineWidth = Math.max(1.5, drawR * 0.06);
    ctx.lineCap = 'round';

    if (happy) {
      // 開心笑眼 ^ ^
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
    ctx.arc(0, drawR * 0.08, drawR * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 底部柔和等級數字
    if (drawR >= 20) {
      ctx.font = `800 ${Math.round(drawR * 0.34)}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillText(String(tierIdx + 1), 0, drawR * 0.56);
    }

    ctx.restore();
  }

  function render() {
    const scaleX = canvas.width / WORLD_W;
    const scaleY = canvas.height / WORLD_H;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scaleX, scaleY);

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

    // 警戒倒數條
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

      drawBubble(previewX, SPAWN_Y, TIERS[currentTier].r, currentTier, 1, false, 0.92);
    }

    // 繪製所有泡泡（使用防抖後的 drawX / drawY 與角度）
    for (const b of bubbles) {
      drawBubble(b.drawX ?? b.x, b.drawY ?? b.y, b.r, b.tier, b.scale, b.happyTimer > 0, 1, b.angle || 0);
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

  // 主動畫迴圈
  let rafId = 0;
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - lastTime) / 1000);
    lastTime = now;
    if (!isGameOver) {
      stepPhysics(dt);
    }
    render();
    rafId = requestAnimationFrame(loop);
  }

  // Pointer Events（同時支援滑鼠與 iOS/Android 觸控）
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

  renderNextPreview();
  resizeCanvas();
  rafId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', resizeCanvas);
  };
}
