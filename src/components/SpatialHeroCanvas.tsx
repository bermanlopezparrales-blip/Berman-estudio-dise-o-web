import { useEffect, useRef } from 'react';

interface Point3D {
  x: number;
  y: number;
  z: number;
}

const CUBE_VERTICES: Point3D[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

const INNER_VERTICES: Point3D[] = [
  { x: 0, y: -1.15, z: 0 },
  { x: 0.9, y: 0, z: 0 },
  { x: 0, y: 0, z: 0.9 },
  { x: -0.9, y: 0, z: 0 },
  { x: 0, y: 0, z: -0.9 },
  { x: 0, y: 1.15, z: 0 },
];

const CUBE_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const INNER_EDGES: Array<[number, number]> = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [1, 2], [2, 3], [3, 4], [4, 1],
];

function rotatePoint(p: Point3D, rx: number, ry: number): Point3D {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY - p.z * sinY;
  const z1 = p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

export function SpatialHeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let pointerX = 0;
    let pointerY = 0;
    let currentRx = 0.42;
    let currentRy = -0.58;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 1.1;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.9;
    };

    const handleLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };

    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', handleMove);
    canvas.addEventListener('pointerleave', handleLeave);

    const draw = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.clearRect(0, 0, w, h);

      if (!prefersReduced) {
        time += 0.0045;
      }

      const targetRx = 0.42 + pointerY * 0.55 + Math.sin(time * 0.7) * 0.08;
      const targetRy = -0.58 + pointerX * 0.75 + time;
      currentRx += (targetRx - currentRx) * 0.06;
      currentRy += (targetRy - currentRy) * 0.06;

      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = Math.min(w, h) * 0.255;
      const fov = 4.2;

      const project = (p: Point3D) => {
        const r = rotatePoint(p, currentRx, currentRy);
        const factor = fov / (fov + r.z);
        return {
          x: cx + r.x * scale * factor,
          y: cy + r.y * scale * factor,
          z: r.z,
          factor,
        };
      };

      // Subtle architectural radial grid glow
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, scale * 1.65);
      grad.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
      grad.addColorStop(0.55, 'rgba(29, 78, 216, 0.06)');
      grad.addColorStop(1, 'rgba(11, 18, 32, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Outer wireframe cube
      const projectedCube = CUBE_VERTICES.map(project);
      ctx.lineWidth = 1;
      for (const [a, b] of CUBE_EDGES) {
        const p1 = projectedCube[a];
        const p2 = projectedCube[b];
        const depthAlpha = Math.max(0.14, Math.min(0.52, 0.42 - (p1.z + p2.z) * 0.1));
        ctx.strokeStyle = `rgba(148, 163, 184, ${depthAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Inner architectural octahedron
      const innerScale = 0.68;
      const projectedInner = INNER_VERTICES.map((v) =>
        project({
          x: v.x * innerScale,
          y: v.y * innerScale,
          z: v.z * innerScale,
        })
      );

      ctx.lineWidth = 1.4;
      for (const [a, b] of INNER_EDGES) {
        const p1 = projectedInner[a];
        const p2 = projectedInner[b];
        const depthAlpha = Math.max(0.32, Math.min(0.95, 0.72 - (p1.z + p2.z) * 0.14));
        ctx.strokeStyle = `rgba(96, 165, 250, ${depthAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Crisp corner vertices
      for (const p of projectedCube) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.5, 2.3 * p.factor), 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of projectedInner) {
        ctx.fillStyle = 'rgba(147, 197, 253, 0.95)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.8, 2.6 * p.factor), 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', handleMove);
      canvas.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Estructura arquitectónica 3D interactiva"
      className="h-full w-full touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
}
