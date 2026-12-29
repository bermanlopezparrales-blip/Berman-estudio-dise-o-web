import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Box,
  Camera,
  ChevronRight,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  Moon,
  Play,
  RotateCcw,
  Square,
  Sun,
  Sunset,
  Trees,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MAQUETTE_FLOORS,
  MAQUETTE_IMAGES,
  ROOFTOP_HOTSPOTS,
  type FloorRoomHotspot,
  type LightingMood,
  type MaquetteFloor,
  type MaquetteViewMode,
  type RooftopHotspot,
  type ViewerEngineMode,
} from './VirtualMaquetteData';
import { useLanguage } from '../../lib/i18n';
import { localizeMaquetteFloor, localizeRooftopHotspot } from './bhI18n';

interface VirtualMaquetteViewerProps {
  isMobile: boolean;
  onRequestQuoteForFloor?: (floor: MaquetteFloor) => void;
}

interface ActiveDetailCard {
  id: string;
  label: string;
  areaM2: number;
  finishes: string;
  description: string;
  image: string;
  tag: string;
}

/**
 * Coordenadas del prisma isométrico en `maquette_isometric_tower`:
 * esquina izquierda X=28.8%, frente central X=50.5%, esquina derecha X=71.2%.
 */
const ISO_LEFT_X = 28.8;
const ISO_CENTER_X = 50.5;
const ISO_RIGHT_X = 71.2;

const MOOD_CSS: Record<LightingMood, { bg: string; filter: string; overlay: string }> = {
  dia: {
    bg: '#F3EFE6',
    filter: 'brightness(1.01) contrast(1.02) saturate(1.02)',
    overlay: 'rgba(255, 250, 240, 0)',
  },
  atardecer: {
    bg: '#E8D5BC',
    filter: 'brightness(0.96) contrast(1.06) sepia(0.24) saturate(1.18) hue-rotate(-8deg)',
    overlay: 'linear-gradient(135deg, rgba(226, 134, 62, 0.16) 0%, rgba(168, 86, 40, 0.22) 100%)',
  },
  noche: {
    bg: '#161D2A',
    filter: 'brightness(0.68) contrast(1.12) saturate(0.82) hue-rotate(188deg) sepia(0.16)',
    overlay: 'linear-gradient(180deg, rgba(16, 28, 48, 0.42) 0%, rgba(28, 22, 20, 0.34) 100%)',
  },
};

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  const iw = img.naturalWidth || 16;
  const ih = img.naturalHeight || 9;
  const targetRatio = dw / dh;
  const imgRatio = iw / ih;
  let sw = iw;
  let sh = ih;
  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
  } else {
    sh = iw / targetRatio;
  }
  const zsw = sw / zoom;
  const zsh = sh / zoom;
  const sx = Math.max(0, Math.min(iw - zsw, (iw - zsw) / 2 + panX * (iw - zsw) * 0.5));
  const sy = Math.max(0, Math.min(ih - zsh, (ih - zsh) / 2 + panY * (ih - zsh) * 0.5));
  ctx.drawImage(img, sx, sy, zsw, zsh, dx, dy, dw, dh);
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/* ==================== MOTOR SECUNDARIO: ÓRBITA 3D WEBGL (THREE.JS PBR) ==================== */

const FLOOR_H = 1.12;
const FLOOR_W = 6.0;
const FLOOR_D = 5.2;
const ROOF_Y = MAQUETTE_FLOORS.length * FLOOR_H;

function makeSoftAOContactTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 126);
  grad.addColorStop(0, 'rgba(65, 50, 36, 0.42)');
  grad.addColorStop(0.55, 'rgba(65, 50, 36, 0.16)');
  grad.addColorStop(1, 'rgba(65, 50, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function makeWoodSlatTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3E2516';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 12) {
    const shade = (x % 36 === 0) ? '#BA7444' : (x % 24 === 0) ? '#A96336' : '#C27C4C';
    ctx.fillStyle = shade;
    ctx.fillRect(x, 0, 8, 256);
    ctx.fillStyle = 'rgba(255,220,185,0.14)';
    ctx.fillRect(x, 0, 1.5, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

interface Orbit3DProps {
  mood: LightingMood;
  selectedFloorNum: number;
  viewMode: MaquetteViewMode;
  onSelectFloor: (floorNum: number) => void;
}

function Orbit3DCanvas({ mood, selectedFloorNum, viewMode, onSelectFloor }: Orbit3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ mood, selectedFloorNum, viewMode });
  stateRef.current = { mood, selectedFloorNum, viewMode };

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 500;
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F3EFE6');
    scene.fog = new THREE.Fog('#F3EFE6', 28, 56);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(32, w / h, 0.2, 120);
    camera.position.set(16.2, 12.2, 16.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, ROOF_Y * 0.48, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minPolarAngle = 0.25;
    controls.minDistance = 9;
    controls.maxDistance = 36;
    controls.enablePan = false;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFF8EC', '#8B7D6A', 0.9);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#FFF1DC', 2.2);
    sun.position.set(14, 21, 11);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -8;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const fill = new THREE.DirectionalLight('#BDD6F2', 0.72);
    fill.position.set(-14, 9, -13);
    scene.add(fill);

    // Load real photorealistic textures for interiors & glass glow
    const texLoader = new THREE.TextureLoader();
    const interiorTex = texLoader.load(MAQUETTE_IMAGES.livingWarm);
    interiorTex.colorSpace = THREE.SRGBColorSpace;
    const floorPlanTex = texLoader.load(MAQUETTE_IMAGES.floorplanCutaway);
    floorPlanTex.colorSpace = THREE.SRGBColorSpace;
    const aoTex = makeSoftAOContactTexture();
    const slatTex = makeWoodSlatTexture();

    const plinthMat = new THREE.MeshStandardMaterial({ color: '#DCD6C9', roughness: 0.9 });
    const slabMat = new THREE.MeshStandardMaterial({ color: '#EFEAE0', roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.58, metalness: 0.04 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#332C26', roughness: 0.34, metalness: 0.78 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#7A96A6',
      roughness: 0.06,
      metalness: 0.16,
      transparent: true,
      opacity: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    });
    const innerRoomMat = new THREE.MeshStandardMaterial({
      map: interiorTex,
      emissiveMap: interiorTex,
      emissive: new THREE.Color('#FFD29A'),
      emissiveIntensity: 0.35,
      roughness: 0.75,
    });
    const planTopMat = new THREE.MeshStandardMaterial({
      map: floorPlanTex,
      roughness: 0.85,
    });
    const planterMat = new THREE.MeshStandardMaterial({ color: '#BEB6A8', roughness: 0.85 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#4E6E3E', roughness: 0.88 });
    const poolMat = new THREE.MeshPhysicalMaterial({ color: '#2B6275', roughness: 0.06, metalness: 0.28, clearcoat: 1 });

    // Soft studio contact shadow plane
    const aoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 16),
      new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false })
    );
    aoPlane.rotation.x = -Math.PI / 2;
    aoPlane.position.y = -0.32;
    scene.add(aoPlane);

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.34, 9.8), plinthMat);
    plinth.position.y = -0.17;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    scene.add(plinth);

    const floorGroups: THREE.Group[] = [];
    const hitBoxes: THREE.Mesh[] = [];
    const collars: THREE.Mesh[] = [];

    MAQUETTE_FLOORS.forEach((f, idx) => {
      const fg = new THREE.Group();
      fg.position.y = idx * FLOOR_H + 0.02;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.7, 0.16, FLOOR_D + 0.7), slabMat);
      slab.position.y = 0.08;
      slab.castShadow = true;
      slab.receiveShadow = true;
      fg.add(slab);

      // Photorealistic floorplan texture mapped on top surface of every slab
      const topPlan = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR_W + 0.1, FLOOR_D + 0.1), planTopMat);
      topPlan.rotation.x = -Math.PI / 2;
      topPlan.position.y = 0.165;
      fg.add(topPlan);

      const collarMat = new THREE.MeshStandardMaterial({
        color: '#C86D3B',
        emissive: '#C86D3B',
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0,
      });
      const collar = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.84, 0.2, FLOOR_D + 0.84), collarMat);
      collar.position.y = 0.09;
      fg.add(collar);
      collars.push(collar);

      // Shell with real lit interior room imagery behind reflective glazing
      const shell = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.BoxGeometry(FLOOR_W - 0.35, FLOOR_H - 0.16, FLOOR_D - 0.35),
        innerRoomMat
      );
      core.position.y = FLOOR_H / 2 + 0.08;
      shell.add(core);

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(FLOOR_W - 0.2, FLOOR_H - 0.16, FLOOR_D - 0.2),
        glassMat
      );
      glass.position.y = FLOOR_H / 2 + 0.08;
      shell.add(glass);

      // Architectural cedar louver panels
      const panelWidth = 1.45;
      const offsets: Array<[number, number, number]> = [
        [-2.05, FLOOR_D / 2 + 0.16, 0],
        [2.05, FLOOR_D / 2 + 0.16, 0],
        [FLOOR_W / 2 + 0.16, -1.65, Math.PI / 2],
        [FLOOR_W / 2 + 0.16, 1.65, Math.PI / 2],
        [-FLOOR_W / 2 - 0.16, 0, Math.PI / 2],
      ];
      offsets.forEach(([ox, oz, ry]) => {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(panelWidth, FLOOR_H - 0.18, 0.09), woodMat);
        panel.position.set(ox, FLOOR_H / 2 + 0.08, oz);
        panel.rotation.y = ry;
        panel.castShadow = true;
        shell.add(panel);
      });

      // Mullions & glass balustrade
      if (f.level > 1) {
        const railF = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.64, 0.32, 0.03), glassMat);
        railF.position.set(0, 0.32, FLOOR_D / 2 + 0.33);
        shell.add(railF);
        const railR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, FLOOR_D + 0.64), glassMat);
        railR.position.set(FLOOR_W / 2 + 0.33, 0.32, 0);
        shell.add(railR);
        const capF = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.66, 0.04, 0.06), bronzeMat);
        capF.position.set(0, 0.48, FLOOR_D / 2 + 0.33);
        shell.add(capF);

        if (idx % 2 === 1) {
          for (const px of [-1.9, 1.9]) {
            const pbox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.18, 0.28), planterMat);
            pbox.position.set(px, 0.24, FLOOR_D / 2 + 0.2);
            shell.add(pbox);
            const green = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.2), foliageMat);
            green.position.set(px, 0.4, FLOOR_D / 2 + 0.2);
            shell.add(green);
          }
        }
      }

      fg.add(shell);
      fg.userData = { shell };

      const hit = new THREE.Mesh(
        new THREE.BoxGeometry(FLOOR_W + 0.85, FLOOR_H, FLOOR_D + 0.85),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.y = FLOOR_H / 2;
      hit.userData = { floorNum: f.level };
      fg.add(hit);
      hitBoxes.push(hit);

      scene.add(fg);
      floorGroups.push(fg);
    });

    // Rooftop pergola & plunge pool
    const roof = new THREE.Group();
    roof.position.y = ROOF_Y + 0.02;
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(FLOOR_W + 0.7, 0.18, FLOOR_D + 0.7), slabMat);
    roofSlab.position.y = 0.09;
    roof.add(roofSlab);
    const roofPool = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 1.15), poolMat);
    roofPool.position.set(-1.1, 0.22, 1.25);
    roof.add(roofPool);
    for (let x = -0.3; x <= 2.4; x += 0.24) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.9), woodMat);
      slat.position.set(x, 1.22, 0.3);
      slat.castShadow = true;
      roof.add(slat);
    }
    const coreMech = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.5), slabMat);
    coreMech.position.set(-1.3, 0.65, -1.1);
    roof.add(coreMech);
    scene.add(roof);

    let rafId = 0;
    let disposed = false;

    const renderFrame = () => {
      if (disposed) return;
      const st = stateRef.current;
      if (st.mood === 'dia') {
        scene.background = new THREE.Color('#F3EFE6');
        scene.fog = new THREE.Fog('#F3EFE6', 28, 56);
        sun.color.set('#FFF5E6');
        sun.intensity = 2.2;
        innerRoomMat.emissiveIntensity = 0.28;
      } else if (st.mood === 'atardecer') {
        scene.background = new THREE.Color('#DFC4A6');
        scene.fog = new THREE.Fog('#DFC4A6', 24, 52);
        sun.color.set('#FFA359');
        sun.intensity = 2.45;
        innerRoomMat.emissiveIntensity = 0.85;
      } else {
        scene.background = new THREE.Color('#131A26');
        scene.fog = new THREE.Fog('#131A26', 22, 50);
        sun.color.set('#7AA2D6');
        sun.intensity = 0.85;
        innerRoomMat.emissiveIntensity = 1.6;
      }

      MAQUETTE_FLOORS.forEach((f, idx) => {
        const fg = floorGroups[idx];
        const isSel = f.level === st.selectedFloorNum;
        const shell = fg.userData.shell as THREE.Group;
        if (st.viewMode === 'floor') {
          fg.visible = f.level <= st.selectedFloorNum;
          shell.visible = f.level < st.selectedFloorNum;
        } else {
          fg.visible = true;
          shell.visible = true;
        }
        const mat = collars[idx].material as THREE.MeshStandardMaterial;
        mat.opacity = isSel && st.viewMode === 'tower' ? 0.82 : 0;
      });
      roof.visible = st.viewMode !== 'floor';

      controls.update();
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(hitBoxes, false)[0];
      const floorNum = hit?.object?.userData?.floorNum as number | undefined;
      if (floorNum) onSelectFloor(floorNum);
    };

    controls.addEventListener('change', requestRender);
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (!r) return;
      camera.aspect = Math.max(1, r.width) / Math.max(1, r.height);
      camera.updateProjectionMatrix();
      renderer.setSize(Math.max(240, Math.round(r.width)), Math.max(240, Math.round(r.height)));
      requestRender();
    });
    ro.observe(container);
    requestRender();

    const onMoodEvent = () => requestRender();
    container.addEventListener('orbit3d:sync', onMoodEvent);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('orbit3d:sync', onMoodEvent);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      envTarget.dispose();
      interiorTex.dispose();
      floorPlanTex.dispose();
      aoTex.dispose();
      slatTex.dispose();
      renderer.dispose();
    };
  }, [onSelectFloor]);

  useEffect(() => {
    hostRef.current?.dispatchEvent(new CustomEvent('orbit3d:sync'));
  }, [mood, selectedFloorNum, viewMode]);

  return <div ref={hostRef} className="h-full w-full" />;
}

/* ==================== COMPONENTE PRINCIPAL: VISOR FOTORREALISTA DUAL ==================== */

export function VirtualMaquetteViewer({
  isMobile,
  onRequestQuoteForFloor,
}: VirtualMaquetteViewerProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [engineMode, setEngineMode] = useState<ViewerEngineMode>('render');
  const [viewMode, setViewMode] = useState<MaquetteViewMode>('tower');
  const [mood, setMood] = useState<LightingMood>('dia');
  const [selectedFloorNum, setSelectedFloorNum] = useState<number>(7);
  const [hoveredFloorNum, setHoveredFloorNum] = useState<number | null>(null);
  const [activeDetail, setActiveDetail] = useState<ActiveDetailCard | null>(null);

  // Camera pan/zoom state for inspecting photorealistic renders
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  // Guided Tour & Real Cinematic Video Recorder state
  const [tourPlaying, setTourPlaying] = useState(false);
  const [tourLabel, setTourLabel] = useState('');
  const [recordingVideo, setRecordingVideo] = useState(false);
  const [videoNotice, setVideoNotice] = useState('');
  const [snapshotFlash, setSnapshotFlash] = useState(false);
  const tourTimerRef = useRef<number>(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const stopRecFlagRef = useRef(false);

  const localizedFloors = useMemo(
    () => MAQUETTE_FLOORS.map((f) => localizeMaquetteFloor(f, isEn)),
    [isEn]
  );

  const localizedRooftop = useMemo(
    () => ROOFTOP_HOTSPOTS.map((rf) => localizeRooftopHotspot(rf, isEn)),
    [isEn]
  );

  const selectedFloor = useMemo(
    () => localizedFloors.find((f) => f.level === selectedFloorNum) || localizedFloors[localizedFloors.length - 1],
    [localizedFloors, selectedFloorNum]
  );

  useEffect(() => {
    setActiveDetail(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [viewMode, selectedFloorNum, lang]);

  useEffect(() => {
    return () => {
      window.clearTimeout(tourTimerRef.current);
      stopRecFlagRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const currentRenderSrc = useMemo(() => {
    if (viewMode === 'rooftop') return MAQUETTE_IMAGES.rooftopPergola;
    if (viewMode === 'floor') {
      return selectedFloor.typology === 'lobby'
        ? MAQUETTE_IMAGES.lobbyEvening
        : MAQUETTE_IMAGES.floorplanCutaway;
    }
    return MAQUETTE_IMAGES.isometricTower;
  }, [viewMode, selectedFloor.typology]);

  const currentRenderAlt = useMemo(() => {
    if (viewMode === 'rooftop') {
      return isEn
        ? 'Photorealistic render of the rooftop with cedar pergola and plunge pool'
        : 'Render fotorrealista de la azotea con pérgola de cedro y plunge pool';
    }
    if (viewMode === 'floor') {
      if (selectedFloor.typology === 'lobby') {
        return isEn
          ? 'Photorealistic render of the double-height lobby and atrium'
          : 'Render fotorrealista del lobby y atrio de doble altura';
      }
      return isEn
        ? `Photorealistic 3D cutaway architectural floor plan — Level ${selectedFloor.code}`
        : `Plano arquitectónico en corte 3D fotorrealista — Nivel ${selectedFloor.code}`;
    }
    return isEn
      ? 'Photorealistic virtual architectural maquette by B Horizonte Arquitectura CR'
      : 'Maqueta virtual arquitectónica fotorrealista de B Horizonte Arquitectura CR';
  }, [viewMode, selectedFloor, isEn]);

  const handleResetCamera = () => {
    window.clearTimeout(tourTimerRef.current);
    setTourPlaying(false);
    setTourLabel('');
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomDelta = (delta: number) => {
    setZoom((prev) => {
      const next = Math.min(2.2, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (engineMode !== 'render' || zoom <= 1) return;
    dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.sx;
    const dy = e.clientY - dragRef.current.sy;
    const limit = (zoom - 1) * 190;
    setPan({
      x: Math.max(-limit, Math.min(limit, dragRef.current.ox + dx)),
      y: Math.max(-limit, Math.min(limit, dragRef.current.oy + dy)),
    });
  };

  const onStagePointerUp = () => {
    dragRef.current.active = false;
  };

  const handleOpenRoomDetail = (rm: FloorRoomHotspot) => {
    setActiveDetail({
      id: rm.id,
      label: rm.label,
      areaM2: rm.areaM2,
      finishes: rm.finishes,
      description: rm.description,
      image: rm.image,
      tag: isEn ? `Level ${selectedFloor.code}` : `Nivel ${selectedFloor.code}`,
    });
  };

  const handleOpenRooftopDetail = (rf: RooftopHotspot) => {
    setActiveDetail({
      id: rf.id,
      label: rf.label,
      areaM2: rf.areaM2,
      finishes: rf.finishes,
      description: rf.description,
      image: rf.image,
      tag: isEn ? 'Rooftop · Level R' : 'Azotea · Nivel R',
    });
  };

  const handleCaptureSnapshot = useCallback(async () => {
    try {
      const img = await loadImg(currentRenderSrc);
      const canvas = document.createElement('canvas');
      canvas.width = 1440;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = MOOD_CSS[mood].bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.filter = MOOD_CSS[mood].filter;
      drawCoverImage(ctx, img, 0, 0, canvas.width, canvas.height, zoom);
      ctx.filter = 'none';

      // Clean architectural caption bar
      ctx.fillStyle = 'rgba(27, 25, 23, 0.84)';
      ctx.fillRect(42, canvas.height - 96, 560, 56);
      ctx.fillStyle = '#F0B48A';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(
        isEn
          ? 'B HORIZONTE ARQUITECTURA CR · VIRTUAL MAQUETTE'
          : 'B HORIZONTE ARQUITECTURA CR · MAQUETA VIRTUAL',
        62,
        canvas.height - 72
      );
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 18px sans-serif';
      const titleText =
        viewMode === 'rooftop'
          ? isEn
            ? 'Rooftop & Pergola · Studio View'
            : 'Azotea & Pérgola · Vista Estudio'
          : viewMode === 'floor'
          ? isEn
            ? `Level ${selectedFloor.code} · ${selectedFloor.layoutName}`
            : `Nivel ${selectedFloor.code} · ${selectedFloor.layoutName}`
          : isEn
            ? 'Torre Mirador Pacífica · Isometric View'
            : 'Torre Mirador Pacífica · Vista Isométrica';
      ctx.fillText(titleText, 62, canvas.height - 50);

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `render-b-horizonte-${viewMode}-n${selectedFloor.code}.png`;
      a.click();
      setSnapshotFlash(true);
      window.setTimeout(() => setSnapshotFlash(false), 380);
    } catch {
      setVideoNotice(
        isEn
          ? 'Could not export the snapshot image in this browser.'
          : 'No se pudo exportar la captura de imagen en este navegador.'
      );
    }
  }, [currentRenderSrc, mood, viewMode, selectedFloor, zoom, isEn]);

  const handleToggleTour = () => {
    if (tourPlaying) {
      window.clearTimeout(tourTimerRef.current);
      setTourPlaying(false);
      setTourLabel('');
      return;
    }

    const steps: Array<{
      mode: MaquetteViewMode;
      floor: number;
      mood: LightingMood;
      label: string;
      zoom: number;
      delay: number;
    }> = [
      {
        mode: 'tower',
        floor: 7,
        mood: 'dia',
        label: isEn ? '1/4 · Photorealistic isometric maquette' : '1/4 · Maqueta isométrica fotorrealista',
        zoom: 1.0,
        delay: 2600,
      },
      {
        mode: 'tower',
        floor: 5,
        mood: 'atardecer',
        label: isEn ? '2/4 · Dynamic sunset floor selection' : '2/4 · Selección dinámica de nivel al atardecer',
        zoom: 1.15,
        delay: 2500,
      },
      {
        mode: 'floor',
        floor: 7,
        mood: 'dia',
        label: isEn ? '3/4 · 3D cutaway floor plan — Level 07 Penthouse' : '3/4 · Plano en corte 3D — Nivel 07 Penthouse',
        zoom: 1.08,
        delay: 3000,
      },
      {
        mode: 'rooftop',
        floor: 7,
        mood: 'dia',
        label: isEn ? '4/4 · Social rooftop with pergola & plunge pool' : '4/4 · Azotea social con pérgola y plunge pool',
        zoom: 1.1,
        delay: 2600,
      },
    ];

    setEngineMode('render');
    setTourPlaying(true);
    let idx = 0;

    const step = () => {
      if (idx >= steps.length) {
        setTourPlaying(false);
        setTourLabel('');
        setZoom(1);
        return;
      }
      const s = steps[idx];
      setViewMode(s.mode);
      setSelectedFloorNum(s.floor);
      setMood(s.mood);
      setTourLabel(s.label);
      setZoom(s.zoom);
      idx += 1;
      tourTimerRef.current = window.setTimeout(step, s.delay);
    };
    step();
  };

  /**
   * Genera un video cinematográfico real (.webm) renderizando a 30 fps sobre un lienzo HD
   * con efecto Ken Burns y transiciones entre los 5 renders fotorrealistas de la maqueta.
   */
  const handleGenerateVideo = async () => {
    if (recordingVideo) {
      stopRecFlagRef.current = true;
      return;
    }

    setVideoNotice('');
    if (typeof MediaRecorder === 'undefined') {
      setVideoNotice(
        isEn
          ? 'Your browser does not support direct video export. Please try Chrome or Edge.'
          : 'Tu navegador no admite generación de video directa. Prueba en Chrome o Edge.'
      );
      return;
    }

    setRecordingVideo(true);
    stopRecFlagRef.current = false;

    const slides = isEn
      ? [
          { src: MAQUETTE_IMAGES.heroSunset, eyebrow: 'B HORIZONTE ARQUITECTURA CR', title: 'Torre Mirador · Sunset presentation', z0: 1.02, z1: 1.14, px: -0.2 },
          { src: MAQUETTE_IMAGES.isometricTower, eyebrow: '3D VIRTUAL MAQUETTE', title: 'Isometric view · 7 levels + rooftop', z0: 1.0, z1: 1.12, px: 0.1 },
          { src: MAQUETTE_IMAGES.floorplanCutaway, eyebrow: '3D CUTAWAY FLOOR PLAN', title: 'Interior layout · Studio finishes', z0: 1.04, z1: 1.18, px: -0.15 },
          { src: MAQUETTE_IMAGES.rooftopPergola, eyebrow: 'CROWN AMENITY', title: 'Rooftop with cedar pergola & plunge pool', z0: 1.02, z1: 1.15, px: 0.18 },
          { src: MAQUETTE_IMAGES.lobbyEvening, eyebrow: 'EVENING EXPERIENCE', title: 'Double-height lobby & atrium', z0: 1.0, z1: 1.1, px: 0 },
        ]
      : [
          { src: MAQUETTE_IMAGES.heroSunset, eyebrow: 'B HORIZONTE ARQUITECTURA CR', title: 'Torre Mirador · Presentación al atardecer', z0: 1.02, z1: 1.14, px: -0.2 },
          { src: MAQUETTE_IMAGES.isometricTower, eyebrow: 'MAQUETA VIRTUAL 3D', title: 'Vista isométrica de 7 niveles + azotea', z0: 1.0, z1: 1.12, px: 0.1 },
          { src: MAQUETTE_IMAGES.floorplanCutaway, eyebrow: 'PLANO ARQUITECTÓNICO EN CORTE 3D', title: 'Distribución interior · Acabados de estudio', z0: 1.04, z1: 1.18, px: -0.15 },
          { src: MAQUETTE_IMAGES.rooftopPergola, eyebrow: 'AMENIDAD CUMBRE', title: 'Azotea con pérgola de cedro y plunge pool', z0: 1.02, z1: 1.15, px: 0.18 },
          { src: MAQUETTE_IMAGES.lobbyEvening, eyebrow: 'EXPERIENCIA NOCTURNA', title: 'Lobby y atrio de doble altura', z0: 1.0, z1: 1.1, px: 0 },
        ];

    try {
      const loaded = await Promise.all(slides.map((s) => loadImg(s.src)));
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d')!;
      const stream = canvas.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tour-fotorrealista-b-horizonte.webm';
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1800);
        setRecordingVideo(false);
        setTourLabel('');
        setVideoNotice(
          isEn
            ? 'HD video (.webm) generated and downloaded from the photorealistic renders.'
            : 'Video HD (.webm) generado y descargado con los renders fotorrealistas.'
        );
      };

      recorder.start(200);
      const slideMs = 1900;
      const totalMs = slideMs * slides.length;
      const startTs = performance.now();

      await new Promise<void>((resolve) => {
        const drawFrame = () => {
          const elapsed = performance.now() - startTs;
          if (stopRecFlagRef.current || elapsed >= totalMs) {
            resolve();
            return;
          }
          const idx = Math.min(slides.length - 1, Math.floor(elapsed / slideMs));
          const localT = (elapsed - idx * slideMs) / slideMs;
          const slide = slides[idx];
          const img = loaded[idx];

          ctx.fillStyle = '#EFECE4';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const z = slide.z0 + (slide.z1 - slide.z0) * localT;
          const pX = slide.px * (localT - 0.5);
          drawCoverImage(ctx, img, 0, 0, canvas.width, canvas.height, z, pX, 0);

          // Crossfade from previous render
          if (idx > 0 && localT < 0.22) {
            const alpha = 1 - localT / 0.22;
            ctx.save();
            ctx.globalAlpha = alpha;
            drawCoverImage(ctx, loaded[idx - 1], 0, 0, canvas.width, canvas.height, slides[idx - 1].z1, 0, 0);
            ctx.restore();
          }

          // Subtle editorial caption gradient & title
          const grad = ctx.createLinearGradient(0, canvas.height - 170, 0, canvas.height);
          grad.addColorStop(0, 'rgba(22, 19, 16, 0)');
          grad.addColorStop(1, 'rgba(22, 19, 16, 0.78)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, canvas.height - 170, canvas.width, 170);

          ctx.fillStyle = '#F0B48A';
          ctx.font = '600 14px sans-serif';
          ctx.fillText(slide.eyebrow, 48, canvas.height - 76);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 30px sans-serif';
          ctx.fillText(slide.title, 48, canvas.height - 38);

          // Slim progress bar
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(48, canvas.height - 18, canvas.width - 96, 3);
          ctx.fillStyle = '#D68452';
          ctx.fillRect(48, canvas.height - 18, (canvas.width - 96) * (elapsed / totalMs), 3);

          setTourLabel(
            isEn
              ? `Rendering HD video · ${idx + 1}/${slides.length}`
              : `Generando video HD · ${idx + 1}/${slides.length}`
          );
          window.requestAnimationFrame(drawFrame);
        };
        drawFrame();
      });

      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      setRecordingVideo(false);
      setTourLabel('');
      setVideoNotice(
        isEn
          ? 'Could not render the video in this browser.'
          : 'No se pudo renderizar el video en este navegador.'
      );
    }
  };

  return (
    <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'grid-cols-12 items-stretch'}`}>
      {/* Panel editorial izquierdo */}
      <div
        className={`${
          isMobile ? 'order-2' : 'col-span-4 order-1'
        } rounded-2xl border border-[#DDD5C5] bg-white p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-sm`}
      >
        {viewMode === 'floor' ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setViewMode('tower')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E562E] hover:text-[#7A3F1F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isEn ? 'Back to full tower' : 'Volver a la torre completa'}</span>
            </button>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                {isEn ? '3D Rendered Plan' : 'Plano renderizado 3D'} · {selectedFloor.statusLabel}
              </p>
              <h4 className="mt-1 font-display text-2xl font-bold text-[#1B1917]">
                {isEn ? `Level ${selectedFloor.code}` : `Nivel ${selectedFloor.code}`}
              </h4>
              <p className="mt-0.5 text-xs text-stone-600">{selectedFloor.subtitle}</p>
            </div>

            <div className="divide-y divide-[#ECE7DC] border-y border-[#ECE7DC] text-xs">
              <div className="flex justify-between py-2">
                <span className="text-stone-500">{isEn ? 'Typology' : 'Tipología'}</span>
                <span className="font-semibold text-[#1B1917]">{selectedFloor.layoutName}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-stone-500">{isEn ? 'Interior area' : 'Área interior'}</span>
                <span className="font-mono font-semibold text-[#1B1917] tabular-nums">
                  {selectedFloor.interiorM2} m²
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-stone-500">{isEn ? 'Private terrace' : 'Terraza privada'}</span>
                <span className="font-mono font-semibold text-[#1B1917] tabular-nums">
                  {selectedFloor.terraceM2} m²
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-stone-500">{isEn ? 'Orientation' : 'Orientación'}</span>
                <span className="font-medium text-[#1B1917] text-right">
                  {selectedFloor.orientation}
                </span>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 mb-2">
                {isEn ? 'Interactive rooms (tap a pin)' : 'Ambientes interactivos (toca un pin)'}
              </p>
              <div className="space-y-1.5 max-h-[210px] overflow-y-auto pr-1">
                {selectedFloor.rooms.map((rm) => {
                  const active = activeDetail?.id === rm.id;
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      onClick={() => handleOpenRoomDetail(rm)}
                      className={`w-full rounded-xl border px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                        active
                          ? 'border-[#B86B3B] bg-[#FBF4EE] text-[#1B1917]'
                          : 'border-[#E6E0D4] bg-[#FAF8F4] text-stone-700 hover:border-[#C9B9A3]'
                      }`}
                    >
                      <span className="font-semibold">{rm.label}</span>
                      <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                        {rm.areaM2} m²
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : viewMode === 'rooftop' ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setViewMode('tower')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9E562E] hover:text-[#7A3F1F]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{isEn ? 'Back to full tower' : 'Volver a la torre completa'}</span>
            </button>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-stone-500">
                {isEn ? 'Level R · Social amenity' : 'Nivel R · Amenidad social'}
              </p>
              <h4 className="mt-1 font-display text-2xl font-bold text-[#1B1917]">
                {isEn ? 'Rooftop & Pergola' : 'Azotea & Pérgola'}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
                {isEn
                  ? 'Panoramic teak deck with cedar slat pergola, volcanic stone plunge pool, and native perimeter gardens.'
                  : 'Deck panorámico en teca con pérgola de listones de cedro, plunge pool en piedra volcánica y jardines nativos perimetrales.'}
              </p>
            </div>
            <div className="space-y-1.5">
              {localizedRooftop.map((rf) => {
                const active = activeDetail?.id === rf.id;
                return (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => handleOpenRooftopDetail(rf)}
                    className={`w-full rounded-xl border px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                      active
                        ? 'border-[#B86B3B] bg-[#FBF4EE] text-[#1B1917]'
                        : 'border-[#E6E0D4] bg-[#FAF8F4] text-stone-700 hover:border-[#C9B9A3]'
                    }`}
                  >
                    <span className="font-semibold">{rf.label}</span>
                    <span className="font-mono text-[11px] text-stone-500 tabular-nums">
                      {rf.areaM2} m²
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9E562E]">
                {isEn ? 'Find your perspective' : 'Encuentra tu perspectiva'}
              </p>
              <h4 className="mt-1 font-display text-2xl font-bold text-[#1B1917]">
                {isEn
                  ? `${localizedFloors.length} Levels + Rooftop`
                  : `${localizedFloors.length} Niveles + Azotea`}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-stone-600">
                {isEn
                  ? 'Hover or tap any floor directly on the photorealistic maquette to highlight it and open its 3D cutaway plan.'
                  : 'Pasa el cursor o toca cualquier nivel directamente sobre la maqueta fotorrealista para resaltarlo y abrir su plano en corte 3D.'}
              </p>
            </div>

            <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
              {[...localizedFloors].reverse().map((floor) => {
                const isSelected = floor.level === selectedFloorNum;
                const isHovered = floor.level === hoveredFloorNum;
                return (
                  <button
                    key={floor.level}
                    type="button"
                    onMouseEnter={() => setHoveredFloorNum(floor.level)}
                    onMouseLeave={() => setHoveredFloorNum(null)}
                    onClick={() => setSelectedFloorNum(floor.level)}
                    className={`w-full rounded-xl border px-3 py-2 text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-[#B86B3B] bg-[#1B1917] text-white'
                        : isHovered
                        ? 'border-[#B86B3B] bg-[#FBF4EE] text-[#1B1917]'
                        : 'border-[#EAE4D8] bg-[#FAF8F4] text-[#1B1917] hover:border-[#C89D7C]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          isSelected ? 'text-[#E39B6D]' : 'text-[#9E562E]'
                        }`}
                      >
                        {floor.code}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{floor.layoutName}</p>
                        <p
                          className={`text-[10px] truncate ${
                            isSelected ? 'text-stone-300' : 'text-stone-500'
                          }`}
                        >
                          {floor.interiorM2 + floor.terraceM2} m² · {floor.statusLabel}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-70" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2 border-t border-[#ECE7DC] pt-4">
          {viewMode !== 'floor' ? (
            <button
              type="button"
              onClick={() => setViewMode('floor')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#B86B3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9E562E] transition-colors"
            >
              <Layers className="h-4 w-4" />
              <span>
                {isEn
                  ? `Open rendered 3D plan · Level ${selectedFloor.code}`
                  : `Abrir plano 3D renderizado · Nivel ${selectedFloor.code}`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRequestQuoteForFloor?.(selectedFloor)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B1917] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#9E562E] transition-colors"
            >
              <span>
                {isEn
                  ? `Quote maquette like Level ${selectedFloor.code}`
                  : `Cotizar maqueta como Nivel ${selectedFloor.code}`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'rooftop' ? 'tower' : 'rooftop')}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD5C5] bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#1B1917] hover:bg-[#F0EAE0] transition-colors"
          >
            <Trees className="h-3.5 w-3.5 text-[#587846]" />
            <span>
              {viewMode === 'rooftop'
                ? isEn ? 'View full tower' : 'Ver torre completa'
                : isEn ? 'Explore rooftop & pergola' : 'Explorar azotea y pérgola'}
            </span>
          </button>
        </div>
      </div>

      {/* Escenario principal fotorrealista / 3D orbital */}
      <div
        className={`${
          isMobile ? 'order-1' : 'col-span-8 order-2'
        } flex flex-col rounded-2xl border border-[#DDD5C5] bg-[#F3EFE6] overflow-hidden shadow-sm`}
      >
        {/* Barra superior de control */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD5C5] bg-[#F8F6F1] px-3.5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Selector de motor: Render fotorrealista vs Órbita 3D */}
            <div className="flex items-center gap-0.5 rounded-lg bg-[#EAE4D8] p-0.5">
              <button
                type="button"
                onClick={() => setEngineMode('render')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  engineMode === 'render'
                    ? 'bg-[#1B1917] text-white shadow-sm'
                    : 'text-stone-700 hover:text-[#1B1917]'
                }`}
              >
                <ImageIcon className="h-3 w-3" />
                <span>{isEn ? 'Realistic render' : 'Render realista'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEngineMode('orbit3d')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  engineMode === 'orbit3d'
                    ? 'bg-[#1B1917] text-white shadow-sm'
                    : 'text-stone-700 hover:text-[#1B1917]'
                }`}
              >
                <Box className="h-3 w-3" />
                <span>{isEn ? '3D orbit' : 'Órbita 3D'}</span>
              </button>
            </div>

            {/* Selector de iluminación */}
            <div className="flex items-center gap-0.5 rounded-lg bg-[#EAE4D8] p-0.5">
              {(
                [
                  ['dia', isEn ? 'Day' : 'Día', Sun],
                  ['atardecer', isEn ? 'Sunset' : 'Atardecer', Sunset],
                  ['noche', isEn ? 'Night' : 'Noche', Moon],
                ] as const
              ).map(([id, lbl, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMood(id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    mood === id
                      ? 'bg-white text-[#1B1917] shadow-sm'
                      : 'text-stone-600 hover:text-[#1B1917]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{lbl}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleTour}
              disabled={recordingVideo}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                tourPlaying
                  ? 'bg-[#B86B3B] text-white'
                  : 'border border-[#D7CFC0] bg-white text-[#1B1917] hover:bg-[#F3EFE7]'
              }`}
            >
              {tourPlaying ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{tourPlaying ? (isEn ? 'Stop' : 'Detener') : isEn ? 'Guided tour' : 'Tour guiado'}</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateVideo}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                recordingVideo
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#1B1917] text-white hover:bg-[#9E562E]'
              }`}
            >
              {recordingVideo ? <Loader2 className="h-3 w-3 animate-spin" /> : <Video className="h-3 w-3" />}
              <span>
                {recordingVideo
                  ? isEn ? 'Rendering...' : 'Renderizando...'
                  : isEn ? 'Generate video' : 'Generar video'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCaptureSnapshot}
              title={isEn ? 'Download PNG snapshot' : 'Descargar captura PNG'}
              aria-label={isEn ? 'Download PNG snapshot' : 'Descargar captura PNG'}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#D7CFC0] bg-white text-[#1B1917] hover:bg-[#F3EFE7]"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Área del visor */}
        <div
          className={`relative flex items-center justify-center overflow-hidden select-none transition-colors duration-500 ${
            isMobile ? 'h-[340px]' : 'h-[530px]'
          }`}
          style={{ backgroundColor: MOOD_CSS[mood].bg }}
          onWheel={(e) => {
            if (engineMode !== 'render') return;
            e.preventDefault();
            handleZoomDelta(e.deltaY < 0 ? 0.16 : -0.16);
          }}
        >
          {engineMode === 'render' ? (
            <div
              onPointerDown={onStagePointerDown}
              onPointerMove={onStagePointerMove}
              onPointerUp={onStagePointerUp}
              onPointerCancel={onStagePointerUp}
              className={`relative w-full h-full flex items-center justify-center ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
              }`}
            >
              {/* Contenedor con proporción EXACTA 4:3 para alinear 100% los pines y bandas SVG */}
              <div
                className="relative w-full max-w-full aspect-[4/3] max-h-full transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                }}
              >
                <img
                  key={currentRenderSrc}
                  src={currentRenderSrc}
                  alt={currentRenderAlt}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="h-full w-full object-cover transition-all duration-500"
                  style={{ filter: MOOD_CSS[mood].filter }}
                />

                {/* Capa de iluminación atmosférica Día / Atardecer / Noche */}
                <div
                  className="pointer-events-none absolute inset-0 transition-all duration-500"
                  style={{ background: MOOD_CSS[mood].overlay }}
                />

                {/* Bandas isométricas interactivas sobre la torre */}
                {viewMode === 'tower' && (
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full"
                    aria-label={isEn ? 'Interactive level selector on the maquette' : 'Selector interactivo de niveles sobre la maqueta'}
                  >
                    {MAQUETTE_FLOORS.map((fl) => {
                      const isSel = fl.level === selectedFloorNum;
                      const isHov = fl.level === hoveredFloorNum;
                      const { topSideY, topCenterY, botSideY, botCenterY } = fl.band;
                      const d = `M ${ISO_LEFT_X} ${topSideY} L ${ISO_CENTER_X} ${topCenterY} L ${ISO_RIGHT_X} ${topSideY} L ${ISO_RIGHT_X} ${botSideY} L ${ISO_CENTER_X} ${botCenterY} L ${ISO_LEFT_X} ${botSideY} Z`;
                      const midLineY = (topSideY + botSideY) / 2;

                      return (
                        <g
                          key={fl.level}
                          className="cursor-pointer"
                          onMouseEnter={() => setHoveredFloorNum(fl.level)}
                          onMouseLeave={() => setHoveredFloorNum(null)}
                          onClick={() => setSelectedFloorNum(fl.level)}
                          onDoubleClick={() => {
                            setSelectedFloorNum(fl.level);
                            setViewMode('floor');
                          }}
                        >
                          <path
                            d={d}
                            fill={
                              isSel
                                ? 'rgba(184, 107, 59, 0.24)'
                                : isHov
                                ? 'rgba(184, 107, 59, 0.14)'
                                : 'rgba(255, 255, 255, 0.001)'
                            }
                            stroke={isSel ? '#C86D3B' : isHov ? '#B86B3B' : 'transparent'}
                            strokeWidth={isSel ? 0.55 : 0.35}
                          />
                          {(isSel || isHov) && (
                            <g className="pointer-events-none">
                              <line
                                x1={ISO_RIGHT_X}
                                y1={midLineY}
                                x2={79.5}
                                y2={midLineY}
                                stroke="#9E562E"
                                strokeWidth="0.32"
                                strokeDasharray="1 0.8"
                              />
                              <circle cx={ISO_RIGHT_X} cy={midLineY} r="0.7" fill="#B86B3B" />
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                )}

                {/* Etiqueta lateral flotante sincronizada al nivel activo */}
                {viewMode === 'tower' && (
                  <button
                    type="button"
                    onClick={() => setViewMode('floor')}
                    style={{
                      top: `${(selectedFloor.band.topSideY + selectedFloor.band.botSideY) / 2}%`,
                      left: '79.5%',
                    }}
                    className="absolute -translate-y-1/2 rounded-lg border border-[#B86B3B] bg-white/95 px-2.5 py-1 text-left shadow-md backdrop-blur-sm hover:bg-[#1B1917] hover:text-white transition-colors group"
                  >
                    <p className="font-mono text-[9px] font-bold text-[#9E562E] group-hover:text-[#F0B48A] leading-none">
                      {isEn ? `LEVEL ${selectedFloor.code}` : `NIVEL ${selectedFloor.code}`}
                    </p>
                    <p className="text-[10px] font-semibold leading-tight whitespace-nowrap mt-0.5">
                      {isEn ? 'View 3D plan →' : 'Ver plano 3D →'}
                    </p>
                  </button>
                )}

                {/* Pines interactivos sobre el plano en corte 3D */}
                {viewMode === 'floor' &&
                  selectedFloor.rooms.map((rm, idx) => {
                    const isActive = activeDetail?.id === rm.id;
                    return (
                      <button
                        key={rm.id}
                        type="button"
                        onClick={() => handleOpenRoomDetail(rm)}
                        style={{ left: `${rm.renderX}%`, top: `${rm.renderY}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-lg transition-all whitespace-nowrap ${
                          isActive
                            ? 'scale-105 border-[#1B1917] bg-[#1B1917] text-white z-20'
                            : 'border-[#B86B3B] bg-white/95 text-[#1B1917] hover:bg-[#B86B3B] hover:text-white z-10'
                        }`}
                      >
                        <span className="font-mono text-[9px] font-bold text-[#B86B3B]">
                          0{idx + 1}
                        </span>
                        <span className="hidden sm:inline">{rm.label}</span>
                      </button>
                    );
                  })}

                {/* Pines interactivos sobre el render de la azotea */}
                {viewMode === 'rooftop' &&
                  localizedRooftop.map((rf, idx) => {
                    const isActive = activeDetail?.id === rf.id;
                    return (
                      <button
                        key={rf.id}
                        type="button"
                        onClick={() => handleOpenRooftopDetail(rf)}
                        style={{ left: `${rf.renderX}%`, top: `${rf.renderY}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-lg transition-all whitespace-nowrap ${
                          isActive
                            ? 'scale-105 border-[#1B1917] bg-[#1B1917] text-white z-20'
                            : 'border-[#B86B3B] bg-white/95 text-[#1B1917] hover:bg-[#B86B3B] hover:text-white z-10'
                        }`}
                      >
                        <span className="font-mono text-[9px] font-bold text-[#587846]">
                          0{idx + 1}
                        </span>
                        <span className="hidden sm:inline">{rf.label}</span>
                      </button>
                    );
                  })}
              </div>

              {/* Controles de zoom/encuadre del render */}
              <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg border border-[#DDD5C5] bg-white/90 p-1 shadow-sm backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => handleZoomDelta(-0.25)}
                  aria-label={isEn ? 'Zoom out' : 'Alejar vista'}
                  className="rounded p-1 text-stone-700 hover:bg-[#EFECE4]"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-1 font-mono text-[10px] font-semibold text-stone-600 tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => handleZoomDelta(0.25)}
                  aria-label={isEn ? 'Zoom in' : 'Acercar vista'}
                  className="rounded p-1 text-stone-700 hover:bg-[#EFECE4]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleResetCamera}
                  aria-label={isEn ? 'Reset framing' : 'Restablecer encuadre'}
                  className="rounded p-1 text-stone-700 hover:bg-[#EFECE4]"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="relative h-full w-full">
              <Orbit3DCanvas
                mood={mood}
                selectedFloorNum={selectedFloorNum}
                viewMode={viewMode}
                onSelectFloor={(num) => setSelectedFloorNum(num)}
              />
              <div className="pointer-events-none absolute bottom-3 right-3 rounded-md bg-[#1B1917]/75 px-2.5 py-1 text-[10px] text-white backdrop-blur-sm">
                {isEn
                  ? 'Drag to rotate 360° · Scroll to zoom · Click a floor'
                  : 'Arrastra para rotar 360° · Rueda para zoom · Toca un nivel'}
              </div>
            </div>
          )}

          {/* Flash de captura */}
          {snapshotFlash && <div className="pointer-events-none absolute inset-0 bg-white/60" />}

          {/* Etiqueta superior del tour / renderizado de video */}
          {tourLabel && (
            <div className="pointer-events-none absolute top-3 left-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B1917]/88 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                <RotateCcw className="h-3 w-3 text-[#F0B48A]" />
                <span>{tourLabel}</span>
              </span>
            </div>
          )}

          {/* Tarjeta flotante del ambiente seleccionado */}
          {activeDetail && (
            <div className="absolute bottom-3 left-3 right-14 sm:right-auto sm:w-72 rounded-xl border border-[#DDD5C5] bg-white/95 p-3 shadow-2xl backdrop-blur-sm text-xs z-30">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold text-[#9E562E]">
                    {activeDetail.areaM2} m² · {activeDetail.tag}
                  </p>
                  <p className="font-bold text-[#1B1917]">{activeDetail.label}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDetail(null)}
                  aria-label={isEn ? 'Close card' : 'Cerrar ficha'}
                  className="rounded p-0.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 aspect-[16/9] w-full overflow-hidden rounded-lg bg-stone-200">
                <img
                  src={activeDetail.image}
                  alt={activeDetail.label}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-2 text-[11px] leading-snug text-stone-600">
                {activeDetail.description}
              </p>
              <p className="mt-1 text-[10px] text-stone-500">
                <strong>{isEn ? 'Finishes:' : 'Acabados:'}</strong> {activeDetail.finishes}
              </p>
            </div>
          )}
        </div>

        {videoNotice && (
          <div className="border-t border-[#DDD5C5] bg-[#FBF4EE] px-4 py-2 text-[11px] text-[#7A3F1F] flex items-center justify-between gap-2">
            <span>{videoNotice}</span>
            <button
              type="button"
              onClick={() => setVideoNotice('')}
              className="text-[#9E562E] font-semibold hover:underline shrink-0"
            >
              {isEn ? 'Close' : 'Cerrar'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
