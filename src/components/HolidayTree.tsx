import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Tiers of the tree: base height, height and bottom radius. */
const TIERS = [
  { y0: 0.55, h: 1.9, r: 2.35 },
  { y0: 1.5, h: 1.75, r: 1.95 },
  { y0: 2.35, h: 1.55, r: 1.55 },
  { y0: 3.1, h: 1.35, r: 1.15 },
  { y0: 3.75, h: 1.2, r: 0.75 },
];
const TOP = TIERS[TIERS.length - 1].y0 + TIERS[TIERS.length - 1].h;

function radiusAt(y: number) {
  let best = 0;
  for (const t of TIERS) if (y >= t.y0 && y <= t.y0 + t.h) best = Math.max(best, t.r * (1 - (y - t.y0) / t.h));
  return best;
}

function starShape(outer: number, inner: number) {
  const s = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? outer : inner;
    const a = (k / 10) * Math.PI * 2 + Math.PI / 2;
    if (k === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return s;
}

function glowTexture(inner: string, mid: string) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(0.3, mid); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Classic low-poly Christmas tree: glossy baubles, fairy lights, gifts. Drag to spin. */
export default function HolidayTree({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !small;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    const target = new THREE.Vector3(0, 2.25, 0);

    scene.add(new THREE.HemisphereLight(0xfff1e0, 0x1a0505, 0.35));
    const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
    sun.position.set(4, 9, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -2;
    sun.shadow.radius = 6; sun.shadow.bias = -0.0008;
    scene.add(sun);
    const warm = new THREE.PointLight(0xffb36b, 14, 12); warm.position.set(0, 1.5, 3); scene.add(warm);
    const rimL = new THREE.PointLight(0xff4d4d, 10, 14); rimL.position.set(-5, 4, -3); scene.add(rimL);

    const tree = new THREE.Group();
    scene.add(tree);

    // Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x5a3720, roughness: 0.9, flatShading: true }));
    trunk.position.y = 0.4; trunk.castShadow = true; tree.add(trunk);

    // Layered low-poly tiers, darker at the bottom
    const greens = ['#123d1c', '#164a22', '#1b5728', '#21642f', '#287236'];
    TIERS.forEach((t, k) => {
      const geo = new THREE.ConeGeometry(t.r, t.h, 9, 2, false);
      // Pull the rim down a touch at every other vertex for a soft, branchy skirt
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y < -t.h / 2 + 0.01) {
          const a = Math.atan2(p.getZ(i), p.getX(i));
          p.setY(i, y - 0.2 * (0.5 + 0.5 * Math.cos(a * 9)));
        }
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: greens[k], roughness: 0.82, metalness: 0.0, flatShading: true, envMapIntensity: 0.4 }));
      m.position.y = t.y0 + t.h / 2;
      m.rotation.y = k * 0.35;
      m.castShadow = true; m.receiveShadow = true;
      tree.add(m);
    });

    // Fairy lights: rings along each tier rim plus a spiral, rendered as glowing points
    const lightPts: number[] = [];
    TIERS.forEach((t) => {
      const n = Math.round(t.r * 16);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const droop = 0.06 * Math.sin(a * 4.5) ** 2;
        lightPts.push(Math.cos(a) * t.r * 0.97, t.y0 + 0.02 - droop, Math.sin(a) * t.r * 0.97);
      }
    });
    for (let i = 0; i < 160; i++) {
      const u = i / 160;
      const y = 0.7 + u * (TOP - 1.0);
      const r = radiusAt(y) + 0.04;
      const a = u * Math.PI * 2 * 7;
      lightPts.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    const LN = lightPts.length / 3;
    const seeds = new Float32Array(LN).map(() => Math.random() * 6.28);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lightPts, 3));
    lg.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
    const lightMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixel: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float seed; varying float vTw; uniform float uTime; uniform float uPixel;
        void main(){ vTw = 0.55 + 0.45*sin(uTime*2.4 + seed*4.0);
          vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv;
          gl_PointSize = (5.0 + 5.0*vTw) * uPixel * (10.0 / -mv.z); }`,
      fragmentShader: `varying float vTw;
        void main(){ float d = length(gl_PointCoord-0.5); float core = smoothstep(0.18,0.0,d); float halo = smoothstep(0.5,0.0,d);
          vec3 c = mix(vec3(1.0,0.55,0.15), vec3(1.0,0.86,0.55), core);
          gl_FragColor = vec4(c, (core + halo*0.35)*vTw); }`,
    });
    tree.add(new THREE.Points(lg, lightMat));
    // Tiny solid bulbs so the lights read as objects up close
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb547 }), LN);
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < LN; i++) { mtx.makeTranslation(lightPts[i * 3], lightPts[i * 3 + 1], lightPts[i * 3 + 2]); bulbs.setMatrixAt(i, mtx); }
    tree.add(bulbs);

    // Glossy baubles hanging under each tier rim
    const palette = [0xc8102e, 0xd4a017, 0x1f5fa8, 0xf3e7d3, 0x8a1020, 0xb8860b];
    const orbGeo = new THREE.SphereGeometry(1, 32, 20);
    const capGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.35, 12);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 1, roughness: 0.3 });
    const orbs: THREE.Group[] = [];
    TIERS.forEach((t, k) => {
      const n = Math.max(4, Math.round(t.r * 3.6));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + k * 0.7 + Math.random() * 0.3;
        const c = palette[(i + k * 2) % palette.length];
        const s = 0.15 + Math.random() * 0.05 + (k < 2 ? 0.05 : 0);
        const g = new THREE.Group();
        const ball = new THREE.Mesh(orbGeo, new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 }));
        ball.castShadow = true;
        const cap = new THREE.Mesh(capGeo, capMat); cap.position.y = 1.05;
        g.add(ball, cap);
        g.scale.setScalar(s);
        const rr = t.r * 0.93;
        g.position.set(Math.cos(a) * rr, t.y0 - 0.06 - s, Math.sin(a) * rr);
        tree.add(g); orbs.push(g);
      }
    });

    // Star with halo
    const starGeo = new THREE.ExtrudeGeometry(starShape(0.46, 0.2), { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 4 });
    starGeo.center();
    const star = new THREE.Mesh(starGeo, new THREE.MeshPhysicalMaterial({ color: 0xf5c542, emissive: 0xb37400, emissiveIntensity: 0.55, metalness: 1, roughness: 0.22, clearcoat: 1 }));
    star.position.y = TOP + 0.38;
    tree.add(star);
    const haloTex = glowTexture('rgba(255,236,190,0.95)', 'rgba(255,170,90,0.35)');
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(2.2); halo.position.y = TOP + 0.38;
    tree.add(halo);

    // Gifts with ribbon bands and loop bows
    const gifts: [number, number, number, number, number, number, number][] = [
      // x, z, w, h, d, box colour, ribbon colour
      [-1.75, 0.95, 1.05, 0.85, 0.95, 0xc8102e, 0xd4a017],
      [-0.55, 1.75, 0.8, 0.7, 0.8, 0xf3e7d3, 0xb0101f],
      [0.55, 2.0, 0.55, 0.5, 0.55, 0xc8102e, 0xf3e7d3],
      [1.45, 1.25, 0.8, 1.0, 0.8, 0x3a1d12, 0xd4a017],
      [2.35, 0.25, 0.95, 0.7, 0.85, 0xd9a441, 0x3a1d12],
      [-2.4, -0.4, 0.7, 0.55, 0.7, 0x1f5fa8, 0xf3e7d3],
    ];
    for (const [x, z, w, h, d, bc, rc] of gifts) {
      const g = new THREE.Group();
      const bm = new THREE.MeshStandardMaterial({ color: bc, roughness: 0.55 });
      const rm = new THREE.MeshPhysicalMaterial({ color: rc, roughness: 0.28, metalness: rc === 0xd4a017 ? 0.8 : 0.1, clearcoat: 0.6 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bm);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.01, h * 1.01, d * 0.16), rm);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 1.01, d * 1.01), rm);
      const loopGeo = new THREE.TorusGeometry(Math.min(w, d) * 0.17, Math.min(w, d) * 0.045, 10, 24);
      const l1 = new THREE.Mesh(loopGeo, rm); l1.position.set(-Math.min(w, d) * 0.13, h / 2 + Math.min(w, d) * 0.12, 0); l1.rotation.set(0, 0, 0.6);
      const l2 = new THREE.Mesh(loopGeo, rm); l2.position.set(Math.min(w, d) * 0.13, h / 2 + Math.min(w, d) * 0.12, 0); l2.rotation.set(0, 0, -0.6);
      [box, b1, b2, l1, l2].forEach((m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); });
      box.position.y = b1.position.y = b2.position.y = 0;
      g.position.set(x, h / 2, z);
      g.rotation.y = (x * 0.7) % 1;
      tree.add(g);
    }

    // Floor: soft warm pool of light that catches shadows
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.6, 64), new THREE.ShadowMaterial({ opacity: 0.35 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    tree.add(floor);
    const poolTex = glowTexture('rgba(255,225,190,0.55)', 'rgba(255,170,120,0.18)');
    const pool = new THREE.Mesh(new THREE.CircleGeometry(4.8, 64), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = -0.01;
    scene.add(pool);

    // Gentle snow
    const S = small ? 350 : 700;
    const sp = new Float32Array(S * 3);
    for (let k = 0; k < S; k++) sp.set([(Math.random() - 0.5) * 16, Math.random() * 11 - 1, (Math.random() - 0.5) * 10], k * 3);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const snowTex = glowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0.4)');
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: snowTex, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
    scene.add(snow);

    // Drag to spin with inertia
    let rotY = 0.4, vel = 0.0035, dragging = false, lastX = 0;
    const down = (e: PointerEvent) => { dragging = true; lastX = e.clientX; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; };
    const move = (e: PointerEvent) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.004; rotY += vel; };
    const up = () => { dragging = false; el.style.cursor = 'grab'; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.style.cursor = 'grab'; el.style.touchAction = 'pan-y';

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      const dist = w / h < 0.9 ? 14.5 : 11.6;
      camera.position.set(0, 3.4, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);

    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) { clock.getDelta(); return; }
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      if (!dragging) { vel += (0.0035 - vel) * 0.03; if (!reduced) rotY += vel; }
      tree.rotation.y = rotY;
      lightMat.uniforms.uTime.value = t;
      star.rotation.y = Math.sin(t * 0.8) * 0.5 - rotY;
      halo.scale.setScalar(2.1 + Math.sin(t * 2) * 0.2);
      orbs.forEach((o, k) => { o.rotation.z = Math.sin(t * 1.4 + k) * 0.06; });
      const a = sg.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < S; k++) {
        let y = a.getY(k) - dt * (0.3 + (k % 7) * 0.05);
        if (y < -1) y = 10;
        a.setY(k, y);
        a.setX(k, a.getX(k) + Math.sin(t * 0.8 + k) * 0.0015);
      }
      a.needsUpdate = true;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
      });
      [haloTex, poolTex, snowTex, envTex].forEach((x) => x.dispose());
      pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className={className} />;
}
