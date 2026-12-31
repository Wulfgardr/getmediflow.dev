import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { targa } from './carte.js';

export const LARGA = 10;
const PASSI = 30;
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

function rigatura(w, h, base, forza, lungo) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  const d = x.createImageData(w, h);
  let seme = 7;
  const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < h; r++) {
    let v = caso();
    for (let q = 0; q < w; q++) {
      if (caso() < 1 / lungo) v = caso();
      const k = Math.max(
        0,
        Math.min(255, base + (v - 0.5) * forza + (caso() - 0.5) * forza * 0.25),
      );
      const i = (r * w + q) * 4;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = k;
      d.data[i + 3] = 255;
    }
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function studio(renderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0.32, 0.345, 0.38);
  const pannello = (w, h, x, y, z, r, g, b) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(r, g, b),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  pannello(9, 3.2, -4, 11, 5, 2.1, 2.2, 2.4);
  pannello(1.6, 12, -13, 1, 4, 3.4, 3.5, 3.7);
  pannello(3.2, 9, 12, 3, 3, 1.0, 1.4, 2.9);
  pannello(14, 2, 0, -12, 5, 0.02, 0.025, 0.03);
  pannello(5, 5, 3, 2, 15, 1.5, 1.55, 1.6);
  pannello(20, 3, 0, 4, -14, 0.03, 0.035, 0.045);
  const p = new THREE.PMREMGenerator(renderer);
  const fuori = p.fromScene(s, 0.025);
  p.dispose();
  s.traverse((o) => o.isMesh && (o.geometry.dispose(), o.material.dispose()));
  return fuori;
}

export function creaVassoio(alto, acciaio, scuro = acciaio) {
  const g = new THREE.Group();
  const metti = (w, h, d, x, y, z, r = 0.07, m = acciaio) => {
    const o = new THREE.Mesh(
      new RoundedBoxGeometry(
        w,
        h,
        d,
        4,
        Math.min(r, w / 2.01, h / 2.01, d / 2.01),
      ),
      m,
    );
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const bordo = 0.46;
  metti(LARGA + 0.9, alto + 1.0, 0.16, 0, -alto / 2, -0.42, 0.07);
  for (const l of [-1, 1]) {
    metti(
      0.16,
      alto + 1.02,
      1.1,
      l * (LARGA / 2 + bordo),
      -alto / 2,
      0.02,
      0.07,
    );
    metti(
      0.34,
      alto + 1.02,
      0.12,
      l * (LARGA / 2 + bordo - 0.1),
      -alto / 2,
      0.53,
      0.055,
    );
  }
  metti(LARGA + 1.08, 0.16, 1.1, 0, 0.5, 0.02, 0.07);
  metti(LARGA + 1.08, 0.16, 1.1, 0, -alto - 0.5, 0.02, 0.07);
  metti(LARGA + 1.08, 1.12, 0.2, 0, -alto - 1.08, 0.47, 0.07);
  const cornice = (w, h, x, y) => metti(w, h, 0.09, x, y, 0.6, 0.04, scuro);
  cornice(5.3, 0.08, -2.35, -alto - 0.68);
  cornice(5.3, 0.08, -2.35, -alto - 1.48);
  cornice(0.08, 0.88, -5, -alto - 1.08);
  cornice(0.08, 0.88, 0.3, -alto - 1.08);
  for (const x of [1.1, 4.9]) {
    const vite = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 0.09, 40),
      scuro,
    );
    vite.rotation.x = Math.PI / 2;
    vite.position.set(x, -alto - 1.08, 0.6);
    vite.castShadow = vite.receiveShadow = true;
    const taglio = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.026, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x1b2028 }),
    );
    taglio.position.set(x, -alto - 1.08, 0.645);
    taglio.rotation.z = x;
    g.add(vite, taglio);
  }
  return g;
}

export class Schedario {
  constructor(tela, contesto, alto, fine) {
    this.tela = tela;
    this.alto = alto;
    this.renderer = new THREE.WebGLRenderer({
      canvas: tela,
      context: contesto,
      antialias: true,
      alpha: true,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.scena = new THREE.Scene();
    this.ambiente = studio(this.renderer);
    this.scena.environment = this.ambiente.texture;
    this.scena.environmentIntensity = 0.62;
    this.camera = new THREE.PerspectiveCamera(22, 1, 1, 200);

    const riga = rigatura(512, 512, 118, 90, 160);
    riga.repeat.set(0.12, 0.35);
    const acciaio = new THREE.MeshPhysicalMaterial({
      color: 0x5d626a,
      envMapIntensity: 1.7,
      metalness: 1,
      roughness: 0.6,
      roughnessMap: riga,
      bumpMap: riga,
      bumpScale: 0.25,
      anisotropy: 0.6,
      anisotropyRotation: 0,
    });
    this.acciaio = acciaio;
    this.gruppo = new THREE.Group();
    this.scena.add(this.gruppo);
    this.lucido = new THREE.MeshPhysicalMaterial({
      color: 0x8f99a6,
      metalness: 1,
      roughness: 0.24,
    });
    this.vassoio = creaVassoio(alto, acciaio, this.lucido);
    this.gruppo.add(this.vassoio);
    this.targa = document.createElement('canvas');
    this.targa.width = 1040;
    this.targa.height = 160;
    this.targaTex = new THREE.CanvasTexture(this.targa);
    this.targaTex.colorSpace = THREE.SRGBColorSpace;
    this.targaTex.anisotropy = 16;
    const cartiglio = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 0.8),
      new THREE.MeshPhysicalMaterial({
        map: this.targaTex,
        roughness: 0.6,
        clearcoat: 0.4,
        clearcoatRoughness: 0.12,
      }),
    );
    cartiglio.position.set(-2.35, -alto - 1.08, 0.585);
    cartiglio.receiveShadow = true;
    this.gruppo.add(cartiglio);

    const muro = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 120),
      new THREE.ShadowMaterial({ color: 0x0c1730, opacity: 0.24 }),
    );
    muro.position.z = -0.52;
    muro.receiveShadow = true;
    this.scena.add(muro);

    const sole = new THREE.DirectionalLight(0xffffff, 2.9);
    sole.position.set(-6, 2.5, 22);
    sole.target.position.set(0, -alto / 2, 0);
    sole.castShadow = true;
    sole.shadow.mapSize.set(fine ? 4096 : 2048, fine ? 4096 : 2048);
    Object.assign(sole.shadow.camera, {
      left: -17,
      right: 17,
      top: 17,
      bottom: -14,
      near: 1,
      far: 60,
    });
    sole.shadow.radius = 5;
    sole.shadow.bias = -0.0004;
    sole.shadow.normalBias = 0.018;
    this.scena.add(sole, sole.target);

    const riempi = new THREE.DirectionalLight(0xffffff, 1.25);
    riempi.position.set(4, -14, 7);
    riempi.target = sole.target;
    this.scena.add(riempi);

    this.schede = [];
    this.aperta = 0;
    this.leva = 2.05;
    this.posa = { giro: -0.42, alza: -0.36, rolla: -0.12 };
    this.dopo = () => {};
    this.vivo = false;
  }

  materiali(tex, dietro) {
    const carta = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.85,
      metalness: 0,
      specularIntensity: 0.25,
      alphaTest: 0.5,
      side: THREE.FrontSide,
      shadowSide: THREE.DoubleSide,
    });
    const retro = new THREE.MeshPhysicalMaterial({
      map: dietro,
      emissive: 0xffffff,
      emissiveMap: dietro,
      emissiveIntensity: 0.3,
      roughness: 0.7,
      specularIntensity: 0.5,
      alphaTest: 0.5,
      side: THREE.BackSide,
    });
    return [carta, retro];
  }

  scriviTarga(testo) {
    targa(this.targa, testo);
    this.targaTex.needsUpdate = true;
  }

  mazzo(tele, dorsi, passo, altoScheda, base = -0.3) {
    for (const s of this.schede) {
      this.gruppo.remove(s.oggetto);
      s.tex.dispose();
      s.dietro.dispose();
      s.geo.dispose();
      s.mat.forEach((m) => m.dispose());
    }
    this.passo = passo;
    this.altoScheda = altoScheda;
    const n = tele.length;
    const dz = Math.min(0.085, 0.62 / n);
    this.schede = tele.map((tela, i) => {
      const geo = new THREE.PlaneGeometry(LARGA, altoScheda, 1, PASSI);
      geo.attributes.position.setUsage(THREE.DynamicDrawUsage);
      geo.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(),
        altoScheda + LARGA,
      );
      const tex = new THREE.CanvasTexture(tela);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 16;
      const dietro = new THREE.CanvasTexture(dorsi[i]);
      dietro.colorSpace = THREE.SRGBColorSpace;
      dietro.anisotropy = 16;
      dietro.flipY = false;
      const mat = this.materiali(tex, dietro);
      const oggetto = new THREE.Group();
      mat.forEach((m) => {
        const o = new THREE.Mesh(geo, m);
        o.frustumCulled = false;
        o.castShadow = m.side === THREE.FrontSide;
        o.receiveShadow = true;
        oggetto.add(o);
      });
      oggetto.position.set(0, -i * passo, base + (n - i) * dz);
      const perno = new THREE.Mesh(
        new THREE.CylinderGeometry(dz * 0.42, dz * 0.42, LARGA + 0.42, 16),
        this.lucido,
      );
      perno.rotation.z = Math.PI / 2;
      perno.castShadow = perno.receiveShadow = true;
      oggetto.add(perno);
      this.gruppo.add(oggetto);
      return {
        oggetto,
        geo,
        tex,
        dietro,
        mat,
        a: 0,
        va: 0,
        meta: 0,
        x: 0,
        vx: 0,
        mx: 0,
        ritardo: 0,
      };
    });
    this.schede.forEach((s) => this.piega(s));
  }

  aggiorna(i) {
    this.schede[i].tex.needsUpdate = this.schede[i].dietro.needsUpdate = true;
    this.sveglia();
  }

  piega(s) {
    const p = s.geo.attributes.position;
    const n = s.geo.attributes.normal;
    const h = this.altoScheda / PASSI;
    const cade = Math.sin(Math.min(s.a, Math.PI)) * 0.55;
    const lag = Math.max(-0.9, Math.min(0.9, -s.va * 0.11));
    let y = 0;
    let z = 0;
    for (let r = 0; r <= PASSI; r++) {
      const t = r / PASSI;
      const a =
        s.a +
        (cade * (s.a > 1.35 ? 1 : 0.35) + lag) * (t * t * 0.9 + t * 0.1) -
        cade * 0.18;
      if (r) {
        y -= Math.cos(a) * h;
        z += Math.sin(a) * h;
      }
      for (let c = 0; c < 2; c++) {
        const k = r * 2 + c;
        p.setXYZ(k, (c - 0.5) * LARGA, y, z);
        n.setXYZ(k, 0, Math.sin(a), Math.cos(a));
      }
    }
    p.needsUpdate = n.needsUpdate = true;
    s.oggetto.position.x = s.x;
  }

  riposo(i) {
    const n = this.aperta;
    return this.leva - i * Math.min(0.08, (this.leva - 1.74) / Math.max(1, n));
  }

  apri(i, subito) {
    const prima = this.aperta;
    this.aperta = i;
    this.schede.forEach((s, k) => {
      s.meta = k < i ? this.riposo(k) : 0;
      s.ritardo =
        i > prima
          ? Math.max(0, k - prima) * 0.055
          : Math.max(0, prima - 1 - k) * 0.055;
      if (subito) {
        s.a = s.meta;
        s.va = 0;
        s.ritardo = 0;
      }
    });
    this.sveglia();
  }

  sagoma() {
    const p = [];
    const giu = -this.alto - 1.66;
    for (const x of [-5.55, 5.55])
      for (const y of [0.6, giu])
        for (const z of [-0.5, 0.66]) p.push([x, y, z]);
    p.push([5.9, giu - 0.2, -0.52], [-5.2, giu - 0.2, -0.52]);
    const h = this.altoScheda / PASSI;
    const cade = Math.sin(this.leva) * 0.55;
    let y = 0;
    let z = 0.46;
    for (let r = 1; r <= PASSI; r++) {
      const t = r / PASSI;
      const a = this.leva + cade * (t * t * 0.9 + t * 0.1) - cade * 0.18;
      y -= Math.cos(a) * h;
      z += Math.sin(a) * h;
      if (r % 6 === 0)
        for (const l of [-LARGA / 2, LARGA / 2]) p.push([l, y, z]);
    }
    return p.map((q) => new THREE.Vector3(...q));
  }

  misura(W, H) {
    this.W = W;
    this.H = H;
    this.renderer.setPixelRatio(
      Math.min(3, Math.max(2, devicePixelRatio || 1)),
    );
    this.renderer.setSize(W, H, false);
    const { giro, alza, rolla } = this.posa;
    const cam = this.camera;
    const punti = this.sagoma();
    const c = new THREE.Vector3(0, -this.alto / 2, 0);
    const dir = new THREE.Vector3(
      Math.sin(giro) * Math.cos(alza),
      Math.sin(alza),
      Math.cos(giro) * Math.cos(alza),
    );
    const v = new THREE.Vector3();
    cam.aspect = W / H;
    cam.up.set(Math.sin(rolla), Math.cos(rolla), 0);
    const limiti = (d) => {
      cam.clearViewOffset();
      cam.position.copy(c).addScaledVector(dir, d);
      cam.lookAt(c);
      cam.updateMatrixWorld();
      const b = [1e9, 1e9, -1e9, -1e9];
      for (const p of punti) {
        v.copy(p).project(cam);
        b[0] = Math.min(b[0], (v.x * 0.5 + 0.5) * W);
        b[1] = Math.min(b[1], (0.5 - v.y * 0.5) * H);
        b[2] = Math.max(b[2], (v.x * 0.5 + 0.5) * W);
        b[3] = Math.max(b[3], (0.5 - v.y * 0.5) * H);
      }
      return b;
    };
    const m = Math.max(10, Math.min(W, H) * 0.03);
    let lo = 18;
    let hi = 180;
    for (let k = 0; k < 26; k++) {
      const d = (lo + hi) / 2;
      const b = limiti(d);
      if (b[2] - b[0] > W - m * 2 || b[3] - b[1] > H - m * 2) lo = d;
      else hi = d;
    }
    const b = limiti(hi);
    cam.setViewOffset(W, H, (b[0] + b[2] - W) / 2, (b[1] + b[3] - H) / 2, W, H);
    cam.updateMatrixWorld();
    this.sveglia();
  }

  sveglia() {
    if (this.vivo || this.finito || !this.W) return;
    this.vivo = true;
    let prima = 0;
    const giro = (ora) => {
      const dt = Math.min(0.034, prima ? (ora - prima) / 1000 : 0.016);
      prima = ora;
      const fermo = this.passo_(dt);
      this.renderer.render(this.scena, this.camera);
      this.dopo();
      this.vivo = !fermo;
      if (!fermo) this.rif = requestAnimationFrame(giro);
    };
    this.rif = requestAnimationFrame(giro);
  }

  colpisci(x, y) {
    this.raggio ??= new THREE.Raycaster();
    this.raggio.setFromCamera(
      new THREE.Vector2((x / this.W) * 2 - 1, 1 - (y / this.H) * 2),
      this.camera,
    );
    const mesh = this.schede.flatMap((s) =>
      s.oggetto.children.filter((o) => o.geometry === s.geo),
    );
    const primo = this.raggio.intersectObjects(mesh, false)[0];
    return primo
      ? this.schede.findIndex((s) => s.oggetto === primo.object.parent)
      : -1;
  }

  distruggi() {
    this.finito = true;
    cancelAnimationFrame(this.rif);
    this.scena.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        for (const t of ['map', 'emissiveMap', 'bumpMap', 'roughnessMap'])
          m[t]?.dispose();
        m.dispose();
      }
    });
    this.scena.traverse((o) => o.isLight && o.dispose());
    this.ambiente.dispose();
    this.renderer.dispose();
    if (!this.renderer.getContext().isContextLost())
      this.renderer.forceContextLoss();
  }

  passo_(dt) {
    let fermo = true;
    const salta = quieto.matches;
    for (const s of this.schede) {
      if (salta) {
        s.a = s.meta;
        s.x = s.mx;
        s.va = s.vx = 0;
        this.piega(s);
        continue;
      }
      if (s.ritardo > 0) {
        s.ritardo -= dt;
        fermo = false;
        continue;
      }
      for (let k = 0; k < 2; k++) {
        const h = dt / 2;
        s.va += ((s.meta - s.a) * 62 - s.va * 13.2) * h;
        s.a += s.va * h;
        if (s.a < 0) {
          s.a = 0;
          s.va *= -0.12;
        }
        s.vx += ((s.mx - s.x) * 90 - s.vx * 18) * h;
        s.x += s.vx * h;
      }
      if (
        Math.abs(s.meta - s.a) +
          Math.abs(s.va) +
          Math.abs(s.mx - s.x) +
          Math.abs(s.vx) >
        0.0015
      )
        fermo = false;
      else {
        s.a = s.meta;
        s.x = s.mx;
        s.va = s.vx = 0;
      }
      this.piega(s);
    }
    return fermo;
  }
}
