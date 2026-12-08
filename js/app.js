// 主應用程式：大廳路由、主題切換、音效控制、共用彈窗與 Toast
import { GAMES } from './registry.js?v=36';
import { sound } from './audio.js?v=36';
import { storage } from './storage.js?v=36';

const mainView = document.getElementById('main-view');
const btnBack = document.getElementById('btn-back');
const btnHelp = document.getElementById('btn-help');
const btnSound = document.getElementById('btn-sound');
const btnTheme = document.getElementById('btn-theme');
const headerTitle = document.getElementById('header-title');
const headerSubtitle = document.getElementById('header-subtitle');

const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const iconSun = document.getElementById('icon-sun');
const iconMoon = document.getElementById('icon-moon');

const modalBackdrop = document.getElementById('modal-backdrop');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalActions = document.getElementById('modal-actions');
const modalClose = document.getElementById('modal-close');
const toastEl = document.getElementById('toast');

let currentGame = null;
let currentCleanup = null;
let toastTimer = null;

// 共用 UI 輔助介面，傳給各遊戲模組使用
export const appUI = {
  showToast(message, duration = 2200) {
    toastEl.textContent = message;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, duration);
  },

  showModal({ title, html, actions = [] }) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalActions.innerHTML = '';

    if (actions.length === 0) {
      actions = [{ label: '知道了', primary: true, onClick: () => this.hideModal() }];
    }

    actions.forEach((act) => {
      const btn = document.createElement('button');
      btn.className = `btn ${act.primary ? 'btn-primary' : 'btn-subtle'}`;
      btn.textContent = act.label;
      btn.addEventListener('click', () => {
        sound.playClick();
        if (act.onClick) act.onClick();
      });
      modalActions.appendChild(btn);
    });

    modalBackdrop.classList.remove('hidden');
  },

  hideModal() {
    modalBackdrop.classList.add('hidden');
  },

  goHome() {
    renderLobby();
  },
};

// 初始化深淺色主題
function initTheme() {
  const saved = storage.get('theme', null);
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  storage.set('theme', theme);
  const isDark = theme === 'dark';
  iconSun.classList.toggle('hidden', !isDark);
  iconMoon.classList.toggle('hidden', isDark);
}

function updateSoundIcon() {
  iconSoundOn.classList.toggle('hidden', !sound.enabled);
  iconSoundOff.classList.toggle('hidden', sound.enabled);
}

// 渲染大廳畫面
function renderLobby() {
  if (currentCleanup) {
    currentCleanup();
    currentCleanup = null;
  }
  currentGame = null;
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  document.getElementById('app').classList.remove('in-game');
  mainView.classList.remove('game-mode');
  btnBack.classList.add('hidden');
  btnHelp.classList.add('hidden');
  headerTitle.textContent = '益智遊樂場';
  headerSubtitle.textContent = '跨裝置休閒解謎合集';

  mainView.innerHTML = `
    <section class="lobby-hero">
      <h2>隨時隨地，動動腦袋！</h2>
      <p>專為電腦、Android 與 iOS 手機平板最佳化，支援觸控手勢與鍵盤操作，免安裝點開即玩。</p>
      <div class="hero-badges">
        <span class="hero-badge">📱 手機 / 平板觸控</span>
        <span class="hero-badge">💻 電腦鍵鼠</span>
        <span class="hero-badge">💾 本機自動存檔</span>
      </div>
    </section>

    <div class="section-title">
      <span>精選益智遊戲（${GAMES.length} 款）</span>
    </div>

    <section class="game-grid" id="game-grid"></section>

    <footer class="lobby-footer">
      小提示：在手機瀏覽器點選「加入主畫面」，就能像 App 一樣全螢幕遊玩！
    </footer>
  `;

  const grid = document.getElementById('game-grid');
  GAMES.forEach((game) => {
    const card = document.createElement('button');
    card.className = 'game-card';
    card.innerHTML = `
      <div class="game-card-cover" style="background: ${game.gradient}">
        <span class="game-card-tag">${game.tag}</span>
        ${game.coverSvg}
      </div>
      <div class="game-card-body">
        <h3 class="game-card-title">${game.title}</h3>
        <p class="game-card-desc">${game.description}</p>
        <div class="game-card-footer">
          <span>🏆 ${game.getRecordText()}</span>
          <span class="play-pill">開始玩 ▶</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => {
      sound.playClick();
      openGame(game.id);
    });
    grid.appendChild(card);
  });
}

// 進入指定遊戲
function openGame(gameId) {
  const game = GAMES.find((g) => g.id === gameId);
  if (!game) {
    renderLobby();
    return;
  }

  if (currentCleanup) {
    currentCleanup();
    currentCleanup = null;
  }

  currentGame = game;
  window.location.hash = game.id;

  document.getElementById('app').classList.add('in-game');
  mainView.classList.add('game-mode');
  mainView.innerHTML = '';
  btnBack.classList.remove('hidden');
  btnHelp.classList.remove('hidden');
  headerTitle.textContent = game.title;
  headerSubtitle.textContent = game.subtitle;

  currentCleanup = game.mount(mainView, appUI) || null;
}

// 綁定頂部按鈕與彈窗事件
btnBack.addEventListener('click', () => {
  sound.playClick();
  renderLobby();
});

btnHelp.addEventListener('click', () => {
  if (!currentGame) return;
  sound.playClick();
  appUI.showModal({
    title: `${currentGame.title} · 玩法說明`,
    html: currentGame.helpHtml,
  });
});

btnSound.addEventListener('click', () => {
  sound.toggle();
  updateSoundIcon();
  appUI.showToast(sound.enabled ? '音效已開啟' : '音效已靜音', 1300);
});

btnTheme.addEventListener('click', () => {
  sound.playClick();
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

modalClose.addEventListener('click', () => {
  sound.playClick();
  appUI.hideModal();
});

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) {
    appUI.hideModal();
  }
});

// 支援瀏覽器上一頁返回大廳
window.addEventListener('hashchange', () => {
  const hashId = window.location.hash.replace('#', '');
  if (!hashId) {
    if (currentGame) renderLobby();
  } else if (!currentGame || currentGame.id !== hashId) {
    openGame(hashId);
  }
});

// 註冊離線 Service Worker：本機開發（localhost）自動停用並清除舊快取，確保每次重整都立刻吃到最新程式碼；正式上線（如 GitHub Pages）則啟用離線快取
if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocal) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((reg) => reg.unregister());
    }).catch(() => {});
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
    }
  } else {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

// 啟動應用
initTheme();
updateSoundIcon();
const initialHash = window.location.hash.replace('#', '');
if (initialHash && GAMES.some((g) => g.id === initialHash)) {
  openGame(initialHash);
} else {
  renderLobby();
}
