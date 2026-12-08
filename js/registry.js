// 遊戲註冊表：未來新增任何益智小遊戲，只需在這裡註冊一筆設定即可自動出現在大廳
import { createBubbleMergeGame } from './games/bubble-merge.js?v=34';
import { createKlotskiGame } from './games/klotski.js?v=29';
import { createFruitLinkGame } from './games/fruit-link.js?v=29';
import { storage } from './storage.js?v=29';

export const GAMES = [
  {
    id: 'bubble-merge',
    title: '合成泡泡',
    subtitle: '經典圓形 · 百變形狀雙模式',
    tag: '雙模式物理',
    description: '收錄「經典全圓形」與「百變幾何形狀（橢圓、方塊、六角）」雙模式，享受物理彈跳與連鎖合成！',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #6366f1 55%, #a855f7 100%)',
    coverSvg: `
      <svg class="cover-art" viewBox="0 0 100 100" fill="none">
        <circle cx="58" cy="56" r="30" fill="#f472b6" />
        <circle cx="48" cy="44" r="9" fill="#ffffff" fill-opacity="0.45" />
        <circle cx="51" cy="57" r="2.6" fill="#4a044e" />
        <circle cx="65" cy="57" r="2.6" fill="#4a044e" />
        <path d="M54 63 Q58 67 62 63" stroke="#4a044e" stroke-width="2.4" stroke-linecap="round" />
        <circle cx="28" cy="34" r="16" fill="#fde047" />
        <circle cx="23" cy="28" r="5" fill="#ffffff" fill-opacity="0.55" />
        <circle cx="76" cy="24" r="10" fill="#34d399" />
        <circle cx="73" cy="21" r="3" fill="#ffffff" fill-opacity="0.55" />
      </svg>
    `,
    helpHtml: `
      <ul>
        <li><strong>雙模式切換</strong>：可自由切換「經典圓形」與「百變形狀（含橢圓、方塊、六角形）」模式。</li>
        <li><strong>電腦操作</strong>：左右移動滑鼠瞄準，點擊左鍵或按空白鍵放下泡泡（也可用左右方向鍵微調）。</li>
        <li><strong>手機／平板操作</strong>：手指按住畫面左右滑動對準位置，<strong>放開手指</strong>即可落下。</li>
        <li><strong>🦶 踹一腳翻盤技</strong>：每局提供 3 次機會，按下後小女孩會衝過來飛踢框框一腳，把卡住的泡泡全踹起來翻滾、創造連鎖合成！</li>
        <li><strong>注意警戒線</strong>：若泡泡堆疊超過頂部紅線並持續 2.5 秒，本局就會結束！</li>
      </ul>
    `,
    getRecordText() {
      const best = Math.max(storage.getBestScore('bubble-merge'), storage.getBestScore('bubble-merge-shapes'));
      return best > 0 ? `最高分 ${best.toLocaleString()}` : '尚未挑戰';
    },
    mount: createBubbleMergeGame,
  },
  {
    id: 'klotski',
    title: '經典華容道',
    subtitle: '8 道精選關卡 · 滑塊解謎',
    tag: '邏輯推演',
    description: '滑動五虎將與小兵方塊，為中央的曹操殺出一條血路，將他平安移出底部出口！',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 55%, #dc2626 100%)',
    coverSvg: `
      <svg class="cover-art" viewBox="0 0 100 100" fill="none">
        <rect x="10" y="10" width="80" height="80" rx="16" fill="#7c2d12" fill-opacity="0.45" />
        <rect x="28" y="16" width="44" height="44" rx="10" fill="#fb7185" stroke="#fde047" stroke-width="3" />
        <text x="50" y="45" text-anchor="middle" fill="#ffffff" font-size="20" font-weight="900">曹</text>
        <rect x="16" y="64" width="32" height="20" rx="7" fill="#34d399" />
        <rect x="52" y="64" width="32" height="20" rx="7" fill="#38bdf8" />
      </svg>
    `,
    helpHtml: `
      <ul>
        <li><strong>遊戲目標</strong>：將 2×2 的紅色「曹操」方塊移動到棋盤最底部正中央的金色出口。</li>
        <li><strong>滑動操作</strong>：用手指或滑鼠按住任意方塊往空位方向拖曳，即可順暢滑動。</li>
        <li><strong>單擊快移</strong>：輕點某個方塊時，如果它只有一個方向可以移動，系統會自動幫你推一格！</li>
        <li><strong>貼心功能</strong>：隨時可以使用「悔棋」退回上一步，每關都會自動記錄你的最少通關步數。</li>
      </ul>
    `,
    getRecordText() {
      const cleared = storage.get('klotski_cleared', {});
      const count = Object.keys(cleared).length;
      return count > 0 ? `已通關 ${count} / 8 關` : '尚未通關';
    },
    mount: createKlotskiGame,
  },
  {
    id: 'fruit-link',
    title: '水果消消樂',
    subtitle: '連連看 · 立體麻將 · 三消堆疊',
    tag: '三大模式',
    description: '收錄平面連連看、立體堆疊麻將（2 消）與三消堆疊槽（3 消）三大經典鮮果消除玩法！',
    gradient: 'linear-gradient(135deg, #10b981 0%, #14b8a6 52%, #0ea5e9 100%)',
    coverSvg: `
      <svg class="cover-art" viewBox="0 0 100 100" fill="none">
        <rect x="12" y="18" width="34" height="34" rx="10" fill="#fef3c7" />
        <circle cx="29" cy="37" r="10" fill="#fb923c" />
        <path d="M29 24 Q34 21 35 26" stroke="#16a34a" stroke-width="3" stroke-linecap="round" />
        <rect x="54" y="48" width="34" height="34" rx="10" fill="#fef3c7" />
        <circle cx="71" cy="67" r="10" fill="#fb923c" />
        <path d="M71 54 Q76 51 77 56" stroke="#16a34a" stroke-width="3" stroke-linecap="round" />
        <path d="M46 35 H71 V48" stroke="#fde047" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `,
    helpHtml: `
      <ul>
        <li><strong>🔗 平面連連看</strong>：點擊兩個相同水果，只要能用<strong>最多 2 次轉彎</strong>的路徑連通（可繞過棋盤外圍）即可消除。</li>
        <li><strong>🧱 立體麻將（2 消）</strong>：水果分層立體堆疊，只要<strong>上方沒被壓住、且左或右至少有一邊空著</strong>即可點擊配對消除。</li>
        <li><strong>🧺 三消堆疊（3 消）</strong>：點擊最上層沒被蓋住的水果放入底部 7 格暫存槽，湊滿 <strong>3 個相同水果</strong>自動消除，槽滿即失敗（可使用「撤回」退回上一步）。</li>
        <li><strong>輔助工具</strong>：三種模式皆支援「提示」、「洗牌」與連擊加分！</li>
      </ul>
    `,
    getRecordText() {
      const best = storage.getBestScore('fruit-link');
      return best > 0 ? `最高分 ${best.toLocaleString()}` : '尚未挑戰';
    },
    mount: createFruitLinkGame,
  },
];
