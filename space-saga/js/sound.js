// All sound is synthesized live with Web Audio. Off until the visitor turns it on.
let ctx = null, master = null, on = false;
let drone = null, hum = null, lastPew = 0, lastKnock = 0;

function ensure() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.connect(master);
  master._in = comp;
  // deep space drone: filtered noise + two detuned low sines
  const noise = ctx.createBufferSource(); noise.buffer = noiseBuffer(4); noise.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
  const ng = ctx.createGain(); ng.gain.value = 0.25;
  noise.connect(lp).connect(ng).connect(comp); noise.start();
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.frequency.value = 41.2; o2.frequency.value = 61.9;
  const og = ctx.createGain(); og.gain.value = 0.08; o1.connect(og); o2.connect(og); og.connect(comp); o1.start(); o2.start();
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 90; lfo.connect(lg).connect(lp.frequency); lfo.start();
  drone = { ng, og };
}
function noiseBuffer(sec) {
  const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
  return b;
}
function env(g, a, peak, d) {
  const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}

export const Sound = {
  toggle() {
    ensure(); on = !on; ctx.resume();
    master.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.3);
    return on;
  },
  pew(vol) {
    if (!on || vol <= 0.02 || ctx.currentTime - lastPew < 0.05) return; lastPew = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(1400, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.25);
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
    o.connect(f).connect(g).connect(master._in); env(g, 0.005, 0.25 * vol, 0.25); o.start(); o.stop(ctx.currentTime + 0.3);
  },
  blade(state) {
    if (!ctx) ensure();
    if (!hum) {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = 'sawtooth'; o2.type = 'sawtooth';
      o1.frequency.value = 88; o2.frequency.value = 90.5;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 6;
      const g = ctx.createGain(); g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g).connect(master._in); o1.start(); o2.start();
      hum = { o1, o2, f, g };
    }
    const t = ctx.currentTime;
    hum.g.gain.setTargetAtTime(state ? 0.22 : 0, t, state ? 0.08 : 0.15);
    if (!on) return;
    // ignition / retract swoosh
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(1);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
    bp.frequency.setValueAtTime(state ? 200 : 1800, t); bp.frequency.exponentialRampToValueAtTime(state ? 2200 : 150, t + 0.45);
    const g = ctx.createGain(); n.connect(bp).connect(g).connect(master._in); env(g, 0.02, 0.6, 0.5); n.start(); n.stop(t + 0.6);
  },
  swing(speed) {
    if (!hum) return;
    const t = ctx.currentTime, s = Math.min(speed, 8);
    hum.o1.frequency.setTargetAtTime(88 + s * 14, t, 0.05); hum.o2.frequency.setTargetAtTime(90.5 + s * 16, t, 0.05);
    hum.f.frequency.setTargetAtTime(380 + s * 260, t, 0.05);
  },
  knock(v) {
    if (!on || ctx.currentTime - lastKnock < 0.04) return; lastKnock = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
    o.frequency.setValueAtTime(90 + Math.random() * 60, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.2);
    o.connect(g).connect(master._in); env(g, 0.003, 0.5 * v, 0.22); o.start(); o.stop(ctx.currentTime + 0.3);
  },
  boom() {
    if (!on) return; const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(2); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1200, t); lp.frequency.exponentialRampToValueAtTime(60, t + 1.2);
    const g = ctx.createGain(); n.connect(lp).connect(g).connect(master._in); env(g, 0.01, 1.2, 1.3); n.start(); n.stop(t + 1.5);
  },
  jump(dur) {
    if (!on) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(320, t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(30, t + dur);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const g = ctx.createGain(); o.connect(f).connect(g).connect(master._in); env(g, dur * 0.25, 0.35, dur * 0.75); o.start(); o.stop(t + dur + 0.1);
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(dur + 0.2); const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2400; hp.Q.value = 0.7;
    const g2 = ctx.createGain(); n.connect(hp).connect(g2).connect(master._in); env(g2, dur * 0.3, 0.4, dur * 0.7); n.start();
  },
};
