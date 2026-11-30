import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { cn } from '@/lib/cn';
import { createConnection, createCore, createGround, createZone, disposeObject, PALETTE, type ZoneObject } from './sceneObjects';
import { ZONES, type ZoneId } from './zones';

type Props = {
  selected: ZoneId | null;
  onSelect: (id: ZoneId) => void;
  /** Réduction des animations : pas d'animation idle, transitions instantanées, rendu à la demande. */
  reducedMotion: boolean;
  /** Mode faible performance : résolution réduite, sans antialiasing ni impulsions. */
  lowPower: boolean;
  onFailure: () => void;
};

const RADIUS = 5.4;
const CAM_DISTANCE = 13.5;
const CAM_HEIGHT = 7.2;

const angleDiff = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

/** Scène Three.js (sans React Three Fiber : un seul composant, cycle de vie maîtrisé). */
export const HubScene = ({ selected, onSelect, reducedMotion, lowPower, onFailure }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Partial<Record<ZoneId, HTMLButtonElement | null>>>({});
  const stateRef = useRef({ selected, onSelect, reducedMotion });
  const [hovered, setHovered] = useState<ZoneId | null>(null);
  const hoveredRef = useRef<ZoneId | null>(null);
  const requestRenderRef = useRef<() => void>(() => undefined);

  stateRef.current = { selected, onSelect, reducedMotion };

  useEffect(() => {
    requestRenderRef.current();
  }, [selected, reducedMotion, hovered]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const dpr = window.devicePixelRatio || 1;
      renderer = new THREE.WebGLRenderer({ antialias: !lowPower && dpr < 2, alpha: false, powerPreference: lowPower ? 'low-power' : 'default' });
      renderer.setPixelRatio(lowPower ? 1 : Math.min(dpr, 1.75));
    } catch {
      onFailure();
      return;
    }
    renderer.setClearColor(PALETTE.fog);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = 'pan-y';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(PALETTE.fog, 14, 30);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

    scene.add(new THREE.HemisphereLight('#bcd6e0', '#0b0d10', 0.9));
    const key = new THREE.DirectionalLight('#ffffff', 1.1);
    key.position.set(6, 10, 4);
    scene.add(key);
    const rimLight = new THREE.PointLight(PALETTE.accent, 6, 12, 2);
    rimLight.position.set(0, 3, 0);
    scene.add(rimLight);

    scene.add(createGround());
    const core = createCore();
    scene.add(core.group);

    const zones: ZoneObject[] = ZONES.map((z) => createZone(z.id, z.angle, RADIUS));
    zones.forEach((z) => scene.add(z.group));
    const links = zones.map((z) => createConnection(z.group.position));
    links.forEach((l) => {
      scene.add(l.line);
      if (!lowPower) scene.add(l.pulse);
    });

    const hitTargets = zones.flatMap((z) => z.hitTargets);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    // Caméra : azimut contrôlé par glisser horizontal (un doigt) ; pas de pinch ni de geste complexe.
    let azimuth = Math.PI / 2;
    let targetAzimuth = azimuth;
    let lastInteraction = 0;

    const zoneAzimuth = (id: ZoneId) => {
      const z = ZONES.find((x) => x.id === id)!;
      return z.angle; // la caméra se place du côté de la zone pour la mettre au premier plan
    };

    const resize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      // Recul de la caméra en portrait pour garder les 4 zones visibles.
      camera.fov = w / h < 0.8 ? 64 : w / h < 1.1 ? 52 : 38;
      camera.updateProjectionMatrix();
      requestRender();
    };

    const pick = (clientX: number, clientY: number): ZoneId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(hitTargets, false)[0];
      return (hit?.object.userData.zone as ZoneId | undefined) ?? null;
    };

    let dragStart: { x: number; az: number; moved: boolean; id: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      dragStart = { x: e.clientX, az: targetAzimuth, moved: false, id: e.pointerId };
      lastInteraction = performance.now();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (dragStart && e.pointerId === dragStart.id) {
        const dx = e.clientX - dragStart.x;
        if (Math.abs(dx) > 6) dragStart.moved = true;
        if (dragStart.moved) {
          targetAzimuth = dragStart.az - dx * 0.008;
          lastInteraction = performance.now();
          requestRender();
        }
        return;
      }
      if (e.pointerType === 'mouse') {
        const id = pick(e.clientX, e.clientY);
        if (id !== hoveredRef.current) {
          hoveredRef.current = id;
          setHovered(id);
          renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
        }
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      const wasDrag = dragStart?.moved;
      dragStart = null;
      if (wasDrag) return;
      const id = pick(e.clientX, e.clientY);
      if (id) stateRef.current.onSelect(id);
    };
    const onPointerLeave = () => {
      dragStart = null;
      if (hoveredRef.current) {
        hoveredRef.current = null;
        setHovered(null);
      }
    };
    const el = renderer.domElement;
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointerleave', onPointerLeave);
    el.style.cursor = 'grab';

    const projected = new THREE.Vector3();
    const updateLabels = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      for (const z of zones) {
        const label = labelRefs.current[z.id];
        if (!label) continue;
        projected.copy(z.anchor).project(camera);
        const x = (projected.x * 0.5 + 0.5) * w;
        const y = (-projected.y * 0.5 + 0.5) * h;
        label.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        // Les zones à l'arrière de la scène sont légèrement atténuées (profondeur).
        const depth = z.group.position.clone().sub(camera.position).length();
        label.style.opacity = String(Math.max(0.55, Math.min(1, 1.6 - depth / 22)));
      }
    };

    let lastTime = performance.now();
    let elapsed = 0;
    let frame = 0;
    let running = false;
    let visible = true;
    let needsRender = true;

    const tick = () => {
      frame = 0;
      const nowT = performance.now();
      const dt = Math.min((nowT - lastTime) / 1000, 0.05);
      lastTime = nowT;
      elapsed += dt;
      const t = elapsed;
      const { selected: sel, reducedMotion: rm } = stateRef.current;
      const now = performance.now();

      if (sel && now - lastInteraction > 600) targetAzimuth = azimuth + angleDiff(azimuth, zoneAzimuth(sel));
      else if (!sel && !rm && now - lastInteraction > 4000) targetAzimuth += dt * 0.035; // rotation idle très lente

      const diff = targetAzimuth - azimuth;
      azimuth = rm ? targetAzimuth : azimuth + diff * Math.min(1, dt * 3.2);
      camera.position.set(Math.cos(azimuth) * CAM_DISTANCE, CAM_HEIGHT, Math.sin(azimuth) * CAM_DISTANCE);
      camera.lookAt(0, 0.9, 0);

      for (const z of zones) {
        const active = z.id === sel;
        const hot = active || z.id === hoveredRef.current;
        const glowMat = z.glow.material as THREE.MeshBasicMaterial;
        const target = active ? 0.55 : hot ? 0.28 : 0;
        glowMat.opacity += (target - glowMat.opacity) * (rm ? 1 : Math.min(1, dt * 8));
        (z.rim.material as THREE.LineBasicMaterial).color.copy(hot ? PALETTE.accent : PALETTE.accentDim);
        if (!rm) z.spin.rotation.y += dt * (active ? 0.6 : 0.15);
      }
      if (!rm) {
        core.spin.rotation.y += dt * 0.25;
        core.spin.position.y = 1.35 + Math.sin(t * 0.8) * 0.06;
        links.forEach((l, i) => {
          const p = (t * 0.18 + i * 0.25) % 1;
          l.pulse.position.copy(l.curve.getPoint(p));
        });
      }
      links.forEach((l, i) => {
        (l.line.material as THREE.LineBasicMaterial).opacity = zones[i]!.id === sel ? 0.7 : 0.22;
      });

      renderer.render(scene, camera);
      updateLabels();

      const settling = Math.abs(targetAzimuth - azimuth) > 0.0005;
      const animating = !rm || settling;
      if (running && visible && (animating || needsRender)) {
        needsRender = false;
        frame = requestAnimationFrame(tick);
      }
    };

    const requestRender = () => {
      needsRender = true;
      if (!frame && running && visible) frame = requestAnimationFrame(tick);
    };
    requestRenderRef.current = requestRender;

    const start = () => {
      if (running) return;
      running = true;
      lastTime = performance.now();
      requestRender();
    };
    const stop = () => {
      running = false;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    };

    // Suspend l'animation hors écran et quand l'onglet est masqué.
    const io = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) requestRender();
    });
    io.observe(container);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stop();
      onFailure();
    };
    el.addEventListener('webglcontextlost', onContextLost);

    resize();
    start();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointerleave', onPointerLeave);
      el.removeEventListener('webglcontextlost', onContextLost);
      disposeObject(scene);
      renderer.dispose();
      el.remove();
    };
  }, [lowPower, onFailure]);

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden">
      {ZONES.map((z) => {
        const active = selected === z.id;
        return (
          <button
            key={z.id}
            ref={(node) => {
              labelRefs.current[z.id] = node;
            }}
            onClick={() => onSelect(z.id)}
            className={cn(
              'absolute left-0 top-0 flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm font-medium backdrop-blur-md transition-[background-color,border-color,color] duration-200 will-change-transform',
              active ? 'border-accent/50 bg-accent/15 text-ink' : 'border-line/[0.1] bg-bg/60 text-ink-muted hover:text-ink',
              hovered === z.id && !active && 'border-line/[0.2] text-ink',
            )}
            aria-pressed={active}
          >
            <span className={cn('size-1.5 rounded-full', active ? 'bg-accent' : 'bg-ink-faint')} aria-hidden />
            {z.title}
          </button>
        );
      })}
    </div>
  );
};
