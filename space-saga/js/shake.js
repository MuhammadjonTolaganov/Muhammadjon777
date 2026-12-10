// Turns physical movement into forces: dragging/shaking the browser window on desktop,
// and device motion (tilt = gravity, jolts = impulses) on phones.
import * as THREE from 'three';

const isIOS = /iP(hone|ad|od)/.test(navigator.platform) || (navigator.userAgent.includes('Mac') && 'ontouchend' in document);

export const Shake = {
  impulse: new THREE.Vector3(),
  gravity: new THREE.Vector3(),
  camera: { x: 0, y: 0, z: 0 },
  trauma: 0,
  _rumble: 0,
  _last: null,
  _t: 0,
  _motionOn: false,
  _gTarget: new THREE.Vector3(),

  init() {
    this._last = { x: window.screenX, y: window.screenY };
  },
  needsPermission() {
    return typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
  },
  async requestMotion() {
    try {
      if (this.needsPermission()) {
        const r = await DeviceMotionEvent.requestPermission();
        if (r !== 'granted') return false;
      }
      if (this._motionOn) return true;
      this._motionOn = true;
      addEventListener('devicemotion', (e) => this._onMotion(e));
      return true;
    } catch { return false; }
  },
  _onMotion(e) {
    const g = e.accelerationIncludingGravity, a = e.acceleration;
    const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    const rot = (x, y) => {
      const r = (-angle * Math.PI) / 180;
      return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
    };
    if (g && g.x != null) {
      const s = isIOS ? 1 : -1; // iOS reports gravity with the opposite sign
      const [gx, gy] = rot(g.x * s, g.y * s);
      this._gTarget.set(gx, gy, (g.z || 0) * s * 0.4).multiplyScalar(2.6);
    }
    if (a && a.x != null) {
      const [ax, ay] = rot(a.x, a.y);
      const mag = Math.hypot(ax, ay, a.z || 0);
      if (mag > 1.2) {
        this.impulse.x -= ax * 1.8; this.impulse.y -= ay * 1.8; this.impulse.z -= (a.z || 0) * 1.2;
        this.trauma = Math.min(1, this.trauma + mag * 0.015);
      }
    }
  },
  kick(v) { this.trauma = Math.min(1, this.trauma + v); },
  rumble(v) { this._rumble = Math.max(this._rumble, v); },

  update(dt) {
    this._t += dt;
    // desktop: the window itself moving is the shake
    const x = window.screenX, y = window.screenY;
    if (this._last) {
      const dx = x - this._last.x, dy = y - this._last.y;
      if (dx || dy) {
        const k = 0.9;
        this.impulse.x += -dx * k; this.impulse.y += dy * k; this.impulse.z += (Math.random() - 0.5) * Math.hypot(dx, dy) * 0.3;
        this.trauma = Math.min(1, this.trauma + Math.hypot(dx, dy) * 0.004);
      }
    }
    this._last = { x, y };
    this.gravity.lerp(this._gTarget, 1 - Math.pow(0.02, dt));
    this.trauma = Math.max(0, this.trauma - dt * 1.4);
    const s = this.trauma * this.trauma * 0.05 + this._rumble, t = this._t * 40;
    this.camera.x = s * Math.sin(t * 1.1 + 1.3) * 0.6;
    this.camera.y = s * Math.sin(t * 0.9 + 4.1) * 0.6;
    this.camera.z = s * Math.sin(t * 1.3 + 2.2);
    this._rumble = 0;
  },
  consume() { this.impulse.set(0, 0, 0); },
};
