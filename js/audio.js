// Web Audio API 輕量合成音效引擎（完全離線，相容 iOS / Android / 桌面）
import { storage } from './storage.js';

class SoundEngine {
  constructor() {
    this.enabled = storage.get('sound_enabled', true);
    this.ctx = null;
  }

  ensureContext() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    storage.set('sound_enabled', this.enabled);
    if (this.enabled) {
      this.playClick();
    }
    return this.enabled;
  }

  playTone(freq, duration = 0.08, type = 'sine', volume = 0.14, freqEnd = null) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(540, 0.055, 'triangle', 0.11, 680);
  }

  playDrop() {
    this.playTone(320, 0.09, 'sine', 0.12, 180);
  }

  // 合成泡泡「踹一腳」：助跑噠噠聲 -> 砰一聲重踢 -> 搖晃回震
  playKickRun() {
    [0, 110, 220, 330].forEach((delay, idx) => {
      setTimeout(() => {
        this.playTone(idx % 2 === 0 ? 340 : 420, 0.045, 'triangle', 0.08, 220);
      }, delay);
    });
  }

  playKickHit() {
    // 低頻重擊「砰！」+ 清脆漫畫撞擊聲
    this.playTone(150, 0.18, 'sine', 0.24, 48);
    this.playTone(520, 0.09, 'square', 0.09, 140);
    setTimeout(() => {
      this.playTone(260, 0.11, 'triangle', 0.11, 180);
    }, 110);
  }

  // 泡泡合成音效：等級越高音調越清脆悅耳
  playMerge(level = 1) {
    const base = 280 + Math.min(level, 12) * 52;
    this.playTone(base, 0.11, 'sine', 0.16, base * 1.45);
    setTimeout(() => {
      this.playTone(base * 1.5, 0.09, 'triangle', 0.1, base * 1.85);
    }, 45);
  }

  // 華容道木塊滑動音效
  playSlide() {
    this.playTone(210, 0.06, 'triangle', 0.13, 150);
  }

  // 水果連連看連線消除音效（依連擊數升高音階）
  playMatch(combo = 1) {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const freq = pentatonic[Math.min(combo - 1, pentatonic.length - 1)];
    this.playTone(freq, 0.1, 'sine', 0.14, freq * 1.12);
    setTimeout(() => {
      this.playTone(freq * 1.25, 0.12, 'triangle', 0.12);
    }, 65);
  }

  playError() {
    this.playTone(190, 0.12, 'sawtooth', 0.07, 140);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone(n, 0.22, 'triangle', 0.15);
      }, idx * 95);
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.playTone(n, 0.2, 'sine', 0.12);
      }, idx * 110);
    });
  }
}

export const sound = new SoundEngine();
