import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * A flock of glowing particles that drifts like a starling murmuration and
 * periodically gathers into a speech bubble (a comment becoming a DM).
 * The cursor pushes the flock away. Pure three.js, no React re-renders.
 */
export default function Murmuration({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    const COUNT = small ? 3200 : 7000;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    // --- particle data ---
    const pos = new Float32Array(COUNT * 3);
    const vel = new Float32Array(COUNT * 3);
    const bubble = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const phase = new Float32Array(COUNT);

    const violet = new THREE.Color('#D62976');
    const coral = new THREE.Color('#FF3B2F');
    const peach = new THREE.Color('#FEDA75');
    const white = new THREE.Color('#F4EFE8');
    const tmp = new THREE.Color();

    for (let i = 0; i < COUNT; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 16;
      pos[i3 + 1] = (Math.random() - 0.5) * 9;
      pos[i3 + 2] = (Math.random() - 0.5) * 6;

      // Target shape: a speech bubble (ellipse) with a tail at the bottom-left.
      if (i % 9 === 0) {
        const t = Math.random();
        const w = (1 - t) * 0.7;
        bubble[i3] = -1.6 - t * 1.1 + (Math.random() - 0.5) * w;
        bubble[i3 + 1] = -1.55 - t * 1.1 + (Math.random() - 0.5) * w * 0.5;
      } else {
        const a = Math.random() * Math.PI * 2;
        const edge = Math.random() < 0.55;
        const r = edge ? 0.94 + Math.random() * 0.08 : Math.sqrt(Math.random()) * 0.94;
        bubble[i3] = Math.cos(a) * r * 3.3;
        bubble[i3 + 1] = Math.sin(a) * r * 2.2;
      }
      bubble[i3 + 2] = (Math.random() - 0.5) * 0.6;

      const x = (pos[i3] + 8) / 16;
      tmp.copy(violet).lerp(coral, Math.min(1, Math.max(0, x)));
      if (Math.random() < 0.12) tmp.lerp(peach, 0.7);
      if (Math.random() < 0.06) tmp.copy(white);
      colors[i3] = tmp.r;
      colors[i3 + 1] = tmp.g;
      colors[i3 + 2] = tmp.b;
      sizes[i] = Math.random() * 1.6 + 0.6;
      phase[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { uPixel: { value: renderer.getPixelRatio() } },
      vertexShader: /* glsl */ `
        attribute float size;
        varying vec3 vColor;
        varying float vDepth;
        uniform float uPixel;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vDepth = clamp((-mv.z - 4.0) / 10.0, 0.0, 1.0);
          gl_PointSize = size * uPixel * (70.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vDepth;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          a = pow(a, 1.6);
          gl_FragColor = vec4(vColor, a * (0.95 - vDepth * 0.6));
        }
      `,
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    // --- interaction ---
    const mouse = new THREE.Vector2(99, 99);
    const mouseWorld = new THREE.Vector3(99, 99, 0);
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const onMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      raycaster.ray.intersectPlane(plane, mouseWorld);
    };
    const onLeave = () => mouseWorld.set(99, 99, 0);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerleave', onLeave);

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // Pause when off-screen.
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(mount);

    // --- simulation ---
    const clock = new THREE.Clock();
    let raf = 0;
    const step = () => {
      raf = requestAnimationFrame(step);
      if (!visible) return;
      const dt = Math.min(clock.getDelta(), 0.033);
      const t = clock.elapsedTime;

      // Gather into the bubble for a few seconds out of every 14.
      const cycle = (t % 14) / 14;
      const gather = reduced ? 1 : smooth(0.45, 0.6, cycle) * (1 - smooth(0.85, 0.98, cycle));

      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        const x = pos[i3], y = pos[i3 + 1], z = pos[i3 + 2];

        // Swirling flow field (cheap pseudo-curl noise) for the flock.
        const ph = phase[i];
        const fx = Math.sin(y * 0.55 + t * 0.35 + ph) + Math.cos(z * 0.7 + t * 0.2 + ph * 0.5) * 0.6;
        const fy = Math.sin(x * 0.45 - t * 0.3 + ph * 0.7) * 0.8 + Math.cos(z * 0.5 + t * 0.25) * 0.4;
        const fz = Math.cos(x * 0.4 + y * 0.4 + t * 0.15 + ph) * 0.6;

        let ax = fx * 0.9 * (1 - gather) + (bubble[i3] - x) * 2.2 * gather;
        let ay = fy * 0.9 * (1 - gather) + (bubble[i3 + 1] - y) * 2.2 * gather;
        let az = fz * 0.9 * (1 - gather) + (bubble[i3 + 2] - z) * 2.2 * gather;

        // Soft bounds keep the flock on screen.
        ax -= x * 0.05; ay -= y * 0.08; az -= z * 0.08;

        // Cursor repulsion.
        const dx = x - mouseWorld.x, dy = y - mouseWorld.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 3.2) {
          const f = (3.2 - d2) * 2.4;
          ax += dx * f; ay += dy * f;
        }

        vel[i3] = (vel[i3] + ax * dt) * 0.94;
        vel[i3 + 1] = (vel[i3 + 1] + ay * dt) * 0.94;
        vel[i3 + 2] = (vel[i3 + 2] + az * dt) * 0.94;
        pos[i3] += vel[i3] * dt * 3;
        pos[i3 + 1] += vel[i3 + 1] * dt * 3;
        pos[i3 + 2] += vel[i3 + 2] * dt * 3;
      }
      geo.attributes.position.needsUpdate = true;
      points.rotation.y = Math.sin(t * 0.08) * 0.25;
      points.rotation.x = Math.cos(t * 0.06) * 0.08;
      renderer.render(scene, camera);
    };
    step();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerleave', onLeave);
      ro.disconnect();
      io.disconnect();
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className={className} aria-hidden="true" />;
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
