import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FinishOption, HOTSPOTS, HotspotInfo } from '../data/sonovaData';
import { Layers, RotateCcw, Sparkles } from 'lucide-react';

interface SpeakerStage3DProps {
  finish: FinishOption;
  bassDrive: number; // 0..1
  pulseFreq: number; // 40..120 Hz
  exploded: boolean;
  audioActive: boolean;
  activeHotspot: HotspotInfo | null;
  onSelectHotspot: (spot: HotspotInfo | null) => void;
  onToggleExploded: () => void;
}

interface ProjectedPin {
  spot: HotspotInfo;
  x: number;
  y: number;
  visible: boolean;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Procedural woven carbon-fiber twill texture (albedo + bump) for the 7" woofer cone */
function createCarbonWeaveTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const colCanvas = document.createElement('canvas');
  colCanvas.width = size;
  colCanvas.height = size;
  const ctx = colCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#181A1F';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, size, size);

  const cell = 8;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const shift = ((x / cell + y / cell) % 4) < 2;
      const g = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (shift) {
        g.addColorStop(0, '#2B2F38');
        g.addColorStop(0.5, '#1B1E24');
        g.addColorStop(1, '#101216');
      } else {
        g.addColorStop(0, '#13151A');
        g.addColorStop(0.5, '#262A33');
        g.addColorStop(1, '#1A1C22');
      }
      ctx.fillStyle = g;
      ctx.fillRect(x, y, cell - 1, cell - 1);

      bctx.fillStyle = shift ? '#D8D8D8' : '#787878';
      bctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const map = new THREE.CanvasTexture(colCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);
  return { map, bumpMap };
}

/** Procedural fine brushed metal / matte ceramic micro-grain bump map */
function createBrushedGrainTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const lum = 112 + Math.floor(Math.sin(y * 1.7) * 14 + (Math.random() - 0.5) * 24);
    ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/** Procedural copper voice-coil winding texture */
function createCopperWindingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = '#D97B43';
    ctx.fillRect(0, y, 128, 2);
    ctx.fillStyle = '#6E3514';
    ctx.fillRect(0, y + 2, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural laser-etched top control deck plate with precision dB ticks */
function createTopDeckTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#181A20';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concentric lathe lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let r = 40; r < 245; r += 6) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 36 Precision radial volume tick marks
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 6 === 0;
    const r1 = major ? 172 : 182;
    const r2 = 198;
    ctx.strokeStyle = major ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Crisp laser-etched typography
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '600 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SONOVA  ·  S-01  REFERENCE', 256, 462);
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.font = '500 13px monospace';
  ctx.fillText('ZURICH ACOUSTICS  //  650W GaN', 256, 486);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural soft radial floor contact shadow beneath the plinth */
function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(12, 14, 18, 0.52)');
  grad.addColorStop(0.45, 'rgba(12, 14, 18, 0.24)');
  grad.addColorStop(0.8, 'rgba(12, 14, 18, 0.06)');
  grad.addColorStop(1, 'rgba(12, 14, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/** Rich architectural studio softbox environment for photorealistic metallic & ceramic speculars */
function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#DDD8CE');

  const mats: THREE.Material[] = [];
  const geos: THREE.BufferGeometry[] = [];

  const addSoftbox = (w: number, h: number, pos: [number, number, number], col: string) => {
    const g = new THREE.PlaneGeometry(w, h);
    const m = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...pos);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    geos.push(g);
    mats.push(m);
  };

  addSoftbox(14, 14, [0, 8, 1], '#FFFFFF');
  addSoftbox(5, 13, [-8.5, 2.5, 4.5], '#E6F0FF');
  addSoftbox(5, 13, [8.5, 1.8, 3.5], '#FFF0DF');
  addSoftbox(10, 4, [0, 3.5, -9], '#CBE0FF');
  addSoftbox(12, 12, [0, -7, 0], '#B9B3A8');

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  return rt.texture;
}

/** Helper: machined Torx hex screw head */
function createHexScrew(mat: THREE.Material, radius = 0.022): THREE.Group {
  const g = new THREE.Group();
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.014, 14), mat);
  washer.rotation.x = Math.PI / 2;
  g.add(washer);
  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, 0.018, 6),
    new THREE.MeshStandardMaterial({ color: '#0B0C10', roughness: 0.6, metalness: 0.5 })
  );
  socket.rotation.x = Math.PI / 2;
  socket.position.z = 0.004;
  g.add(socket);
  return g;
}

export const SpeakerStage3D: React.FC<SpeakerStage3DProps> = ({
  finish,
  bassDrive,
  pulseFreq,
  exploded,
  audioActive,
  activeHotspot,
  onSelectHotspot,
  onToggleExploded,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [pins, setPins] = useState<ProjectedPin[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const stateRef = useRef({
    finish,
    bassDrive,
    pulseFreq,
    exploded,
    audioActive,
    activeHotspot,
  });
  stateRef.current = { finish, bassDrive, pulseFreq, exploded, audioActive, activeHotspot };

  const cameraCtrlRef = useRef({
    targetYaw: 0.44,
    targetPitch: 0.17,
    targetDist: 6.35,
    yaw: 0.44,
    pitch: 0.17,
    dist: 6.35,
    dragging: false,
    lastX: 0,
    lastY: 0,
    userInteractedAt: 0,
  });

  useEffect(() => {
    if (activeHotspot) {
      cameraCtrlRef.current.targetYaw = activeHotspot.cameraAngle.yaw;
      cameraCtrlRef.current.targetPitch = activeHotspot.cameraAngle.pitch;
      cameraCtrlRef.current.targetDist = activeHotspot.cameraAngle.distance + 0.9;
      cameraCtrlRef.current.userInteractedAt = performance.now();
    } else {
      cameraCtrlRef.current.targetYaw = 0.44;
      cameraCtrlRef.current.targetPitch = 0.17;
      cameraCtrlRef.current.targetDist = 6.35;
    }
  }, [activeHotspot]);

  const matRefs = useRef<{
    body: THREE.MeshPhysicalMaterial | null;
    baffle: THREE.MeshStandardMaterial | null;
    accent: THREE.MeshStandardMaterial | null;
    waveUniforms: {
      uTime: { value: number };
      uIntensity: { value: number };
      uFreq: { value: number };
      uAccent: { value: THREE.Color };
    } | null;
  }>({ body: null, baffle: null, accent: null, waveUniforms: null });

  useEffect(() => {
    const m = matRefs.current;
    if (m.body) {
      m.body.color.set(finish.bodyColor);
      m.body.roughness = finish.roughness;
      m.body.metalness = finish.metalness;
      m.body.clearcoat = finish.metalness > 0.5 ? 0.35 : 0.18;
    }
    if (m.baffle) {
      m.baffle.color.set(finish.baffleColor);
    }
    if (m.accent) {
      m.accent.color.set(finish.accentColor);
      m.accent.emissive.set(finish.accentColor);
    }
    if (m.waveUniforms) {
      m.waveUniforms.uAccent.value.set(finish.accentColor);
    }
  }, [finish]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(33, width / height, 0.1, 100);
    camera.position.set(2.4, 1.0, 5.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const envTexture = createStudioEnvironment(renderer);
    scene.environment = envTexture;

    // Procedural PBR Textures
    const carbonTex = createCarbonWeaveTextures();
    const brushedTex = createBrushedGrainTexture();
    const copperTex = createCopperWindingTexture();
    const topDeckTex = createTopDeckTexture();
    const shadowTex = createContactShadowTexture();

    // Precision Studio Lighting
    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#D2CBC0', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFDF8', 2.2);
    keyLight.position.set(5.2, 7.0, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#C7DAFF', 0.95);
    fillLight.position.set(-5.5, 3.2, 3.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#FFE5C8', 1.25);
    rimLight.position.set(-3.5, 4.2, -5.8);
    scene.add(rimLight);

    // Master Speaker Root
    const speakerRoot = new THREE.Group();
    speakerRoot.position.y = 0.04;
    speakerRoot.scale.setScalar(0.92);
    scene.add(speakerRoot);

    // === HIGH-CRAFT PBR MATERIALS ===
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(stateRef.current.finish.bodyColor),
      roughness: stateRef.current.finish.roughness,
      metalness: stateRef.current.finish.metalness,
      bumpMap: brushedTex,
      bumpScale: 0.004,
      clearcoat: 0.22,
      clearcoatRoughness: 0.28,
      envMapIntensity: 1.2,
    });
    const baffleMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(stateRef.current.finish.baffleColor),
      roughness: 0.38,
      metalness: 0.35,
      bumpMap: brushedTex,
      bumpScale: 0.003,
    });
    const gunmetalMat = new THREE.MeshStandardMaterial({
      color: '#1E2128',
      roughness: 0.26,
      metalness: 0.88,
      bumpMap: brushedTex,
      bumpScale: 0.003,
      side: THREE.DoubleSide,
    });
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: '#D4D9E2',
      roughness: 0.2,
      metalness: 0.95,
      bumpMap: brushedTex,
      bumpScale: 0.0025,
    });
    const darkAnodizedMat = new THREE.MeshStandardMaterial({
      color: '#14161B',
      roughness: 0.34,
      metalness: 0.78,
    });
    const carbonConeMat = new THREE.MeshStandardMaterial({
      map: carbonTex.map,
      bumpMap: carbonTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.32,
      metalness: 0.35,
      side: THREE.DoubleSide,
    });
    const rubberSurroundMat = new THREE.MeshStandardMaterial({
      color: '#101216',
      roughness: 0.68,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });
    const copperCoilMat = new THREE.MeshStandardMaterial({
      map: copperTex,
      roughness: 0.24,
      metalness: 0.92,
    });
    const goldJackMat = new THREE.MeshStandardMaterial({
      color: '#E5B85B',
      roughness: 0.2,
      metalness: 0.96,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(stateRef.current.finish.accentColor),
      emissive: new THREE.Color(stateRef.current.finish.accentColor),
      emissiveIntensity: 0.7,
      roughness: 0.22,
      metalness: 0.45,
    });
    const topDeckMat = new THREE.MeshStandardMaterial({
      map: topDeckTex,
      roughness: 0.3,
      metalness: 0.65,
    });

    matRefs.current.body = bodyMat;
    matRefs.current.baffle = baffleMat;
    matRefs.current.accent = accentMat;

    // =========================================================================
    // 1. MULTI-PART MONOLITH CABINET CHASSIS + SHADOW GAP + CNC BEZEL
    // =========================================================================
    const chassisGroup = new THREE.Group();

    // Front main shell casting
    const chassisShape = createRoundedRectShape(1.54, 2.54, 0.24);
    const frontShellGeo = new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.065,
      bevelSegments: 10,
    });
    frontShellGeo.center();
    const frontShell = new THREE.Mesh(frontShellGeo, bodyMat);
    frontShell.position.z = 0.22;
    frontShell.castShadow = true;
    frontShell.receiveShadow = true;
    chassisGroup.add(frontShell);

    // Recessed matte dark architectural shadow-gap seam between front & rear castings
    const seamShape = createRoundedRectShape(1.56, 2.56, 0.24);
    const seamGeo = new THREE.ExtrudeGeometry(seamShape, {
      depth: 0.055,
      bevelEnabled: false,
    });
    seamGeo.center();
    const seamMesh = new THREE.Mesh(seamGeo, darkAnodizedMat);
    seamMesh.position.z = -0.11;
    chassisGroup.add(seamMesh);

    // Rear acoustic chamber casting
    const rearShellGeo = new THREE.ExtrudeGeometry(chassisShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.065,
      bevelSegments: 10,
    });
    rearShellGeo.center();
    const rearShell = new THREE.Mesh(rearShellGeo, bodyMat);
    rearShell.position.z = -0.35;
    rearShell.castShadow = true;
    chassisGroup.add(rearShell);

    // Precision brushed titanium perimeter bezel around front opening
    const bezelOuter = createRoundedRectShape(1.42, 2.4, 0.2);
    const bezelHole = createRoundedRectShape(1.31, 2.29, 0.16);
    bezelOuter.holes.push(bezelHole);
    const bezelGeo = new THREE.ExtrudeGeometry(bezelOuter, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    bezelGeo.center();
    const bezelMesh = new THREE.Mesh(bezelGeo, titaniumMat);
    bezelMesh.position.z = 0.575;
    chassisGroup.add(bezelMesh);

    // Recessed side acoustic bass-reflex slot accents on left & right walls
    for (const sx of [-0.835, 0.835]) {
      const sidePort = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.62, 0.09), darkAnodizedMat);
      sidePort.position.set(sx, -0.32, 0.05);
      chassisGroup.add(sidePort);
      const portTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.66, 0.12), titaniumMat);
      portTrim.position.set(sx * 0.996, -0.32, 0.05);
      chassisGroup.add(portTrim);
    }

    speakerRoot.add(chassisGroup);

    // =========================================================================
    // 2. FRONT ACOUSTIC BAFFLE PLATE + MACHINED SCREWS + LED STATUS BAR
    // =========================================================================
    const baffleGroup = new THREE.Group();
    const baffleShape = createRoundedRectShape(1.3, 2.28, 0.155);
    const baffleGeo = new THREE.ExtrudeGeometry(baffleShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 5,
    });
    baffleGeo.center();
    const baffleMesh = new THREE.Mesh(baffleGeo, baffleMat);
    baffleMesh.position.z = 0.57;
    baffleMesh.castShadow = true;
    baffleGroup.add(baffleMesh);

    // 4 Corner CNC Hex Screws on front baffle
    for (const [bx, by] of [
      [-0.54, 1.02],
      [0.54, 1.02],
      [-0.54, -1.02],
      [0.54, -1.02],
    ]) {
      const screw = createHexScrew(titaniumMat, 0.024);
      screw.position.set(bx, by, 0.614);
      baffleGroup.add(screw);
    }

    // Subtle precision LED status slit between tweeter & woofer
    const statusSlit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.014), accentMat);
    statusSlit.position.set(0, 0.34, 0.612);
    baffleGroup.add(statusSlit);

    // Glowing hairline accent ring framing the woofer opening
    const wooferAccentRing = new THREE.Mesh(new THREE.RingGeometry(0.565, 0.585, 72), accentMat);
    wooferAccentRing.position.set(0, -0.34, 0.615);
    baffleGroup.add(wooferAccentRing);

    speakerRoot.add(baffleGroup);

    // =========================================================================
    // 3. ULTRA-DETAILED 7" WOVEN CARBON SUB-WOOFER ASSEMBLY
    // =========================================================================
    const wooferAssembly = new THREE.Group();
    wooferAssembly.position.set(0, -0.34, 0.61);

    // Machined Outer Flange Trim Ring + 6 Radial Bolts
    const flangeRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.545, 0.022, 16, 72),
      titaniumMat
    );
    wooferAssembly.add(flangeRing);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const bolt = createHexScrew(titaniumMat, 0.019);
      bolt.position.set(Math.cos(a) * 0.545, Math.sin(a) * 0.545, 0.018);
      wooferAssembly.add(bolt);
    }

    // Sculpted Half-Roll Santoprene Rubber Surround (LatheGeometry profile)
    const surroundProfile = [
      new THREE.Vector2(0.425, -0.015),
      new THREE.Vector2(0.45, 0.036),
      new THREE.Vector2(0.478, 0.048),
      new THREE.Vector2(0.506, 0.034),
      new THREE.Vector2(0.528, -0.005),
    ];
    const surroundGeo = new THREE.LatheGeometry(surroundProfile, 72);
    surroundGeo.rotateX(Math.PI / 2);
    const surroundMesh = new THREE.Mesh(surroundGeo, rubberSurroundMat);
    wooferAssembly.add(surroundMesh);

    // Deep Concave Woven Carbon-Fiber Cone (LatheGeometry)
    const coneProfile = [
      new THREE.Vector2(0.085, -0.155),
      new THREE.Vector2(0.16, -0.145),
      new THREE.Vector2(0.28, -0.1),
      new THREE.Vector2(0.39, -0.035),
      new THREE.Vector2(0.435, -0.008),
    ];
    const coneGeo = new THREE.LatheGeometry(coneProfile, 72);
    coneGeo.rotateX(Math.PI / 2);
    const coneMesh = new THREE.Mesh(coneGeo, carbonConeMat);
    wooferAssembly.add(coneMesh);

    // Sculpted Bullet-Profile Solid Machined Aluminum Phase Plug
    const plugProfile = [
      new THREE.Vector2(0.0, 0.025),
      new THREE.Vector2(0.038, 0.012),
      new THREE.Vector2(0.072, -0.032),
      new THREE.Vector2(0.098, -0.115),
      new THREE.Vector2(0.105, -0.16),
    ];
    const plugGeo = new THREE.LatheGeometry(plugProfile, 48);
    plugGeo.rotateX(Math.PI / 2);
    const plugMesh = new THREE.Mesh(plugGeo, titaniumMat);
    wooferAssembly.add(plugMesh);

    // Subtle accent copper collar around phase plug base
    const plugCollar = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.009, 12, 48), copperCoilMat);
    plugCollar.position.z = -0.145;
    wooferAssembly.add(plugCollar);

    speakerRoot.add(wooferAssembly);

    // =========================================================================
    // 4. INTERNAL VENTED BASKET, COPPER VOICE COIL & DUAL NEODYMIUM MAGNETS
    //    (Revealed dramatically in Exploded View!)
    // =========================================================================
    const coilGroup = new THREE.Group();
    coilGroup.position.set(0, -0.34, 0.16);

    // Cast-aluminum 6-spoke woofer spider basket
    const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 12, 48), gunmetalMat);
    basketRim.position.z = 0.24;
    coilGroup.add(basketRim);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.24, 0.28), gunmetalMat);
      spoke.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.1);
      spoke.rotation.z = a + Math.PI / 2;
      spoke.rotation.x = 0.42;
      coilGroup.add(spoke);
    }

    // Twin stacked brushed steel pole plates + dark ferrite magnet ring
    const frontPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 48), titaniumMat);
    frontPlate.rotation.x = Math.PI / 2;
    frontPlate.position.z = 0.04;
    coilGroup.add(frontPlate);

    const magnetCore = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.15, 48), darkAnodizedMat);
    magnetCore.rotation.x = Math.PI / 2;
    magnetCore.position.z = -0.055;
    coilGroup.add(magnetCore);

    const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.045, 48), titaniumMat);
    backPlate.rotation.x = Math.PI / 2;
    backPlate.position.z = -0.15;
    coilGroup.add(backPlate);

    // Copper-wound voice coil cylinder extending forward
    const voiceCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.28, 48), copperCoilMat);
    voiceCoil.rotation.x = Math.PI / 2;
    voiceCoil.position.z = 0.18;
    coilGroup.add(voiceCoil);

    speakerRoot.add(coilGroup);

    // =========================================================================
    // 5. PRECISION HYPERBOLIC BERYLLIUM TWEETER WAVEGUIDE
    // =========================================================================
    const tweeterGroup = new THREE.Group();
    tweeterGroup.position.set(0, 0.74, 0.61);

    // Multi-stepped hyperbolic CNC horn flare (LatheGeometry)
    const hornProfile = [
      new THREE.Vector2(0.095, -0.115),
      new THREE.Vector2(0.14, -0.095),
      new THREE.Vector2(0.21, -0.05),
      new THREE.Vector2(0.285, 0.012),
      new THREE.Vector2(0.325, 0.022),
      new THREE.Vector2(0.34, 0.0),
    ];
    const hornGeo = new THREE.LatheGeometry(hornProfile, 64);
    hornGeo.rotateX(Math.PI / 2);
    const hornMesh = new THREE.Mesh(hornGeo, gunmetalMat);
    tweeterGroup.add(hornMesh);

    // Concentric machined aluminum dispersion diffuser rings
    for (const [rr, rz] of [
      [0.325, 0.022],
      [0.24, -0.028],
      [0.165, -0.078],
    ]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.0085, 14, 64), titaniumMat);
      ring.position.z = rz;
      tweeterGroup.add(ring);
    }

    // 4 micro hex bolts securing tweeter waveguide
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const b = createHexScrew(titaniumMat, 0.016);
      b.position.set(Math.cos(a) * 0.365, Math.sin(a) * 0.365, 0.01);
      tweeterGroup.add(b);
    }

    // Pure Beryllium glowing acoustic dome
    const tweeterDome = new THREE.Mesh(new THREE.SphereGeometry(0.096, 36, 28), accentMat);
    tweeterDome.scale.set(1, 1, 0.56);
    tweeterDome.position.z = -0.095;
    tweeterGroup.add(tweeterDome);

    // Sculpted acoustic phase-lens bridge across dome
    const bridgeRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 12, 32), titaniumMat);
    bridgeRing.position.z = -0.015;
    tweeterGroup.add(bridgeRing);
    const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.015, 0.014), titaniumMat);
    bridgeBar.position.z = -0.015;
    tweeterGroup.add(bridgeBar);

    speakerRoot.add(tweeterGroup);

    // =========================================================================
    // 6. CNC-KNURLED TOP ROTARY ENCODER & LASER-ETCHED CONTROL DECK
    // =========================================================================
    const dialGroup = new THREE.Group();
    dialGroup.position.set(0, 1.365, 0.02);

    // Recessed brushed circular deck with laser-etched dB ticks & SONOVA branding
    const deckPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.032, 64), topDeckMat);
    dialGroup.add(deckPlate);

    const deckTrim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.014, 14, 64), titaniumMat);
    deckTrim.rotation.x = Math.PI / 2;
    deckTrim.position.y = 0.014;
    dialGroup.add(deckTrim);

    // Glowing radial LED attenuation ring
    const dialLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.014, 16, 64), accentMat);
    dialLedRing.rotation.x = Math.PI / 2;
    dialLedRing.position.y = 0.025;
    dialGroup.add(dialLedRing);

    // Knurled Aluminum Rotary Knob (rotates dynamically!)
    const knobSubGroup = new THREE.Group();
    knobSubGroup.position.y = 0.09;

    const knobCore = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.135, 48), titaniumMat);
    knobCore.castShadow = true;
    knobSubGroup.add(knobCore);

    const knobTopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.255, 0.025, 48), gunmetalMat);
    knobTopCap.position.y = 0.075;
    knobSubGroup.add(knobTopCap);

    // 32 precision machined vertical knurl ridges around the rotary dial
    const knurlGeo = new THREE.BoxGeometry(0.014, 0.12, 0.018);
    for (let k = 0; k < 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const ridge = new THREE.Mesh(knurlGeo, titaniumMat);
      ridge.position.set(Math.cos(a) * 0.264, 0, Math.sin(a) * 0.264);
      ridge.rotation.y = -a;
      knobSubGroup.add(ridge);
    }

    // Illuminated precision pointer bar on top of knob
    const dialPointer = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.12), accentMat);
    dialPointer.position.set(0, 0.092, 0.1);
    knobSubGroup.add(dialPointer);
    dialGroup.add(knobSubGroup);

    // Tactile side capacitive buttons flanking the dial
    for (const bx of [-0.42, 0.42]) {
      const capBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.028, 20), titaniumMat);
      capBtn.position.set(bx, 0.022, 0);
      dialGroup.add(capBtn);
    }

    speakerRoot.add(dialGroup);

    // =========================================================================
    // 7. REAR EXTRUDED COOLING HEATSINK + STUDIO XLR / OPTICAL I/O PLATE
    // =========================================================================
    const rearGroup = new THREE.Group();
    rearGroup.position.set(0, 0, -0.61);

    const rearBackPlate = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.04, 0.045), darkAnodizedMat);
    rearGroup.add(rearBackPlate);

    // 13 Precision Extruded Anodized Cooling Fins (upper 70%)
    for (let i = -6; i <= 6; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 1.38, 0.13), gunmetalMat);
      fin.position.set(i * 0.084, 0.26, -0.075);
      rearGroup.add(fin);
    }

    // Recessed Lower Studio I/O Plate (XLR, Gold RCA, Optical, Power Switch)
    const ioPlate = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.03), gunmetalMat);
    ioPlate.position.set(0, -0.72, -0.025);
    rearGroup.add(ioPlate);

    // Balanced XLR socket
    const xlrRing = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 24), titaniumMat);
    xlrRing.rotation.x = Math.PI / 2;
    xlrRing.position.set(-0.34, -0.72, -0.04);
    rearGroup.add(xlrRing);

    // Twin Gold-Plated RCA / Coax jacks
    for (const gx of [-0.08, 0.06]) {
      const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.055, 18), goldJackMat);
      jack.rotation.x = Math.PI / 2;
      jack.position.set(gx, -0.72, -0.045);
      rearGroup.add(jack);
    }

    // Power IEC & red/accent rocker switch
    const pwrBlock = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), darkAnodizedMat);
    pwrBlock.position.set(0.32, -0.72, -0.04);
    rearGroup.add(pwrBlock);

    speakerRoot.add(rearGroup);

    // =========================================================================
    // 8. ARCHITECTURAL FLOATING MONOLITH PEDESTAL STAND + ISOLATION FEET
    // =========================================================================
    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(0, -1.48, 0);

    // Heavy machined circular base plinth with chamfered titanium trim ring
    const plinthBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.92, 0.11, 64),
      darkAnodizedMat
    );
    plinthBase.receiveShadow = true;
    plinthBase.castShadow = true;
    plinthGroup.add(plinthBase);

    const plinthTrim = new THREE.Mesh(new THREE.TorusGeometry(0.855, 0.015, 14, 64), titaniumMat);
    plinthTrim.rotation.x = Math.PI / 2;
    plinthTrim.position.y = 0.05;
    plinthGroup.add(plinthTrim);

    // Twin sculpted angled CNC aluminum neck struts
    for (const sx of [-0.26, 0.26]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.36), titaniumMat);
      strut.position.set(sx, 0.14, 0);
      strut.rotation.z = sx > 0 ? 0.14 : -0.14;
      strut.castShadow = true;
      plinthGroup.add(strut);
    }

    // 4 Elastomer acoustic isolation puck feet underneath plinth
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + Math.PI / 4;
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.045, 20), rubberSurroundMat);
      foot.position.set(Math.cos(a) * 0.68, -0.07, Math.sin(a) * 0.68);
      plinthGroup.add(foot);
    }

    speakerRoot.add(plinthGroup);

    // Soft studio contact shadow right beneath base plinth
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 3.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -1.49;
    scene.add(contactShadow);

    // =========================================================================
    // 9. REFINED GLSL ACOUSTIC PRESSURE-WAVE STUDIO FLOOR
    // =========================================================================
    const waveUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0.65 },
      uFreq: { value: 64.0 },
      uAccent: { value: new THREE.Color(stateRef.current.finish.accentColor) },
    };
    matRefs.current.waveUniforms = waveUniforms;

    const waveFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 11, 1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: waveUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uIntensity;
          uniform float uFreq;
          uniform vec3 uAccent;
          varying vec2 vUv;

          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float d = length(p);
            float speed = 1.5 + (uFreq - 40.0) * 0.022;
            float wave = sin(d * 28.0 - uTime * speed * 2.8);
            float rings = smoothstep(0.84, 0.99, wave);
            float softRing = smoothstep(0.45, 0.95, wave) * 0.1;

            float innerMask = smoothstep(0.16, 0.28, d);
            float edgeFade = smoothstep(0.96, 0.25, d);
            float alpha = (rings * 0.28 + softRing) * innerMask * edgeFade * (0.3 + uIntensity * 0.72);
            vec3 col = mix(vec3(0.1, 0.12, 0.16), uAccent, 0.78);

            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.42));
          }
        `,
      })
    );
    waveFloor.rotation.x = -Math.PI / 2;
    waveFloor.position.y = -1.5;
    scene.add(waveFloor);

    // Pointer Drag-to-Orbit Handlers
    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      cameraCtrlRef.current.dragging = true;
      cameraCtrlRef.current.lastX = e.clientX;
      cameraCtrlRef.current.lastY = e.clientY;
      cameraCtrlRef.current.userInteractedAt = performance.now();
      setIsDragging(true);
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!cameraCtrlRef.current.dragging) return;
      const dx = e.clientX - cameraCtrlRef.current.lastX;
      const dy = e.clientY - cameraCtrlRef.current.lastY;
      cameraCtrlRef.current.lastX = e.clientX;
      cameraCtrlRef.current.lastY = e.clientY;
      cameraCtrlRef.current.targetYaw -= dx * 0.008;
      cameraCtrlRef.current.targetPitch = Math.max(
        -0.3,
        Math.min(0.85, cameraCtrlRef.current.targetPitch + dy * 0.006)
      );
      cameraCtrlRef.current.userInteractedAt = performance.now();
    };

    const onPointerUp = (e: PointerEvent) => {
      cameraCtrlRef.current.dragging = false;
      setIsDragging(false);
      if (dom.hasPointerCapture(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 580;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const tmpVec = new THREE.Vector3();
    let explodeLerp = 0;
    let frameId = 0;
    let lastPinSync = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;
      const ctrl = cameraCtrlRef.current;

      if (!ctrl.dragging && !st.activeHotspot && performance.now() - ctrl.userInteractedAt > 2600) {
        ctrl.targetYaw = 0.44 + Math.sin(elapsed * 0.3) * 0.26;
        ctrl.targetPitch = 0.17 + Math.cos(elapsed * 0.24) * 0.045;
      }

      ctrl.yaw += (ctrl.targetYaw - ctrl.yaw) * 0.075;
      ctrl.pitch += (ctrl.targetPitch - ctrl.pitch) * 0.075;
      const desiredDist = ctrl.targetDist + (st.exploded && !st.activeHotspot ? 0.85 : 0);
      ctrl.dist += (desiredDist - ctrl.dist) * 0.075;

      camera.position.x = Math.sin(ctrl.yaw) * Math.cos(ctrl.pitch) * ctrl.dist;
      camera.position.y = Math.sin(ctrl.pitch) * ctrl.dist + 0.08;
      camera.position.z = Math.cos(ctrl.yaw) * Math.cos(ctrl.pitch) * ctrl.dist;
      camera.lookAt(0, 0.02, 0);

      // Smooth Exploded View Choreography
      const targetExplode = st.exploded ? 1 : 0;
      explodeLerp += (targetExplode - explodeLerp) * 0.085;

      baffleGroup.position.z = explodeLerp * 0.46;
      coilGroup.position.z = 0.16 + explodeLerp * 0.38;
      tweeterGroup.position.z = 0.61 + explodeLerp * 0.92;
      dialGroup.position.y = 1.365 + explodeLerp * 0.45;
      rearGroup.position.z = -0.61 - explodeLerp * 0.58;
      plinthGroup.position.y = -1.48 - explodeLerp * 0.24;

      // Dynamic woofer cone excursion
      const beatRate = 1.6 + (st.pulseFreq - 40) * 0.035;
      const pulseWave = Math.pow(Math.max(0, Math.sin(elapsed * beatRate * Math.PI)), 2);
      const excursion = (0.012 + st.bassDrive * 0.064) * pulseWave * (st.audioActive ? 1.25 : 0.92);
      wooferAssembly.position.z = 0.61 + explodeLerp * 1.05 + excursion;
      const coneScale = 1 + excursion * 0.32;
      coneMesh.scale.set(coneScale, coneScale, 1);

      // Precision rotary encoder knob rotation
      knobSubGroup.rotation.y = elapsed * 0.32 + st.bassDrive * 1.6;
      accentMat.emissiveIntensity = 0.52 + pulseWave * st.bassDrive * 0.82;

      waveUniforms.uTime.value = elapsed;
      waveUniforms.uIntensity.value = st.bassDrive * (st.audioActive ? 1.15 : 0.82);
      waveUniforms.uFreq.value = st.pulseFreq;

      renderer.render(scene, camera);

      const now = performance.now();
      if (now - lastPinSync > 42) {
        lastPinSync = now;
        const cw = container.clientWidth || 640;
        const ch = container.clientHeight || 580;
        const nextPins: ProjectedPin[] = HOTSPOTS.map((spot) => {
          tmpVec.set(spot.position[0], spot.position[1], spot.position[2]);
          if (spot.id === 'tweeter') tmpVec.z += explodeLerp * 0.92;
          if (spot.id === 'woofer') tmpVec.z += explodeLerp * 1.05;
          if (spot.id === 'dial') tmpVec.y += explodeLerp * 0.45;
          if (spot.id === 'heatsink') tmpVec.z -= explodeLerp * 0.58;
          tmpVec.multiplyScalar(0.92);
          tmpVec.y += speakerRoot.position.y;
          tmpVec.project(camera);
          const x = (tmpVec.x * 0.5 + 0.5) * cw;
          const y = (-tmpVec.y * 0.5 + 0.5) * ch;
          const visible = tmpVec.z < 1 && x > 24 && x < cw - 24 && y > 24 && y < ch - 24;
          return { spot, x, y, visible };
        });
        setPins(nextPins);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      carbonTex.map.dispose();
      carbonTex.bumpMap.dispose();
      brushedTex.dispose();
      copperTex.dispose();
      topDeckTex.dispose();
      shadowTex.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div className="relative h-[500px] sm:h-[560px] lg:h-[620px] w-full rounded-[32px] bg-[#E8E4DA] border border-[#121316]/10 overflow-hidden shadow-[0_24px_64px_rgba(18,19,22,0.08)] swiss-grid-bg select-none">
      {/* Top Studio Stage Controls */}
      <div className="absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3F1EC]/92 backdrop-blur-md border border-[#121316]/10 text-xs font-mono tracking-wider text-[#121316]/80">
          <span className="h-2 w-2 rounded-full bg-[#1A4BFF] animate-pulse" />
          LIVE WEBGL STAGE · DRAG TO ORBIT
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleExploded}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-all cursor-pointer shadow-sm ${
              exploded
                ? 'bg-[#1A4BFF] text-white shadow-[#1A4BFF]/30'
                : 'bg-[#F3F1EC]/92 text-[#121316] border border-[#121316]/12 hover:bg-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {exploded ? 'Assemble View' : 'Exploded View'}
          </button>

          {activeHotspot && (
            <button
              type="button"
              onClick={() => onSelectHotspot(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#121316] text-white hover:bg-[#1A4BFF] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Cam
            </button>
          )}
        </div>
      </div>

      {/* Three.js Canvas Mount */}
      <div
        ref={mountRef}
        className={`w-full h-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      />

      {/* Projected 3D Interactive Hotspot Pins */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {pins.map(({ spot, x, y, visible }) => {
          if (!visible) return null;
          const isActive = activeHotspot?.id === spot.id;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => onSelectHotspot(isActive ? null : spot)}
              style={{ transform: `translate(${x - 16}px, ${y - 16}px)` }}
              className={`pointer-events-auto absolute top-0 left-0 w-8 h-8 rounded-full flex items-center justify-center font-mono text-[10px] font-semibold transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-[#1A4BFF] text-white scale-115 shadow-[0_0_0_6px_rgba(26,75,255,0.22)]'
                  : 'bg-[#F3F1EC]/95 text-[#121316] border border-[#121316]/25 hover:bg-[#121316] hover:text-white shadow-md'
              }`}
              title={spot.label}
            >
              {spot.index}
            </button>
          );
        })}
      </div>

      {/* Active Hotspot Telemetry Card */}
      {activeHotspot && (
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-80 z-20 p-4 rounded-2xl bg-[#F3F1EC]/95 backdrop-blur-xl border border-[#121316]/12 shadow-xl">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-mono text-[11px] font-semibold text-[#1A4BFF] tracking-wider">
              NODE {activeHotspot.index} · {activeHotspot.metric}
            </span>
            <button
              type="button"
              onClick={() => onSelectHotspot(null)}
              className="text-xs font-mono text-[#121316]/50 hover:text-[#121316] cursor-pointer"
            >
              ESC
            </button>
          </div>
          <h4 className="text-sm font-bold text-[#121316] mb-1">{activeHotspot.label}</h4>
          <p className="text-xs leading-relaxed text-[#121316]/72">{activeHotspot.description}</p>
        </div>
      )}

      {/* Bottom Finish Badge */}
      {!activeHotspot && (
        <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3F1EC]/90 backdrop-blur-md border border-[#121316]/10 text-xs font-mono text-[#121316]/75">
            <Sparkles className="w-3.5 h-3.5 text-[#1A4BFF]" />
            FINISH: {finish.name.toUpperCase()} ({finish.code})
          </div>
          <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121316] text-white text-xs font-mono">
            CLICK PINS 01–04 TO INSPECT
          </div>
        </div>
      )}
    </div>
  );
};
