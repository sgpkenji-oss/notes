// 効果音とBGM（前作「まるごと大収穫」のものに、組み合わせの音などを追加）。音源ファイルは使わず、その場で合成する。
(function () {
  let ac, out, sfx, bgm, noise; const last = {}; const Snd = { se: .7, bg: .45, on: false };
  Snd.start = () => {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 6; cp.connect(ac.destination); out = cp;
        sfx = ac.createGain(); sfx.connect(out); bgm = ac.createGain(); bgm.connect(out); Snd.vol();
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        setInterval(tick, 90);
      }
      const p = ac.resume(); if (p && p.catch) p.catch(() => {}); Snd.on = true;
    } catch (e) { ac = null; }
  };
  Snd.vol = () => { if (ac) { sfx.gain.value = Snd.se * Snd.se; bgm.gain.value = Snd.bg * Snd.bg * .8; } };
  Snd.hush = h => { if (ac) try { (h ? ac.suspend() : ac.resume()).catch(() => {}); } catch (e) { } };
  function tone(f, t, d, v, type = 'triangle', to, dest = sfx) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); }
  function hiss(t, d, v, f, q = 1, to, type = 'bandpass', dest = sfx) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
  const PENTA = [0, 2, 4, 7, 9], note = (n, base = 392) => base * 2 ** ((PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
  const FX = {
    reap: [.055, (t, c = 0) => { const n = Math.min(12, Math.floor(c / 14)) + Math.floor(Math.random() * 3); tone(note(n), t, .11, .2, 'triangle', note(n) * 1.25); hiss(t, .04, .05, 3200); }],
    gold: [.08, t => { tone(1568, t, .25, .13, 'sine'); tone(2093, t + .05, .3, .12, 'sine'); }],
    swing: [.09, t => hiss(t, .11, .13, 900, 1.4, 2600)], bolt: [.12, t => { hiss(t, .22, .34, 2600, .6, 300); tone(170, t, .2, .16, 'sawtooth', 50); }],
    pop: [.06, t => tone(240 + Math.random() * 160, t, .13, .24, 'sine', 90)], boom: [.12, t => { hiss(t, .5, .5, 700, .5, 80, 'lowpass'); tone(120, t, .45, .4, 'sine', 36); }],
    mole: [.2, t => tone(160, t, .16, .26, 'square', 420)], cows: [.5, t => { tone(196, t, .5, .16, 'sawtooth', 147); for (let i = 0; i < 9; i++) hiss(t + .15 + i * .11, .07, .22, 160, 1, 90, 'lowpass'); }],
    flash: [.15, t => { hiss(t, .3, .32, 5200, 3, 1200); tone(1318, t, .3, .1, 'sine', 2637); }], weak: [.08, t => tone(988, t, .14, .2, 'square', 1318)], thud: [.07, t => tone(150, t, .1, .24, 'sine', 70)],
    buy: [0, (t, n = 0) => { [0, 2, 4].forEach((k, i) => tone(note(k + Math.min(6, n), 523), t + i * .055, .18, .2)); }], no: [.1, t => tone(150, t, .12, .13, 'square', 110)], hover: [.03, t => tone(660, t, .04, .05, 'sine')],
    go: [0, t => [0, 2, 4, 5].forEach((k, i) => tone(note(k), t + i * .08, .22, .22))], end: [0, t => [5, 4, 2, 0].forEach((k, i) => tone(note(k), t + i * .11, .3, .2))],
    fever: [0, t => { [0, 1, 2, 3, 4, 5, 6, 7].forEach((k, i) => tone(note(k, 523), t + i * .045, .3, .2)); hiss(t, .9, .16, 1000, .8, 7000); }], win: [0, t => { [0, 2, 4, 5, 4, 5, 7, 10].forEach((k, i) => { tone(note(k, 523), t + i * .12, .4, .24); tone(note(k, 262), t + i * .12, .4, .16); }); }],
    // ---- このゲームで追加した音 ----  mix_*: 相棒の性質がのった攻撃に重なる音
    place: [0, t => { tone(note(2), t, .12, .2); tone(note(4), t + .06, .16, .2); }], link: [.1, t => { [4, 7, 9].forEach((k, i) => tone(note(k, 440), t + i * .06, .28, .15, 'sine')); }],
    found: [0, t => { [0, 2, 4, 7, 9, 12].forEach((k, i) => { tone(note(k, 523), t + i * .07, .7, .2, 'sine'); tone(note(k, 262), t + i * .07, .5, .12); }); hiss(t, 1.1, .14, 1500, 1, 9000); }],
    burst: [.16, (t, n = 5) => { const m = Math.min(9, 2 + Math.floor(n / 6)); for (let i = 0; i < m; i++) tone(note(i + 3, 523), t + i * .035, .22, .15); if (n > 20) { tone(98, t, .4, .35, 'sine', 40); hiss(t, .5, .2, 900, .7, 6000); } }],
    leak: [.12, t => { tone(196, t, .25, .25, 'square', 98); hiss(t, .15, .2, 400, 1, 100, 'lowpass'); }], egg: [.07, t => tone(620, t, .05, .06, 'sine', 900)], leaf: [.05, t => hiss(t, .06, .12, 4200, 2, 2400)], wind: [.2, t => hiss(t, .5, .12, 500, 1.2, 1500)], ray: [.09, t => tone(880, t, .08, .08, 'triangle', 330)],
    clink: [.09, t => { tone(2100, t, .05, .07, 'square', 1700); tone(3150, t, .04, .04, 'sine'); }],
    mix_again: [.13, t => { tone(780, t, .05, .09, 'square', 980); tone(780, t + .07, .05, .09, 'square', 980); }], mix_crit: [.13, t => { tone(1568, t, .12, .1, 'sine'); tone(2349, t + .04, .14, .08, 'sine'); }], mix_slow: [.13, t => tone(330, t, .22, .13, 'sine', 180)], mix_splash: [.13, t => hiss(t, .22, .16, 700, 2, 2600)],
    mix_shell: [.13, t => { hiss(t, .05, .25, 1800, 3); tone(300, t, .06, .15, 'square', 140); }], mix_knock: [.13, t => tone(110, t, .18, .3, 'sine', 55)], mix_chain: [.13, t => { hiss(t, .12, .14, 5000, 3, 1500); tone(1200, t, .1, .05, 'sawtooth', 300); }], mix_stun: [.13, t => tone(988, t, .1, .08, 'triangle', 1480)],
    art: [0, t => { [0, 4, 2, 5, 7].forEach((k, i) => tone(note(k, 440), t + i * .09, .6, .2, 'sine')); hiss(t, 1, .1, 2000, 1, 8000); }], tick: [.1, t => tone(880, t, .05, .1, 'square')],
  };
  Snd.play = (k, a) => { if (!ac || !Snd.on || Snd.se <= 0) return; const [gap, fn] = FX[k], t = ac.currentTime; if (last[k] && t - last[k] < gap) return; last[k] = t; fn(t + .002, a); };
  // BGM: ペンタトニックの旋律をその場で組み立てる
  let next = 0, step = 0, song = 0, fast = 1; const KEYS = [262, 294, 247, 220, 277], BASS = [[0, 0, 3, 3, 1, 1, 4, 4], [0, 4, 3, 4, 0, 4, 3, 0], [0, 0, 1, 1, 3, 3, 4, 4], [0, 3, 0, 3, 1, 4, 0, 0], [0, 1, 3, 4, 0, 1, 3, 4]];
  const RIFF = [[4, , 5, 4, , 2, 4, , 5, , 7, 5, 4, , 2, ,], [2, 4, 5, , 4, 5, 7, , 5, 4, 2, , 0, 2, 4, ,], [5, , , 4, 5, , 7, , 9, , 7, , 5, 4, , ,], [7, , 5, , 4, , 2, , 4, , , 5, 2, , , ,], [4, 5, 7, 9, , 7, 5, , 7, 5, 4, , 5, , , ,]];
  const ROOT = [1, 9 / 8, 5 / 4, 4 / 3, 3 / 2];
  Snd.song = (i, f = 1) => { song = i; fast = f; };
  function tick() {
    if (!Snd.on || Snd.bg <= 0 || ac.state !== 'running') { next = 0; return; } if (!next || next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const s = step % 128, bar = Math.floor(s / 16), b = s % 16, K = KEYS[song], root = K * ROOT[BASS[song][bar]], d = .135 / fast, t = next;
      if (b % 8 === 0) tone(root / 2, t, d * 6, .3, 'triangle', 0, bgm); if (b % 8 === 4) for (const r of [1, 1.25, 1.5]) tone(root * r, t, d * 2.4, .07, 'triangle', 0, bgm);
      const r = RIFF[(song + (bar % 4 === 3 ? 3 : bar % 2 ? 1 : 0)) % 5][b]; if (r !== undefined && !(bar === 7 && b > 9)) { const f = note(r, K * 2); tone(f, t, d * 2.6, .15, 'sine', 0, bgm); tone(f * 3.98, t, .06, .035, 'sine', 0, bgm); }
      if (b % 4 === 2) hiss(t, .035, .07, 7000, 1, 0, 'highpass', bgm); if (fast > 1 && b % 4 === 0) tone(110, t, .1, .3, 'sine', 45, bgm);
      next += d * (b % 2 ? .92 : 1.08); step++;
    }
  }
  window.Snd = Snd;
})();
