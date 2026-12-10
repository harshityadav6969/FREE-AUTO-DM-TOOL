import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const IG = ['#4F5BD5', '#962FBF', '#D62976', '#FF3B2F', '#FF8A3D', '#FEDA75'].map((c) => new THREE.Color(c));

function gradientAt(t: number) {
  const x = Math.min(0.9999, Math.max(0, t)) * (IG.length - 1);
  const i = Math.floor(x);
  return IG[i].clone().lerp(IG[i + 1], x - i);
}

function starShape(outer: number, inner: number) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? outer : inner;
    const a = (k / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (k === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/** Drag-to-spin holiday tree woven from glowing Instagram-gradient ribbons. */
export default function HolidayTree({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 2.4, 11.5);
    camera.lookAt(0, 2.1, 0);

    scene.add(new THREE.HemisphereLight(0xffe6d0, 0x1a0820, 1.1));
    const key = new THREE.PointLight(0xffd2b8, 40, 30); key.position.set(4, 7, 6); scene.add(key);
    const rim = new THREE.PointLight(0xd62976, 30, 30); rim.position.set(-5, 3, -4); scene.add(rim);

    const tree = new THREE.Group();
    scene.add(tree);
    const H = 5.2, R = 2.2;

    // Ribbon spirals made of glowing points
    const dpr = renderer.getPixelRatio();
    const N = window.innerWidth < 768 ? 2600 : 5200;
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      const strand = k % 4;
      const t = Math.pow(Math.random(), 0.8);
      const y = t * H;
      const r = (1 - t) * R + 0.04;
      const a = t * Math.PI * 14 + (strand * Math.PI) / 2;
      const j = (Math.random() - 0.5) * 0.16 * (1 - t * 0.5);
      pos.set([Math.cos(a) * (r + j), y + (Math.random() - 0.5) * 0.08, Math.sin(a) * (r + j)], k * 3);
      const c = gradientAt(t * 0.9 + Math.random() * 0.1);
      col.set([c.r, c.g, c.b], k * 3);
      seed[k] = Math.random() * 6.28;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    pg.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { uTime: { value: 0 }, uPixel: { value: dpr } },
      vertexShader: `
        attribute float seed; varying vec3 vColor; varying float vTw; uniform float uTime; uniform float uPixel;
        void main(){ vColor = color; vTw = 0.55 + 0.45*sin(uTime*2.2 + seed*3.0);
          vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix*mv;
          gl_PointSize = (1.4 + 1.6*vTw) * uPixel * (14.0 / -mv.z); }`,
      fragmentShader: `
        varying vec3 vColor; varying float vTw;
        void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d);
          gl_FragColor = vec4(vColor*(0.8+vTw*0.6), pow(a,1.5)*vTw); }`,
    });
    tree.add(new THREE.Points(pg, pm));

    // Glass ornaments
    const orbGeo = new THREE.SphereGeometry(1, 32, 24);
    const orbs: THREE.Mesh[] = [];
    for (let k = 0; k < 26; k++) {
      const t = 0.06 + (k / 26) * 0.82;
      const a = k * 2.399;
      const r = (1 - t) * R + 0.12;
      const c = gradientAt(Math.random());
      const m = new THREE.Mesh(orbGeo, new THREE.MeshPhysicalMaterial({
        color: c, emissive: c, emissiveIntensity: 0.25, metalness: 0.3, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05,
      }));
      const s = 0.1 + Math.random() * 0.07;
      m.scale.setScalar(s);
      m.position.set(Math.cos(a) * r, t * H, Math.sin(a) * r);
      tree.add(m); orbs.push(m);
    }

    // Star
    const starGeo = new THREE.ExtrudeGeometry(starShape(0.42, 0.18), { depth: 0.14, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 3 });
    starGeo.center();
    const star = new THREE.Mesh(starGeo, new THREE.MeshStandardMaterial({ color: 0xfeda75, emissive: 0xffb347, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.25 }));
    star.position.y = H + 0.35;
    tree.add(star);
    const glowTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d')!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, 'rgba(255,220,150,0.9)'); gr.addColorStop(0.35, 'rgba(255,138,61,0.35)'); gr.addColorStop(1, 'rgba(255,59,47,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
    })();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.scale.setScalar(2.6); glow.position.y = H + 0.35;
    tree.add(glow);

    // Gifts
    const gifts = new THREE.Group();
    const giftDefs: [number, number, number, string, string][] = [
      [-1.9, 0.9, 0.55, '#D62976', '#FEDA75'], [1.7, 0.75, 0.8, '#962FBF', '#FFD2B8'],
      [-0.6, 0.55, 1.8, '#F4EFE8', '#FF3B2F'], [0.9, 0.6, 1.75, '#FF8A3D', '#4F5BD5'], [2.4, 0.5, -0.6, '#FF3B2F', '#F4EFE8'],
    ];
    for (const [x, s, z, body, ribbon] of giftDefs) {
      const g = new THREE.Group();
      const bm = new THREE.MeshStandardMaterial({ color: body, roughness: 0.55 });
      const rm = new THREE.MeshStandardMaterial({ color: ribbon, roughness: 0.3, metalness: 0.4 });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.9, s), bm));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 0.92, s * 0.16), rm));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, s * 0.92, s * 1.02), rm));
      const bow = new THREE.Mesh(new THREE.TorusGeometry(s * 0.16, s * 0.05, 8, 20), rm);
      bow.position.y = s * 0.5; bow.rotation.y = Math.PI / 4; g.add(bow);
      g.position.set(x, s * 0.45 - 0.05, z);
      g.rotation.y = Math.random() * 1.2;
      gifts.add(g);
    }
    tree.add(gifts);

    // Floor glow
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.35, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.04;
    tree.add(floor);

    // Snow
    const S = 900;
    const sp = new Float32Array(S * 3);
    for (let k = 0; k < S; k++) sp.set([(Math.random() - 0.5) * 16, Math.random() * 10 - 1, (Math.random() - 0.5) * 10], k * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff4ea, size: 0.05, transparent: true, opacity: 0.8, depthWrite: false }));
    scene.add(snow);

    // Drag to spin
    let rotY = 0.3, vel = 0.004, dragging = false, lastX = 0;
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; };
    const move = (e: PointerEvent) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.0035; rotY += vel; };
    const up = () => { dragging = false; el.style.cursor = 'grab'; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.style.cursor = 'grab';
    el.style.touchAction = 'pan-y';

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.position.z = w / h < 0.9 ? 15 : 11.5;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 });
    io.observe(el);

    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) { clock.getDelta(); return; }
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (!dragging) { vel += (0.004 - vel) * 0.03; rotY += reduced ? 0 : vel; }
      tree.rotation.y = rotY;
      pm.uniforms.uTime.value = t;
      star.rotation.y = -rotY + t * 0.8;
      glow.scale.setScalar(2.4 + Math.sin(t * 2) * 0.25);
      orbs.forEach((o, k) => { o.position.y += Math.sin(t * 1.5 + k) * 0.0008; });
      const a = sg.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < S; k++) {
        let y = a.getY(k) - dt * (0.35 + (k % 7) * 0.05);
        if (y < -1) y = 9;
        a.setY(k, y);
        a.setX(k, a.getX(k) + Math.sin(t + k) * 0.002);
      }
      a.needsUpdate = true;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
      });
      glowTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={className} />;
}
