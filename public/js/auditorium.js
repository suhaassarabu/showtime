// Three.js auditorium. Knows nothing about booking: it draws seats, moves the camera
// and reports clicks/hovers through callbacks.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SX = 0.64, SZ = 1.15, RISE = 0.32, AISLE = 1.0, FRONT = 4.5;
const COL = { standard: 0x5d626b, premium: 0xa4832f, recliner: 0x74508a, booked: 0x1d1d20, selected: 0xe5453b, recommended: 0x3fb98b };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function seatGeometry() {
  const parts = [];
  const g = (w, h, d, x, y, z, rx = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rx) b.rotateX(rx); b.translate(x, y, z); parts.push(b); };
  g(0.5, 0.14, 0.5, 0, 0.42, 0);        // cushion
  g(0.5, 0.62, 0.11, 0, 0.78, 0.27, 0.12); // backrest, leaning back (+z)
  g(0.12, 0.36, 0.4, 0, 0.18, 0.02);    // pedestal
  g(0.07, 0.07, 0.42, -0.285, 0.64, 0); // armrests
  g(0.07, 0.07, 0.42, 0.285, 0.64, 0);
  return mergeGeometries(parts);
}

export class Auditorium {
  constructor(container, { onSeatClick, onHover, onModeChange } = {}) {
    this.el = container; this.cb = { onSeatClick, onHover, onModeChange };
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); // throws if no WebGL
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute('aria-label', '3D auditorium. Click a seat to select it.');
    container.appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050505);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.08;
    this.ray = new THREE.Raycaster(); this.mouse = new THREE.Vector2();
    this.disposables = []; this.state = { selected: new Set(), recommended: new Set() };
    this.hover = null; this.rowFocus = -1; this.mode = 'overview'; this.tw = null; this.current = null;
    this.clock = new THREE.Clock();
    this._bind(); this._resize();
    this.ro = new ResizeObserver(() => this._resize()); this.ro.observe(container);
    this._loop = this._loop.bind(this); this.raf = requestAnimationFrame(this._loop);
  }

  load(screen, seats, movie) {
    this.screen = screen; this.seats = seats; this.byId = new Map(seats.map((s) => [s.id, s]));
    const rows = screen.rows, maxSeats = Math.max(...rows.map((r) => r.seats));
    const W = this.W = maxSeats * SX + screen.aisleAfter.length * AISLE;
    const D = FRONT + rows.length * SZ + 2.5, Hc = 8 + rows.length * RISE * 0.6;
    this.D = D;
    this.rowPos = rows.map((r, i) => ({ z: FRONT + i * SZ, y: i * RISE }));
    const std = (c, r = 0.9) => this._mat(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 }));
    const add = (geo, mat, x, y, z) => { this.disposables.push(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); this.scene.add(m); return m; };

    // Room shell
    add(new THREE.PlaneGeometry(W + 6, D).rotateX(-Math.PI / 2), std(0x121214), 0, -0.01, D / 2);
    add(new THREE.PlaneGeometry(W + 6, D).rotateX(Math.PI / 2), std(0x0a0a0b), 0, Hc, D / 2);
    const wallMat = std(0x101012);
    [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.2, Hc, D), wallMat, s * (W / 2 + 1.8), Hc / 2, D / 2));
    add(new THREE.BoxGeometry(W + 4, Hc, 0.2), wallMat, 0, Hc / 2, D);
    add(new THREE.BoxGeometry(W + 4, Hc, 0.2), std(0x070707), 0, Hc / 2, -0.8);
    // Raked steps
    const stepMat = std(0x17151a, 1);
    rows.forEach((r, i) => { const h = this.rowPos[i].y + 0.2; add(new THREE.BoxGeometry(W + 3.2, h, SZ), stepMat, 0, this.rowPos[i].y - h / 2, this.rowPos[i].z); });
    // Aisle lights (floor strips)
    const strip = this._mat(new THREE.MeshBasicMaterial({ color: 0x6a3b16 }));
    rows.forEach((r, i) => { let x = -(r.seats * SX + screen.aisleAfter.filter((a) => a < r.seats).length * AISLE) / 2; screen.aisleAfter.forEach((a) => { if (a < r.seats) add(new THREE.BoxGeometry(0.04, 0.03, 0.2), strip, x + a * SX + AISLE / 2 - 0.0, this.rowPos[i].y + 0.02, this.rowPos[i].z - SZ / 2 + 0.15); }); });
    // Side acoustic panels (instanced)
    const pg = new THREE.BoxGeometry(0.12, Hc * 0.55, 0.45); this.disposables.push(pg);
    const n = Math.floor(D / 1.2), panels = new THREE.InstancedMesh(pg, std(0x3a1613, 1), n * 2), mt = new THREE.Matrix4();
    for (let i = 0; i < n; i++) [-1, 1].forEach((s, k) => { mt.setPosition(s * (W / 2 + 1.64), Hc * 0.42, 1 + i * 1.2); panels.setMatrixAt(i * 2 + k, mt); });
    this.scene.add(panels);
    // Ceiling light strips and exit signs
    const lamp = this._mat(new THREE.MeshBasicMaterial({ color: 0x3a2f22 }));
    [-W / 3, 0, W / 3].forEach((x) => add(new THREE.BoxGeometry(0.15, 0.05, D * 0.8), lamp, x, Hc - 0.03, D / 2));
    const exit = this._mat(new THREE.MeshBasicMaterial({ color: 0x2fae6b }));
    [-1, 1].forEach((s) => add(new THREE.BoxGeometry(0.5, 0.18, 0.04), exit, s * (W / 2 + 1.0), 2.6, D - 0.1));

    // Screen
    const Ws = W * 0.94, Hs = Math.min(Ws * 0.42, 5.6), yS = 1.7 + Hs / 2;
    this.screenCenter = new THREE.Vector3(0, yS, 0);
    add(new THREE.BoxGeometry(Ws + 0.5, Hs + 0.5, 0.2), std(0x030303), 0, yS, -0.15);
    add(new THREE.BoxGeometry(Ws + 1.6, 0.35, 1.6), std(0x1b1b1e), 0, 0.175, 0.5);
    const tex = this._screenTexture(movie, screen); this.disposables.push(tex);
    add(new THREE.PlaneGeometry(Ws, Hs), this._mat(new THREE.MeshBasicMaterial({ map: tex })), 0, yS, 0);

    // Lights
    this.scene.add(new THREE.AmbientLight(0x8a8a95, 1.1));
    this.scene.add(new THREE.HemisphereLight(0xaaaacc, 0x201510, 0.7));
    const warm = new THREE.PointLight(0xffc890, 55, 40); warm.position.set(0, Hc - 1, D * 0.55); this.scene.add(warm);
    const glow = new THREE.PointLight(0xb8c4ff, 90, 40); glow.position.set(0, yS, 3); this.scene.add(glow);
    this.scene.fog = new THREE.Fog(0x050505, 25, 60);

    // Seats: one instanced mesh, coloured per instance
    const geo = seatGeometry(); this.disposables.push(geo);
    this.mesh = new THREE.InstancedMesh(geo, std(0xffffff, 0.8), seats.length);
    this.idx = new Map(); this.pos = new Map();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    seats.forEach((s, i) => {
      const row = rows[s.rowIndex], aisles = screen.aisleAfter.filter((a) => a < row.seats);
      const rw = row.seats * SX + aisles.length * AISLE;
      const x = -rw / 2 + (s.number - 0.5) * SX + aisles.filter((a) => a < s.number).length * AISLE;
      const rp = this.rowPos[s.rowIndex];
      p.set(x, rp.y, rp.z); const k = s.category === 'recliner' ? 1.12 : 1; sc.set(k, k, k);
      m.compose(p, q, sc); this.mesh.setMatrixAt(i, m);
      this.idx.set(s.id, i); this.pos.set(s.id, p.clone());
    });
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(seats.length * 3), 3);
    this.scene.add(this.mesh); this.refresh();
    this.overview(true);
    requestAnimationFrame(() => this._resize());
  }

  _mat(m) { this.disposables.push(m); return m; }
  _screenTexture(movie, screen) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 430; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 1024, 430); g.addColorStop(0, movie?.colorA || '#555'); g.addColorStop(1, movie?.colorB || '#111');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 430);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 1024, 430);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 64px Georgia, serif'; x.fillText(movie?.title || 'ShowTime', 512, 215, 940);
    x.font = '500 24px sans-serif'; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText(`${screen.name} · ${screen.format} · simulated screen`, 512, 270);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ---- seat colours -------------------------------------------------------
  setState({ selected, recommended }) { this.state = { selected: new Set(selected), recommended: new Set(recommended) }; this.refresh(); }
  setRow(i) { this.rowFocus = i; this.refresh(); }
  refresh() {
    if (!this.mesh) return;
    const c = new THREE.Color();
    this.seats.forEach((s, i) => {
      c.setHex(s.status === 'booked' ? COL.booked : this.state.selected.has(s.id) ? COL.selected : this.state.recommended.has(s.id) ? COL.recommended : COL[s.category]);
      if (s.status !== 'booked' && s.rowIndex === this.rowFocus) c.lerp(new THREE.Color(0xffffff), 0.3);
      if (this.hover === s.id && s.status !== 'booked') c.lerp(new THREE.Color(0xffffff), 0.35);
      this.mesh.setColorAt(i, c);
    });
    this.mesh.instanceColor.needsUpdate = true;
  }

  // ---- camera -------------------------------------------------------------
  overview(instant) {
    this.rowFocus = -1; this.current = null; this.refresh();
    // Default view: close to the seats, screen centred, so the first thing seen is the auditorium.
    this._fly(new THREE.Vector3(0, 4.6 + this.rowPos.length * 0.3, this.D * 0.88), new THREE.Vector3(0, 2.2, this.D * 0.3), 56, 'overview', instant);
  }
  focusRow(i) {
    this.rowFocus = i; this.current = null; this.refresh();
    const r = this.rowPos[i];
    this._fly(new THREE.Vector3(0, r.y + 2.3, r.z + 3.4), new THREE.Vector3(0, r.y + 0.6, r.z - 1), 55, 'row');
  }
  viewSeat(id) {
    const p = this.pos.get(id); if (!p) return;
    this.current = id; this.rowFocus = this.byId.get(id).rowIndex; this.refresh();
    const eye = new THREE.Vector3(p.x, p.y + 1.02, p.z + 0.12);
    const dir = this.screenCenter.clone().sub(eye).normalize();
    this._fly(eye, eye.clone().add(dir.multiplyScalar(0.1)), 62, 'seat');
  }
  // Neighbouring seat for keyboard / d-pad movement.
  neighbor(id, dir) {
    const s = this.byId.get(id); if (!s) return null;
    if (dir === 'left' || dir === 'right') return this.seats.find((x) => x.rowIndex === s.rowIndex && x.number === s.number + (dir === 'left' ? -1 : 1))?.id || null;
    const ri = s.rowIndex + (dir === 'forward' ? -1 : 1); if (ri < 0 || ri >= this.screen.rows.length) return null;
    const px = this.pos.get(id).x; let best = null, bd = 1e9;
    this.seats.forEach((x) => { if (x.rowIndex === ri) { const d = Math.abs(this.pos.get(x.id).x - px); if (d < bd) { bd = d; best = x.id; } } });
    return best;
  }
  _fly(pos, target, fov, mode, instant) {
    this.mode = mode; this.cb.onModeChange?.(mode);
    this.controls.enabled = false;
    if (instant) { this.camera.position.copy(pos); this.controls.target.copy(target); this.camera.fov = fov; this.camera.updateProjectionMatrix(); this._configure(); return; }
    this.tw = { t: 0, dur: mode === 'seat' ? 1.3 : 1.0, p0: this.camera.position.clone(), p1: pos, t0: this.controls.target.clone(), t1: target, f0: this.camera.fov, f1: fov };
  }
  _configure() {
    const c = this.controls; c.enabled = true;
    c.minAzimuthAngle = -Infinity; c.maxAzimuthAngle = Infinity;
    if (this.mode === 'seat') {
      const off = this.camera.position.clone().sub(c.target), az = Math.atan2(off.x, off.z);
      c.enableZoom = false; c.enablePan = false; c.rotateSpeed = -0.35;
      c.minDistance = 0.05; c.maxDistance = 0.5; c.minPolarAngle = 0.8; c.maxPolarAngle = 2.5;
      c.minAzimuthAngle = az - 0.9; c.maxAzimuthAngle = az + 0.9;
    } else {
      c.enableZoom = true; c.enablePan = false; c.rotateSpeed = 0.7;
      c.minDistance = 2; c.maxDistance = 40; c.minPolarAngle = 0.2; c.maxPolarAngle = Math.PI / 2.05;
    }
    c.update();
  }

  // ---- input --------------------------------------------------------------
  _bind() {
    const el = this.renderer.domElement; let down = null;
    this._pd = (e) => { down = { x: e.clientX, y: e.clientY }; };
    this._pu = (e) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) { const id = this._pick(e); if (id) this.cb.onSeatClick?.(this.byId.get(id)); } down = null; };
    this._pm = (e) => {
      if (e.pointerType === 'touch' || this._mv) return; this._mv = true;
      requestAnimationFrame(() => { this._mv = false; const id = this._pick(e); if (id !== this.hover) { this.hover = id; this.refresh(); el.style.cursor = id ? 'pointer' : 'grab'; } this.cb.onHover?.(id ? this.byId.get(id) : null, e.clientX, e.clientY); });
    };
    this._pl = () => { if (this.hover) { this.hover = null; this.refresh(); this.cb.onHover?.(null); } };
    el.addEventListener('pointerdown', this._pd); el.addEventListener('pointerup', this._pu);
    el.addEventListener('pointermove', this._pm); el.addEventListener('pointerleave', this._pl);
  }
  _pick(e) {
    if (!this.mesh) return null;
    const r = this.renderer.domElement.getBoundingClientRect();
    this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.mouse, this.camera);
    const hit = this.ray.intersectObject(this.mesh)[0];
    return hit ? this.seats[hit.instanceId].id : null;
  }
  _resize() {
    const w = this.el.clientWidth || 600, h = this.el.clientHeight || 400;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  _loop() {
    this.raf = requestAnimationFrame(this._loop);
    try { this._frame(); } catch (e) { console.error('3D render error:', e); cancelAnimationFrame(this.raf); this.cb.onError?.(e); }
  }
  _frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.tw) {
      const t = this.tw; t.t += dt / t.dur; const k = ease(Math.min(t.t, 1));
      this.camera.position.lerpVectors(t.p0, t.p1, k); this.controls.target.lerpVectors(t.t0, t.t1, k);
      this.camera.fov = t.f0 + (t.f1 - t.f0) * k; this.camera.updateProjectionMatrix(); this.camera.lookAt(this.controls.target);
      if (t.t >= 1) { this.tw = null; this._configure(); }
    } else this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (this.mesh && !this.ready) { this.ready = true; this.cb.onReady?.(); }
  }
  dispose() {
    cancelAnimationFrame(this.raf); this.ro.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this._pd); el.removeEventListener('pointerup', this._pu);
    el.removeEventListener('pointermove', this._pm); el.removeEventListener('pointerleave', this._pl);
    this.controls.dispose(); this.disposables.forEach((d) => d.dispose()); this.mesh?.dispose();
    this.renderer.dispose(); el.remove();
  }
}
