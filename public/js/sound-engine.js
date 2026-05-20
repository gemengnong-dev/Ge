/**
 * GameSoundEngine - 班级管理系统统一音效引擎
 * Web Audio API 合成所有音效，零外部依赖
 * 支持全局音量控制 + localStorage 记忆
 */
class GameSoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this._initialized = false;
    this._muted = localStorage.getItem('sound_muted') === 'true';
    this._volume = parseFloat(localStorage.getItem('sound_volume') || '0.5');
    this._currentBgm = null;
    this._bgmNodes = [];
  }

  init() {
    if (this._initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.connect(this.masterGain);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.masterGain.gain.value = this._muted ? 0 : this._volume;
      this._initialized = true;
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  ensureContext() {
    if (!this._initialized) this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  get muted() { return this._muted; }
  get volume() { return this._volume; }

  setMuted(m) {
    this._muted = m;
    localStorage.setItem('sound_muted', m);
    if (this.masterGain) this.masterGain.gain.value = m ? 0 : this._volume;
  }

  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
    localStorage.setItem('sound_volume', this._volume);
    if (this.masterGain && !this._muted) this.masterGain.gain.value = this._volume;
  }

  toggleMute() {
    this.setMuted(!this._muted);
    return this._muted;
  }

  // === 基础合成工具 ===
  _osc(type, freq, dur, opts = {}) {
    this.ensureContext();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + (opts.delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (opts.freqEnd !== undefined) o.frequency.linearRampToValueAtTime(opts.freqEnd, t + dur);
    if (opts.freqCurve) {
      opts.freqCurve.forEach(([time, val]) => o.frequency.setValueAtTime(val, t + time));
    }
    g.gain.setValueAtTime(opts.vol !== undefined ? opts.vol : 0.3, t);
    if (opts.attack) g.gain.linearRampToValueAtTime(opts.vol || 0.3, t + opts.attack);
    g.gain.setValueAtTime(opts.vol !== undefined ? opts.vol : 0.3, t + dur * (opts.sustain || 0.7));
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _noise(dur, opts = {}) {
    this.ensureContext();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + (opts.delay || 0);
    const bufSize = this.ctx.sampleRate * dur;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const n = this.ctx.createBufferSource();
    n.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(opts.vol || 0.1, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    const filt = this.ctx.createBiquadFilter();
    filt.type = opts.filterType || 'highpass';
    filt.frequency.value = opts.filterFreq || 3000;
    n.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    n.start(t);
    n.stop(t + dur + 0.05);
  }

  // === 登录/注册页面音效 ===
  loginClick() {
    this._osc('sine', 523, 0.1, { vol: 0.2 });
    this._osc('sine', 659, 0.1, { vol: 0.2, delay: 0.05 });
    this._osc('sine', 784, 0.15, { vol: 0.2, delay: 0.1 });
  }

  loginSuccess() {
    // 上行琶音 + 和弦
    [523, 659, 784, 1047].forEach((f, i) => {
      this._osc('sine', f, 0.4, { vol: 0.15, delay: i * 0.08 });
    });
    this._osc('triangle', 523, 0.8, { vol: 0.08, delay: 0.32 });
    this._osc('triangle', 659, 0.8, { vol: 0.08, delay: 0.32 });
    this._osc('triangle', 784, 0.8, { vol: 0.08, delay: 0.32 });
  }

  loginFail() {
    this._osc('sawtooth', 200, 0.3, { vol: 0.15, freqEnd: 100 });
    this._noise(0.15, { vol: 0.06, delay: 0.1 });
  }

  registerSuccess() {
    // 闪亮上行 + 铃声
    [659, 784, 988, 1319].forEach((f, i) => {
      this._osc('sine', f, 0.3, { vol: 0.12, delay: i * 0.1 });
    });
    this._osc('square', 1319, 0.1, { vol: 0.05, delay: 0.4 });
    this._osc('square', 1568, 0.15, { vol: 0.05, delay: 0.5 });
  }

  pageOpen() {
    this._osc('sine', 440, 0.15, { vol: 0.1 });
    this._osc('sine', 660, 0.15, { vol: 0.1, delay: 0.07 });
  }

  inputFocus() {
    this._osc('sine', 880, 0.06, { vol: 0.08 });
  }

  // === 抽卡音效 ===
  gachaCardFlip() {
    this._noise(0.08, { vol: 0.12, filterFreq: 5000 });
    this._osc('sine', 1200, 0.08, { vol: 0.1, freqEnd: 800 });
  }

  gachaReveal(rarity) {
    const r = rarity || 'N';
    // 基础揭示音
    this._osc('sine', 523, 0.15, { vol: 0.12, delay: 0.1 });

    if (r === 'N') {
      this._osc('sine', 392, 0.2, { vol: 0.1, delay: 0.2 });
    } else if (r === 'R') {
      this._osc('sine', 523, 0.2, { vol: 0.12, delay: 0.2 });
      this._osc('sine', 659, 0.25, { vol: 0.1, delay: 0.28 });
    } else if (r === 'SR') {
      [523, 659, 784].forEach((f, i) => {
        this._osc('sine', f, 0.25, { vol: 0.12, delay: 0.2 + i * 0.08 });
      });
      this._osc('triangle', 1047, 0.3, { vol: 0.08, delay: 0.45 });
    } else if (r === 'SSR') {
      // 史诗级！金光四射
      [523, 659, 784, 1047, 1319].forEach((f, i) => {
        this._osc('sine', f, 0.35, { vol: 0.14, delay: 0.15 + i * 0.07 });
        this._osc('triangle', f * 2, 0.3, { vol: 0.05, delay: 0.15 + i * 0.07 });
      });
      this._noise(0.2, { vol: 0.08, filterFreq: 8000, delay: 0.15 });
    } else if (r === 'UR') {
      // 传说级！天地变色
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
        this._osc('sine', f, 0.4, { vol: 0.16, delay: 0.1 + i * 0.08 });
        this._osc('triangle', f * 1.5, 0.35, { vol: 0.06, delay: 0.1 + i * 0.08 });
        this._osc('sine', f * 2, 0.3, { vol: 0.04, delay: 0.1 + i * 0.08 });
      });
      this._noise(0.3, { vol: 0.1, filterFreq: 10000, delay: 0.1 });
      // 低频轰鸣
      this._osc('sine', 55, 0.8, { vol: 0.2, delay: 0.05 });
    }
  }

  gachaMultiStart() {
    // 十连开始 - 魔法阵激活
    this._osc('sine', 220, 0.3, { vol: 0.1, freqEnd: 440 });
    this._osc('triangle', 330, 0.25, { vol: 0.08, delay: 0.15 });
    this._noise(0.15, { vol: 0.06, filterFreq: 6000, delay: 0.1 });
  }

  // === 孵化音效 ===
  hatchCrack() {
    // 蛋壳碎裂
    for (let i = 0; i < 4; i++) {
      this._noise(0.05, { vol: 0.15, filterFreq: 4000 + Math.random() * 3000, delay: i * 0.12 });
      this._osc('square', 800 + Math.random() * 400, 0.03, { vol: 0.08, delay: i * 0.12 });
    }
  }

  hatchReveal(rarity) {
    // 神兽出现！
    this.hatchCrack();
    setTimeout(() => this.gachaReveal(rarity), 600);
  }

  // === 战斗音效 ===
  battleStart() {
    // 铛！战斗开始
    this._osc('sine', 220, 0.4, { vol: 0.2 });
    this._osc('sine', 330, 0.4, { vol: 0.18, delay: 0.15 });
    this._osc('sine', 440, 0.5, { vol: 0.2, delay: 0.3 });
    this._noise(0.1, { vol: 0.12, filterFreq: 2000, delay: 0.25 });
  }

  battleAttack(element) {
    // 普通攻击
    this._osc('sawtooth', 300, 0.12, { vol: 0.15, freqEnd: 150 });
    this._noise(0.06, { vol: 0.1, filterFreq: 2000 });
  }

  battleSkill(skillType) {
    // 技能释放
    const t = skillType || 'attack';
    if (t === 'attack') {
      this._osc('sawtooth', 200, 0.2, { vol: 0.15, freqEnd: 600 });
      this._noise(0.1, { vol: 0.12, filterFreq: 3000 });
    } else if (t === 'defense') {
      this._osc('sine', 440, 0.25, { vol: 0.12 });
      this._osc('triangle', 660, 0.2, { vol: 0.1, delay: 0.05 });
    } else if (t === 'buff') {
      [440, 554, 660].forEach((f, i) => {
        this._osc('sine', f, 0.2, { vol: 0.1, delay: i * 0.06 });
      });
    } else if (t === 'heal') {
      this._osc('sine', 523, 0.3, { vol: 0.12, freqEnd: 784 });
      this._osc('triangle', 784, 0.25, { vol: 0.08, delay: 0.1 });
    } else if (t === 'control') {
      this._osc('sine', 660, 0.15, { vol: 0.1, freqEnd: 220 });
      this._noise(0.12, { vol: 0.08, filterFreq: 4000 });
    } else if (t === 'debuff') {
      this._osc('sawtooth', 300, 0.2, { vol: 0.1, freqEnd: 100 });
      this._osc('square', 150, 0.15, { vol: 0.06, delay: 0.05 });
    }
  }

  battleHit() {
    this._noise(0.04, { vol: 0.15, filterFreq: 1500 });
    this._osc('sine', 150, 0.06, { vol: 0.12 });
  }

  battleWin() {
    // 胜利凯歌
    [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
      this._osc('sine', f, i < 6 ? 0.2 : 0.5, { vol: 0.14, delay: i * 0.12 });
      if (i >= 5) this._osc('triangle', f, 0.3, { vol: 0.06, delay: i * 0.12 });
    });
  }

  battleLose() {
    // 失败低落
    [440, 392, 349, 262].forEach((f, i) => {
      this._osc('sine', f, 0.35, { vol: 0.12, delay: i * 0.2 });
    });
    this._osc('sine', 55, 1.0, { vol: 0.1, delay: 0.6 });
  }

  battleDraw() {
    this._osc('sine', 440, 0.4, { vol: 0.1 });
    this._osc('sine', 415, 0.4, { vol: 0.1, delay: 0.2 });
    this._osc('sine', 392, 0.5, { vol: 0.1, delay: 0.4 });
  }

  // === 神兽叫声 ===
  beastCry(element, rarity) {
    const r = rarity || 'N';
    const e = element || 'etymo';

    // 所有神兽的叫声基于元素系别，稀有度影响音色厚度
    if (e === 'etymo') {
      // 词根系 - 机械/电子音
      const baseFreq = 200 + (r === 'UR' ? 100 : r === 'SSR' ? 60 : 0);
      this._osc('square', baseFreq, 0.15, { vol: 0.12, freqEnd: baseFreq * 1.5 });
      this._osc('sawtooth', baseFreq * 2, 0.1, { vol: 0.08, delay: 0.05 });
      if (r === 'SSR' || r === 'UR') {
        this._osc('square', baseFreq * 3, 0.08, { vol: 0.06, delay: 0.02 });
        this._noise(0.1, { vol: 0.05, filterFreq: 6000, delay: 0.08 });
      }
    } else if (e === 'order') {
      // 语序系 - 魔法/空灵音
      const baseFreq = 440 + (r === 'UR' ? 200 : r === 'SSR' ? 100 : 0);
      this._osc('sine', baseFreq, 0.3, { vol: 0.12, freqEnd: baseFreq * 1.3 });
      this._osc('triangle', baseFreq * 1.5, 0.25, { vol: 0.08, delay: 0.05 });
      this._osc('sine', baseFreq * 2, 0.2, { vol: 0.05, delay: 0.1 });
      if (r === 'SSR' || r === 'UR') {
        this._osc('sine', baseFreq * 0.5, 0.4, { vol: 0.06, delay: 0.02 });
      }
    } else if (e === 'sprachgefuehl') {
      // 语感系 - 自然/流水音
      const baseFreq = 660 + (r === 'UR' ? 200 : r === 'SSR' ? 100 : 0);
      this._osc('sine', baseFreq, 0.25, { vol: 0.1, freqEnd: baseFreq * 1.4 });
      this._osc('sine', baseFreq * 1.25, 0.2, { vol: 0.08, delay: 0.08 });
      this._osc('sine', baseFreq * 1.5, 0.18, { vol: 0.06, delay: 0.15 });
      if (r === 'SSR' || r === 'UR') {
        // 额外泛音，仙气
        this._osc('sine', baseFreq * 2, 0.3, { vol: 0.04, delay: 0.05 });
        this._osc('sine', baseFreq * 2.5, 0.25, { vol: 0.03, delay: 0.12 });
      }
    }
  }

  // === 进化音效 ===
  evolve() {
    // 进化！能量聚集 + 爆发
    [220, 330, 440, 660, 880].forEach((f, i) => {
      this._osc('sine', f, 0.2, { vol: 0.1, delay: i * 0.12 });
      this._osc('triangle', f * 1.5, 0.15, { vol: 0.05, delay: i * 0.12 });
    });
    // 爆发
    this._noise(0.15, { vol: 0.1, filterFreq: 8000, delay: 0.6 });
    this._osc('sine', 1047, 0.4, { vol: 0.15, delay: 0.65 });
    this._osc('sine', 1319, 0.3, { vol: 0.12, delay: 0.7 });
    this._osc('sine', 1568, 0.25, { vol: 0.1, delay: 0.75 });
  }

  // === 技能装备/卸下 ===
  skillEquip() {
    this._osc('sine', 523, 0.1, { vol: 0.1 });
    this._osc('sine', 659, 0.1, { vol: 0.1, delay: 0.06 });
    this._osc('triangle', 784, 0.15, { vol: 0.08, delay: 0.12 });
  }

  skillUnequip() {
    this._osc('sine', 784, 0.1, { vol: 0.08 });
    this._osc('sine', 659, 0.1, { vol: 0.08, delay: 0.06 });
    this._osc('sine', 523, 0.1, { vol: 0.06, delay: 0.12 });
  }

  // === UI 通用音效 ===
  btnClick() {
    this._osc('sine', 800, 0.04, { vol: 0.08 });
  }

  tabSwitch() {
    this._osc('sine', 660, 0.06, { vol: 0.07 });
  }

  notification() {
    this._osc('sine', 880, 0.1, { vol: 0.1 });
    this._osc('sine', 1100, 0.12, { vol: 0.08, delay: 0.1 });
  }

  error() {
    this._osc('sawtooth', 200, 0.2, { vol: 0.1, freqEnd: 120 });
  }

  // === 连连看游戏音效 ===
  cardFlip() {
    this._osc('sine', 1200, 0.05, { vol: 0.08 });
    this._osc('sine', 1600, 0.04, { vol: 0.06, delay: 0.02 });
  }

  matchSuccess() {
    this._osc('sine', 880, 0.12, { vol: 0.12 });
    this._osc('sine', 1100, 0.15, { vol: 0.1, delay: 0.06 });
    this._osc('triangle', 1320, 0.2, { vol: 0.06, delay: 0.12 });
  }

  matchFail() {
    this._osc('sine', 200, 0.2, { vol: 0.1, freqEnd: 150 });
    this._noise(0.08, { vol: 0.06, filterFreq: 2000, delay: 0.05 });
  }

  gameWin() {
    [523, 659, 784, 1047].forEach((f, i) => {
      this._osc('sine', f, 0.25, { vol: 0.12, delay: i * 0.1 });
    });
    this._osc('triangle', 1047, 0.5, { vol: 0.08, delay: 0.4 });
  }

  gameOver() {
    this._osc('sine', 440, 0.3, { vol: 0.1, freqEnd: 330 });
    this._osc('sine', 330, 0.4, { vol: 0.1, delay: 0.15, freqEnd: 262 });
    this._osc('sine', 262, 0.5, { vol: 0.08, delay: 0.35 });
  }

  // === 全局音量控制UI ===
  createVolumeButton(container, opts = {}) {
    const pos = opts.position || 'top-right';
    const btn = document.createElement('button');
    btn.id = 'global-sound-btn';
    btn.innerHTML = this._muted ? '🔇' : '🔊';
    btn.title = '点击切换音效';
    btn.style.cssText = `
      position:fixed; z-index:99999; border:none; cursor:pointer;
      font-size:1.3rem; background:rgba(0,0,0,0.5); color:#fff;
      border-radius:50%; width:42px; height:42px; display:flex;
      align-items:center; justify-content:center;
      transition:all 0.2s; backdrop-filter:blur(4px);
      border:1px solid rgba(255,255,255,0.15);
    `;
    if (pos === 'top-right') { btn.style.top = '16px'; btn.style.right = '16px'; }
    else if (pos === 'top-left') { btn.style.top = '16px'; btn.style.left = '16px'; }
    else if (pos === 'bottom-right') { btn.style.bottom = '16px'; btn.style.right = '16px'; }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const muted = this.toggleMute();
      btn.innerHTML = muted ? '🔇' : '🔊';
      if (!muted) this.btnClick();
    });

    // 长按/右键弹出音量滑条
    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this._showVolumeSlider(btn);
    });
    btn.addEventListener('dblclick', (e) => {
      e.preventDefault();
      this._showVolumeSlider(btn);
    });

    document.body.appendChild(btn);
    return btn;
  }

  _showVolumeSlider(anchorBtn) {
    const existing = document.getElementById('sound-volume-panel');
    if (existing) { existing.remove(); return; }

    const panel = document.createElement('div');
    panel.id = 'sound-volume-panel';
    panel.style.cssText = `
      position:fixed; z-index:100000; background:rgba(15,15,40,0.95);
      border:1px solid rgba(108,92,231,0.3); border-radius:12px;
      padding:14px 16px; min-width:180px; backdrop-filter:blur(12px);
      box-shadow:0 8px 32px rgba(0,0,0,0.5);
    `;
    panel.style.top = (anchorBtn.offsetTop + 48) + 'px';
    panel.style.right = '16px';

    panel.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="font-size:0.8rem;color:#aaa;">🔊 音量</span>
        <span id="vol-display" style="font-size:0.8rem;color:#a78bfa;margin-left:auto;">${Math.round(this._volume * 100)}%</span>
      </div>
      <input type="range" id="vol-slider" min="0" max="100" value="${Math.round(this._volume * 100)}"
        style="width:100%;accent-color:#a78bfa;cursor:pointer;">
    `;

    document.body.appendChild(panel);

    const slider = panel.querySelector('#vol-slider');
    const display = panel.querySelector('#vol-display');
    slider.addEventListener('input', () => {
      const v = slider.value / 100;
      this.setVolume(v);
      display.textContent = Math.round(v * 100) + '%';
    });

    // 点击外部关闭
    setTimeout(() => {
      document.addEventListener('click', function close(e) {
        if (!panel.contains(e.target) && e.target !== anchorBtn) {
          panel.remove();
          document.removeEventListener('click', close);
        }
      });
    }, 100);
  }
}

// 全局单例
window.gameSound = new GameSoundEngine();
