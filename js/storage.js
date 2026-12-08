// 統一管理本機紀錄與使用者設定（localStorage）
const PREFIX = 'puzzle_arcade_v1_';

export const storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // 忽略無痕模式或空間不足錯誤
    }
  },

  // 取得或更新最高分
  updateBestScore(gameId, score) {
    const key = `best_${gameId}`;
    const prev = this.get(key, 0);
    if (score > prev) {
      this.set(key, score);
      return { isNew: true, best: score };
    }
    return { isNew: false, best: prev };
  },

  getBestScore(gameId) {
    return this.get(`best_${gameId}`, 0);
  },

  // 取得或更新最短時間（秒）
  updateBestTime(gameId, seconds) {
    const key = `time_${gameId}`;
    const prev = this.get(key, null);
    if (prev === null || seconds < prev) {
      this.set(key, seconds);
      return { isNew: true, best: seconds };
    }
    return { isNew: false, best: prev };
  },

  getBestTime(gameId) {
    return this.get(`time_${gameId}`, null);
  },
};
