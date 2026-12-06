import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { 
  RotateCw, 
  Sparkles, 
  Bot, 
  Lightbulb, 
  Utensils, 
  Eye, 
  Maximize2, 
  Camera, 
  Check, 
  Layers,
  ChevronRight,
  ExternalLink
} from "lucide-react";

interface Character3DViewerProps {
  activeScene?: number; // 1 to 7 or free
  onSceneSelect?: (sceneId: number) => void;
  onExploreApp?: () => void;
  speakingCharacter?: "jenish" | "zyro" | null;
  activeSpokenText?: string;
  voiceoverEnabled?: boolean;
}

export default function Character3DViewer({
  activeScene = 1,
  onSceneSelect,
  onExploreApp,
  speakingCharacter = null,
  activeSpokenText = "",
  voiceoverEnabled = true
}: Character3DViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedScene, setSelectedScene] = useState<number>(activeScene);
  const [sunglassesOnHead, setSunglassesOnHead] = useState<boolean>(activeScene === 2);
  const [showPhotoRef, setShowPhotoRef] = useState<boolean>(false);
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [webGlSupported, setWebGlSupported] = useState<boolean>(true);

  // References to animate in render loop
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const jenishGroupRef = useRef<THREE.Group | null>(null);
  const zyroGroupRef = useRef<THREE.Group | null>(null);
  const sunglassesGroupRef = useRef<THREE.Group | null>(null);
  const rightArmGroupRef = useRef<THREE.Group | null>(null);
  const leftArmGroupRef = useRef<THREE.Group | null>(null);
  const lightbulbRef = useRef<THREE.Group | null>(null);
  const floatingFoodRef = useRef<THREE.Group | null>(null);
  const logoHoloRef = useRef<THREE.Group | null>(null);
  const zyroArmRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const speakingCharacterRef = useRef<"jenish" | "zyro" | null>(null);

  // Sync internal scene state when prop changes
  useEffect(() => {
    setSelectedScene(activeScene);
    setSunglassesOnHead(activeScene === 2);
  }, [activeScene]);

  // Sync speaking character for the 60fps render loop
  useEffect(() => {
    speakingCharacterRef.current = speakingCharacter;
  }, [speakingCharacter]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect WebGL capability
    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl");
      if (!gl) {
        setWebGlSupported(false);
        return;
      }
    } catch {
      setWebGlSupported(false);
      return;
    }

    // 1. SCENE SETUP
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e131b);
    sceneRef.current = scene;

    // 2. CAMERA SETUP
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.3, 4.2);

    // 3. RENDERER SETUP
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. ENVIRONMENT MAP (PBR Image Based Lighting)
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();
      const roomEnv = new RoomEnvironment();
      scene.environment = pmremGenerator.fromScene(roomEnv).texture;
      pmremGenerator.dispose();
    } catch (e) {
      console.warn("RoomEnvironment fallback to standard lights", e);
    }

    // 5. LIGHTING (Studio Key, Fill, Rim & Emissive)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    // Key Light (Warm Sunlight)
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.8);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.001;
    scene.add(keyLight);

    // Fill Light (Cool Teal Ambient)
    const fillLight = new THREE.DirectionalLight(0x00e5ff, 0.8);
    fillLight.position.set(-4, 3, -2);
    scene.add(fillLight);

    // Rim Light (Orange Accent highlight)
    const rimLight = new THREE.DirectionalLight(0xff6b35, 1.2);
    rimLight.position.set(0, 4, -4);
    scene.add(rimLight);

    // 6. CONTACT SHADOW FLOOR
    const groundCanvas = document.createElement("canvas");
    groundCanvas.width = 256;
    groundCanvas.height = 256;
    const gCtx = groundCanvas.getContext("2d");
    if (gCtx) {
      const radGrad = gCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
      radGrad.addColorStop(0, "rgba(0, 0, 0, 0.7)");
      radGrad.addColorStop(0.5, "rgba(0, 0, 0, 0.25)");
      radGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      gCtx.fillStyle = radGrad;
      gCtx.fillRect(0, 0, 256, 256);
    }
    const groundTexture = new THREE.CanvasTexture(groundCanvas);
    const groundGeo = new THREE.PlaneGeometry(5, 5);
    const groundMat = new THREE.MeshBasicMaterial({
      map: groundTexture,
      transparent: true,
      depthWrite: false
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -1.0;
    scene.add(groundMesh);

    // Circular Tech Stage Rim
    const stageGeo = new THREE.CylinderGeometry(2.0, 2.1, 0.08, 48);
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0x161d2a,
      roughness: 0.4,
      metalness: 0.6
    });
    const stageMesh = new THREE.Mesh(stageGeo, stageMat);
    stageMesh.position.y = -1.04;
    stageMesh.receiveShadow = true;
    scene.add(stageMesh);

    // Glowing Neon Ring on Stage Edge
    const ringGeo = new THREE.TorusGeometry(2.02, 0.02, 16, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = -1.0;
    scene.add(ringMesh);

    // -------------------------------------------------------------
    // 7. PROCEDURAL CHARACTER: JENISH SAPKOTA (PHOTO LIKENESS)
    // -------------------------------------------------------------
    const jenishGroup = new THREE.Group();
    jenishGroupRef.current = jenishGroup;
    scene.add(jenishGroup);

    // Shared Character Materials
    // Skin: Warm South Asian natural complexion matching photo
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd99b70,
      roughness: 0.55,
      metalness: 0.05
    });

    // Hair: Jet black glossy hair
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x151515,
      roughness: 0.35,
      metalness: 0.15
    });

    // Hair fade (dark charcoal tone)
    const hairFadeMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.7,
      metalness: 0.05
    });

    // Dark Olive-Green Quilted Jacket (matching exact photo)
    const jacketMat = new THREE.MeshStandardMaterial({
      color: 0x3d4b39, // Olive Green
      roughness: 0.65,
      metalness: 0.12
    });

    // Dark zipper & trim
    const zipperMat = new THREE.MeshStandardMaterial({
      color: 0x1e241c,
      roughness: 0.3,
      metalness: 0.7
    });

    // Trousers
    const pantMat = new THREE.MeshStandardMaterial({
      color: 0x1b1f24,
      roughness: 0.8,
      metalness: 0.05
    });

    // Shoes
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0xff6b35, // Orange accent
      roughness: 0.4,
      metalness: 0.1
    });
    const soleMat = new THREE.MeshStandardMaterial({
      color: 0xf0f0f0,
      roughness: 0.3,
      metalness: 0.05
    });

    // Head Group
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.82, 0);

    // Head base (slightly elongated rounded jaw)
    const headGeo = new THREE.SphereGeometry(0.24, 32, 28);
    headGeo.scale(1, 1.15, 0.95);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    // Stylized Ears
    const earGeo = new THREE.SphereGeometry(0.065, 16, 16);
    earGeo.scale(0.5, 1.2, 0.8);
    const leftEar = new THREE.Mesh(earGeo, skinMat);
    leftEar.position.set(-0.25, 0, -0.05);
    leftEar.rotation.y = -0.2;
    headGroup.add(leftEar);

    const rightEar = leftEar.clone();
    rightEar.position.set(0.25, 0, -0.05);
    rightEar.rotation.y = 0.2;
    headGroup.add(rightEar);

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.18, 20);
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.position.set(0, -0.24, 0);
    neckMesh.castShadow = true;
    headGroup.add(neckMesh);

    // Hair Top (Swept up with faded sides, matching photo)
    const hairTopGeo = new THREE.SphereGeometry(0.25, 24, 20);
    hairTopGeo.scale(1.02, 0.9, 1.05);
    const hairTop = new THREE.Mesh(hairTopGeo, hairMat);
    hairTop.position.set(0, 0.12, -0.02);
    headGroup.add(hairTop);

    // Swept-up fringe crest on top
    const crestGeo = new THREE.ConeGeometry(0.18, 0.22, 16);
    crestGeo.rotateX(Math.PI / 3);
    crestGeo.rotateZ(0.1);
    const hairCrest = new THREE.Mesh(crestGeo, hairMat);
    hairCrest.position.set(0.02, 0.26, 0.08);
    hairCrest.castShadow = true;
    headGroup.add(hairCrest);

    // Hair side fades (low polygon smooth transition)
    const fadeGeo = new THREE.CylinderGeometry(0.25, 0.23, 0.14, 24, 1, true, -Math.PI / 2, Math.PI);
    const hairFade = new THREE.Mesh(fadeGeo, hairFadeMat);
    hairFade.position.set(0, -0.01, -0.01);
    headGroup.add(hairFade);

    // Eyebrows
    const browGeo = new THREE.BoxGeometry(0.08, 0.018, 0.02);
    const leftBrow = new THREE.Mesh(browGeo, hairMat);
    leftBrow.position.set(-0.09, 0.09, 0.23);
    leftBrow.rotation.z = 0.1;
    headGroup.add(leftBrow);

    const rightBrow = leftBrow.clone();
    rightBrow.position.set(0.09, 0.09, 0.23);
    rightBrow.rotation.z = -0.1;
    headGroup.add(rightBrow);

    // Friendly stylized smile / mouth
    const mouthGeo = new THREE.TorusGeometry(0.04, 0.008, 8, 16, Math.PI * 0.8);
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x7a3026 });
    const mouthMesh = new THREE.Mesh(mouthGeo, mouthMat);
    mouthMesh.rotation.z = Math.PI;
    mouthMesh.position.set(0, -0.11, 0.22);
    headGroup.add(mouthMesh);

    // -------------------------------------------------------------
    // SUNGLASSES (Black Rectangular Frame matching photo)
    // -------------------------------------------------------------
    const sunglassesGroup = new THREE.Group();
    sunglassesGroupRef.current = sunglassesGroup;

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x050507,
      roughness: 0.15,
      metalness: 0.85
    });

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a0c10,
      roughness: 0.05,
      metalness: 0.95,
      transmission: 0.3,
      reflectivity: 0.9
    });

    // Rectangular frame rim (left & right)
    const lensFrameGeo = new THREE.BoxGeometry(0.095, 0.065, 0.02);
    const leftFrame = new THREE.Mesh(lensFrameGeo, frameMat);
    leftFrame.position.set(-0.085, 0.03, 0.245);
    sunglassesGroup.add(leftFrame);

    const rightFrame = leftFrame.clone();
    rightFrame.position.set(0.085, 0.03, 0.245);
    sunglassesGroup.add(rightFrame);

    // Lenses
    const lensGeo = new THREE.BoxGeometry(0.085, 0.055, 0.015);
    const leftLens = new THREE.Mesh(lensGeo, lensMat);
    leftLens.position.set(-0.085, 0.03, 0.25);
    sunglassesGroup.add(leftLens);

    const rightLens = leftLens.clone();
    rightLens.position.set(0.085, 0.03, 0.25);
    sunglassesGroup.add(rightLens);

    // Bridge between lenses
    const bridgeGeo = new THREE.BoxGeometry(0.05, 0.015, 0.015);
    const bridgeMesh = new THREE.Mesh(bridgeGeo, frameMat);
    bridgeMesh.position.set(0, 0.04, 0.245);
    sunglassesGroup.add(bridgeMesh);

    // Temples / Side arms
    const templeGeo = new THREE.BoxGeometry(0.01, 0.015, 0.26);
    const leftTemple = new THREE.Mesh(templeGeo, frameMat);
    leftTemple.position.set(-0.14, 0.03, 0.12);
    leftTemple.rotation.y = 0.05;
    sunglassesGroup.add(leftTemple);

    const rightTemple = leftTemple.clone();
    rightTemple.position.set(0.14, 0.03, 0.12);
    rightTemple.rotation.y = -0.05;
    sunglassesGroup.add(rightTemple);

    // Position sunglasses on face or head
    if (sunglassesOnHead) {
      sunglassesGroup.position.set(0, 0.24, -0.02);
      sunglassesGroup.rotation.x = -0.35;
    } else {
      sunglassesGroup.position.set(0, 0, 0);
      sunglassesGroup.rotation.x = 0;
    }
    headGroup.add(sunglassesGroup);
    jenishGroup.add(headGroup);

    // -------------------------------------------------------------
    // TORSO: DARK OLIVE-GREEN QUILTED ZIP-UP JACKET
    // -------------------------------------------------------------
    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.28, 0);

    // Main jacket body (tapered athletic fit)
    const jacketGeo = new THREE.CylinderGeometry(0.26, 0.23, 0.65, 24);
    const jacketMesh = new THREE.Mesh(jacketGeo, jacketMat);
    jacketMesh.castShadow = true;
    jacketMesh.receiveShadow = true;
    torsoGroup.add(jacketMesh);

    // Quilted horizontal ridges
    [-0.15, -0.02, 0.12].forEach((yOffset) => {
      const quiltGeo = new THREE.TorusGeometry(0.255, 0.01, 8, 24);
      const quiltMesh = new THREE.Mesh(quiltGeo, zipperMat);
      quiltMesh.rotation.x = Math.PI / 2;
      quiltMesh.position.y = yOffset;
      torsoGroup.add(quiltMesh);
    });

    // High Standing Collar (distinctive from photo)
    const collarGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.14, 24, 1, true);
    const collarMesh = new THREE.Mesh(collarGeo, jacketMat);
    collarMesh.position.set(0, 0.36, 0);
    collarMesh.castShadow = true;
    torsoGroup.add(collarMesh);

    // Front Zipper Track
    const zipperTrackGeo = new THREE.BoxGeometry(0.022, 0.64, 0.02);
    const zipperTrack = new THREE.Mesh(zipperTrackGeo, zipperMat);
    zipperTrack.position.set(0, 0, 0.25);
    torsoGroup.add(zipperTrack);

    // Metallic Zipper Pull Tab
    const pullGeo = new THREE.BoxGeometry(0.015, 0.035, 0.01);
    const pullMat = new THREE.MeshStandardMaterial({ color: 0xbbbbbb, metalness: 0.9, roughness: 0.2 });
    const pullMesh = new THREE.Mesh(pullGeo, pullMat);
    pullMesh.position.set(0, 0.18, 0.265);
    torsoGroup.add(pullMesh);

    // Chest Logo Accent / Badge (subtle olive logo like in photo)
    const logoBadgeGeo = new THREE.BoxGeometry(0.05, 0.02, 0.005);
    const logoBadgeMat = new THREE.MeshBasicMaterial({ color: 0x7c8e6a });
    const logoBadge = new THREE.Mesh(logoBadgeGeo, logoBadgeMat);
    logoBadge.position.set(0.11, 0.14, 0.252);
    torsoGroup.add(logoBadge);

    jenishGroup.add(torsoGroup);

    // -------------------------------------------------------------
    // ARMS & HANDS
    // -------------------------------------------------------------
    // Left Arm
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(-0.31, 0.52, 0);
    const sleeveGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.48, 16);
    const leftSleeve = new THREE.Mesh(sleeveGeo, jacketMat);
    leftSleeve.position.set(0, -0.24, 0);
    leftSleeve.castShadow = true;
    leftArmGroup.add(leftSleeve);

    // Left Hand
    const handGeo = new THREE.SphereGeometry(0.065, 16, 16);
    handGeo.scale(0.8, 1, 0.6);
    const leftHand = new THREE.Mesh(handGeo, skinMat);
    leftHand.position.set(0, -0.52, 0);
    leftHand.castShadow = true;
    leftArmGroup.add(leftHand);
    leftArmGroupRef.current = leftArmGroup;
    jenishGroup.add(leftArmGroup);

    // Right Arm
    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(0.31, 0.52, 0);
    const rightSleeve = leftSleeve.clone();
    rightArmGroup.add(rightSleeve);
    const rightHand = leftHand.clone();
    rightArmGroup.add(rightHand);
    rightArmGroupRef.current = rightArmGroup;
    jenishGroup.add(rightArmGroup);

    // -------------------------------------------------------------
    // LEGS & MODERN SNEAKERS
    // -------------------------------------------------------------
    const legsGroup = new THREE.Group();
    legsGroup.position.set(0, -0.05, 0);

    // Left Leg
    const legGeo = new THREE.CylinderGeometry(0.09, 0.075, 0.68, 16);
    const leftLeg = new THREE.Mesh(legGeo, pantMat);
    leftLeg.position.set(-0.12, -0.34, 0);
    leftLeg.castShadow = true;
    legsGroup.add(leftLeg);

    // Right Leg
    const rightLeg = leftLeg.clone();
    rightLeg.position.set(0.12, -0.34, 0);
    legsGroup.add(rightLeg);

    // Sneakers
    const sneakerGeo = new THREE.BoxGeometry(0.12, 0.1, 0.24);
    const leftSneaker = new THREE.Mesh(sneakerGeo, shoeMat);
    leftSneaker.position.set(-0.12, -0.74, 0.04);
    leftSneaker.castShadow = true;
    legsGroup.add(leftSneaker);

    const rightSneaker = leftSneaker.clone();
    rightSneaker.position.set(0.12, -0.74, 0.04);
    legsGroup.add(rightSneaker);

    // White Soles
    const soleGeo = new THREE.BoxGeometry(0.125, 0.035, 0.25);
    const leftSole = new THREE.Mesh(soleGeo, soleMat);
    leftSole.position.set(-0.12, -0.8, 0.04);
    legsGroup.add(leftSole);

    const rightSole = leftSole.clone();
    rightSole.position.set(0.12, -0.8, 0.04);
    legsGroup.add(rightSole);

    jenishGroup.add(legsGroup);

    // Default position of Jenish
    jenishGroup.position.set(-0.45, 0, 0);

    // -------------------------------------------------------------
    // 8. PROCEDURAL 3D COMPANION ROBOT: ZYRO
    // -------------------------------------------------------------
    const zyroGroup = new THREE.Group();
    zyroGroupRef.current = zyroGroup;

    // Zyro Materials
    const zyroWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.18,
      metalness: 0.1
    });

    const zyroTealMat = new THREE.MeshStandardMaterial({
      color: 0x00bcd4,
      roughness: 0.25,
      metalness: 0.3
    });

    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x091422,
      roughness: 0.1,
      metalness: 0.8
    });

    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const aiCoreGlowMat = new THREE.MeshBasicMaterial({ color: 0x00f5d4 });

    // Zyro Body (Chubby Cute Capsule)
    const zyroBodyGeo = new THREE.CapsuleGeometry(0.24, 0.25, 16, 24);
    const zyroBody = new THREE.Mesh(zyroBodyGeo, zyroWhiteMat);
    zyroBody.castShadow = true;
    zyroGroup.add(zyroBody);

    // Teal belly stripe
    const stripeGeo = new THREE.TorusGeometry(0.242, 0.016, 8, 32);
    const stripeMesh = new THREE.Mesh(stripeGeo, zyroTealMat);
    stripeMesh.rotation.x = Math.PI / 2;
    stripeMesh.position.y = -0.06;
    zyroGroup.add(stripeMesh);

    // Visor / Screen Face
    const zyroVisorGeo = new THREE.CylinderGeometry(0.19, 0.2, 0.14, 24, 1, false, 0, Math.PI);
    const zyroVisor = new THREE.Mesh(zyroVisorGeo, visorMat);
    zyroVisor.rotation.y = Math.PI / 2;
    zyroVisor.position.set(0, 0.08, 0.07);
    zyroGroup.add(zyroVisor);

    // Glowing LED Visor Eyes (Smiling Expressive Arcs)
    const eyeGeo = new THREE.TorusGeometry(0.035, 0.009, 8, 16, Math.PI * 0.9);
    const leftEye = new THREE.Mesh(eyeGeo, eyeGlowMat);
    leftEye.rotation.z = Math.PI;
    leftEye.position.set(-0.07, 0.09, 0.27);
    zyroGroup.add(leftEye);

    const rightEye = leftEye.clone();
    rightEye.position.set(0.07, 0.09, 0.27);
    zyroGroup.add(rightEye);

    // AI Core Chip on Chest (Glowing circular emblem)
    const coreRingGeo = new THREE.TorusGeometry(0.06, 0.01, 8, 24);
    const coreRing = new THREE.Mesh(coreRingGeo, zyroTealMat);
    coreRing.position.set(0, -0.06, 0.24);
    zyroGroup.add(coreRing);

    const coreDiscGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.01, 24);
    const coreDisc = new THREE.Mesh(coreDiscGeo, aiCoreGlowMat);
    coreDisc.rotation.x = Math.PI / 2;
    coreDisc.position.set(0, -0.06, 0.24);
    zyroGroup.add(coreDisc);

    // Cute Antenna on Head
    const antennaStemGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 12);
    const antennaStem = new THREE.Mesh(antennaStemGeo, zyroTealMat);
    antennaStem.position.set(0, 0.38, 0);
    zyroGroup.add(antennaStem);

    const antennaTipGeo = new THREE.SphereGeometry(0.035, 16, 16);
    const antennaTip = new THREE.Mesh(antennaTipGeo, eyeGlowMat);
    antennaTip.position.set(0, 0.45, 0);
    zyroGroup.add(antennaTip);

    // Floating Hover Ring Thruster Base
    const thrusterGeo = new THREE.TorusGeometry(0.18, 0.025, 12, 24);
    const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const thrusterMesh = new THREE.Mesh(thrusterGeo, thrusterMat);
    thrusterMesh.rotation.x = Math.PI / 2;
    thrusterMesh.position.y = -0.32;
    zyroGroup.add(thrusterMesh);

    // Articulated Waving Arm
    const zyroArmGroup = new THREE.Group();
    zyroArmGroup.position.set(0.24, 0.02, 0);
    const zyroArmGeo = new THREE.CapsuleGeometry(0.04, 0.14, 8, 16);
    const zyroArmMesh = new THREE.Mesh(zyroArmGeo, zyroTealMat);
    zyroArmMesh.position.set(0.05, 0.08, 0);
    zyroArmMesh.rotation.z = -0.6;
    zyroArmGroup.add(zyroArmMesh);
    zyroGroup.add(zyroArmGroup);
    zyroArmRef.current = zyroArmGroup;

    // Initial Zyro Placement (Floating next to Jenish)
    zyroGroup.position.set(0.7, 0.45, 0.2);
    scene.add(zyroGroup);

    // -------------------------------------------------------------
    // 9. SCENE PROPS: EUREKA LIGHTBULB (SCENE 3)
    // -------------------------------------------------------------
    const lightbulbGroup = new THREE.Group();
    const bulbGlassGeo = new THREE.SphereGeometry(0.16, 24, 24);
    const bulbGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 0.8,
      transmission: 0.6,
      roughness: 0.1
    });
    const bulbMesh = new THREE.Mesh(bulbGlassGeo, bulbGlassMat);
    lightbulbGroup.add(bulbMesh);

    const bulbBaseGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.1, 16);
    const bulbBaseMat = new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 0.8, roughness: 0.2 });
    const bulbBase = new THREE.Mesh(bulbBaseGeo, bulbBaseMat);
    bulbBase.position.y = -0.16;
    lightbulbGroup.add(bulbBase);

    // Glowing Filament
    const filamentGeo = new THREE.TorusGeometry(0.05, 0.015, 8, 16);
    const filamentMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const filamentMesh = new THREE.Mesh(filamentGeo, filamentMat);
    lightbulbGroup.add(filamentMesh);

    lightbulbGroup.position.set(-0.45, 1.45, 0);
    lightbulbRef.current = lightbulbGroup;
    scene.add(lightbulbGroup);

    // -------------------------------------------------------------
    // 10. SCENE PROPS: FLYING INGREDIENTS & STEAMING MOMO (SCENES 1 & 2)
    // -------------------------------------------------------------
    const foodGroup = new THREE.Group();
    floatingFoodRef.current = foodGroup;

    // Steaming Momo Dumpling
    const momoGeo = new THREE.SphereGeometry(0.12, 16, 16);
    momoGeo.scale(1.2, 0.7, 1.2);
    const momoMat = new THREE.MeshStandardMaterial({ color: 0xffeedd, roughness: 0.6 });
    const momoMesh = new THREE.Mesh(momoGeo, momoMat);
    momoMesh.position.set(0, 0.4, 0.4);
    foodGroup.add(momoMesh);

    // Colorful Flying Spices (Red chili, Yellow turmeric, Green herbs)
    const spiceColors = [0xff4d4d, 0xffb703, 0x52b788, 0xff758f];
    const flyingSpices: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const spiceGeo = new THREE.DodecahedronGeometry(0.04 + Math.random() * 0.03);
      const spiceMat = new THREE.MeshStandardMaterial({
        color: spiceColors[i % spiceColors.length],
        roughness: 0.5
      });
      const sMesh = new THREE.Mesh(spiceGeo, spiceMat);
      const angle = (i / 16) * Math.PI * 2;
      const radius = 0.9 + Math.random() * 0.4;
      sMesh.position.set(Math.cos(angle) * radius, 0.2 + (Math.random() - 0.5) * 0.8, Math.sin(angle) * radius);
      foodGroup.add(sMesh);
      flyingSpices.push(sMesh);
    }
    scene.add(foodGroup);

    // -------------------------------------------------------------
    // 11. SCENE PROPS: FOODIE NEPAL APP HOLOGRAM (SCENE 7)
    // -------------------------------------------------------------
    const logoGroup = new THREE.Group();
    logoHoloRef.current = logoGroup;

    // Glowing Hologram Disc
    const holoDiscGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.02, 32);
    const holoDiscMat = new THREE.MeshStandardMaterial({
      color: 0x0f2027,
      emissive: 0xff6b35,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      metalness: 0.5
    });
    const holoDisc = new THREE.Mesh(holoDiscGeo, holoDiscMat);
    holoDisc.rotation.x = Math.PI / 4;
    logoGroup.add(holoDisc);

    // Outer Neon Ring
    const holoRingGeo = new THREE.TorusGeometry(0.46, 0.015, 12, 32);
    const holoRingMat = new THREE.MeshBasicMaterial({ color: 0xff6b35 });
    const holoRing = new THREE.Mesh(holoRingGeo, holoRingMat);
    holoRing.rotation.x = Math.PI / 4;
    logoGroup.add(holoRing);

    // Nepali Momo Emblem in 3D center
    const centerMomoGeo = new THREE.SphereGeometry(0.16, 20, 20);
    centerMomoGeo.scale(1.2, 0.8, 1.2);
    const centerMomoMat = new THREE.MeshStandardMaterial({
      color: 0xff8c42,
      roughness: 0.3,
      metalness: 0.2
    });
    const centerMomo = new THREE.Mesh(centerMomoGeo, centerMomoMat);
    centerMomo.position.set(0, 0, 0.06);
    logoGroup.add(centerMomo);

    logoGroup.position.set(0, 0.5, 0.5);
    scene.add(logoGroup);

    // -------------------------------------------------------------
    // 12. AMBIENT PARTICLES (STEAM & TECH SPARKS)
    // -------------------------------------------------------------
    const particleCount = 60;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 4;
      pPositions[i * 3 + 1] = Math.random() * 2.5 - 0.8;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x00e5ff,
      size: 0.035,
      transparent: true,
      opacity: 0.6
    });
    const particleSystem = new THREE.Points(pGeo, pMat);
    particlesRef.current = particleSystem;
    scene.add(particleSystem);

    // -------------------------------------------------------------
    // 13. ORBIT CONTROLS
    // -------------------------------------------------------------
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 2.0;
    controls.maxDistance = 6.0;
    controls.maxPolarAngle = Math.PI / 2 + 0.05; // Don't flip below stage
    controls.target.set(0, 0.4, 0);
    controlsRef.current = controls;

    // -------------------------------------------------------------
    // 14. ANIMATION LOOP
    // -------------------------------------------------------------
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Floating hover & Voiceover-reactive motion for Zyro
      if (zyroGroupRef.current) {
        const isZyroTalking = speakingCharacterRef.current === "zyro";
        const floatSpeed = isZyroTalking ? 4.2 : 2.2;
        const floatAmp = isZyroTalking ? 0.09 : 0.06;
        zyroGroupRef.current.position.y = 0.45 + Math.sin(elapsed * floatSpeed) * floatAmp;
        zyroGroupRef.current.rotation.y = Math.sin(elapsed * (isZyroTalking ? 1.6 : 0.8)) * (isZyroTalking ? 0.25 : 0.15);
      }

      // Zyro Waving Arm (Excited wave when speaking)
      if (zyroArmRef.current) {
        const isZyroTalking = speakingCharacterRef.current === "zyro";
        const waveSpeed = isZyroTalking ? 10.0 : 6.0;
        const waveAmp = isZyroTalking ? 0.48 : 0.35;
        zyroArmRef.current.rotation.z = Math.sin(elapsed * waveSpeed) * waveAmp - 0.4;
      }

      // Jenish subtle breathing & speaking gesture
      if (jenishGroupRef.current) {
        const isJenishTalking = speakingCharacterRef.current === "jenish";
        jenishGroupRef.current.position.y = Math.sin(elapsed * 1.5) * 0.015;
        if (rightArmGroupRef.current && isJenishTalking) {
          rightArmGroupRef.current.rotation.z = -0.25 + Math.sin(elapsed * 6.5) * 0.12;
        }
      }

      // Rotate Spices / Food in Scene 1
      if (floatingFoodRef.current) {
        floatingFoodRef.current.rotation.y = elapsed * 0.8;
      }

      // Rotate Hologram in Scene 7
      if (logoHoloRef.current) {
        logoHoloRef.current.rotation.z = elapsed * 0.6;
      }

      // Gentle auto-rotation if enabled
      if (isRotating && controlsRef.current) {
        controlsRef.current.autoRotate = true;
        controlsRef.current.autoRotateSpeed = 1.0;
      } else if (controlsRef.current) {
        controlsRef.current.autoRotate = false;
      }

      // Slowly float particles upward
      if (particlesRef.current) {
        const positions = particlesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 1; i < positions.length; i += 3) {
          positions[i] += 0.003;
          if (positions[i] > 2.2) {
            positions[i] = -0.8;
          }
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container || !rendererRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    // CLEANUP
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (rendererRef.current && rendererRef.current.domElement) {
        container.removeChild(rendererRef.current.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update scene specific elements visibility & postures
  useEffect(() => {
    // 1. Food Ingredients visibility
    if (floatingFoodRef.current) {
      floatingFoodRef.current.visible = selectedScene === 1 || selectedScene === 2;
    }

    // 2. Lightbulb visibility (Scene 3)
    if (lightbulbRef.current) {
      lightbulbRef.current.visible = selectedScene === 3;
    }

    // 3. Logo Hologram visibility (Scene 7)
    if (logoHoloRef.current) {
      logoHoloRef.current.visible = selectedScene === 7;
    }

    // 4. Arms gestures based on scene
    if (rightArmGroupRef.current) {
      if (selectedScene === 2) {
        // Tasting momo
        rightArmGroupRef.current.rotation.x = -1.2;
        rightArmGroupRef.current.rotation.z = -0.3;
      } else if (selectedScene === 5 || selectedScene === 6) {
        // Waving/talking to Zyro
        rightArmGroupRef.current.rotation.x = -0.5;
        rightArmGroupRef.current.rotation.z = -0.6;
      } else {
        // Relaxed posture
        rightArmGroupRef.current.rotation.x = 0;
        rightArmGroupRef.current.rotation.z = 0;
      }
    }

    // 5. Sunglasses position (pushed up on head for Scene 2)
    if (sunglassesGroupRef.current) {
      if (sunglassesOnHead || selectedScene === 2) {
        sunglassesGroupRef.current.position.set(0, 0.24, -0.02);
        sunglassesGroupRef.current.rotation.x = -0.35;
      } else {
        sunglassesGroupRef.current.position.set(0, 0, 0);
        sunglassesGroupRef.current.rotation.x = 0;
      }
    }
  }, [selectedScene, sunglassesOnHead]);

  // Handle scene selection
  const handleScenePick = (idx: number) => {
    setSelectedScene(idx);
    setSunglassesOnHead(idx === 2);
    if (onSceneSelect) onSceneSelect(idx);
  };

  // Reset Camera View
  const handleResetCamera = () => {
    if (!controlsRef.current) return;
    controlsRef.current.reset();
  };

  const sceneLabels: { id: number; name: string; icon: any; desc: string }[] = [
    { id: 1, name: "1. Food Flying", icon: Utensils, desc: "Nepali spices converge from all corners" },
    { id: 2, name: "2. Savoring Taste", icon: Sparkles, desc: "Sunglasses pushed up, pure delight" },
    { id: 3, name: "3. Eureka Spark", icon: Lightbulb, desc: "Glowing idea bulb energizes brain" },
    { id: 4, name: "4. High-Tech Lab", icon: Layers, desc: "Stepping into digital innovation" },
    { id: 5, name: "5. Meet Zyro", icon: Bot, desc: "Teaming up with AI Companion Zyro" },
    { id: 6, name: "6. Cook Up App", icon: RotateCw, desc: "'Then let's cook up Foodie Nepal!'" },
    { id: 7, name: "7. App Reveal", icon: Check, desc: "Platform launch & interactive reveal" },
  ];

  return (
    <div className="relative w-full h-[480px] bg-[#0E131B] rounded-2xl overflow-hidden border border-gray-800 shadow-2xl flex flex-col select-none">
      {/* 3D WebGL Canvas Container */}
      <div 
        ref={containerRef} 
        className="w-full h-full relative cursor-grab active:cursor-grabbing"
      />

      {!webGlSupported && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-950/90 text-white p-6 text-center">
          <p className="text-sm text-gray-300">
            WebGL is not enabled on this device/browser. Please view the 2D cinematic story sequence.
          </p>
        </div>
      )}

      {/* Top Floating Badge & Controls */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-20">
        <div className="flex items-center gap-2 pointer-events-auto">
          <span className="px-3 py-1 rounded-full text-xs font-black bg-black/75 backdrop-blur-md text-[#FF8C42] border border-orange-500/40 shadow-lg flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#00E5FF] animate-pulse" />
            <span>Interactive 3D Stage (Three.js)</span>
          </span>

          <span className="hidden sm:inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#161D29]/90 backdrop-blur-md text-gray-300 border border-gray-700">
            Drag to Rotate 360° &bull; Scroll to Zoom
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {/* Reference Photo Toggle */}
          <button
            onClick={() => setShowPhotoRef(!showPhotoRef)}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer shadow-md ${
              showPhotoRef
                ? "bg-orange-500 text-white border-orange-400"
                : "bg-gray-900/80 backdrop-blur-md text-gray-300 hover:text-white border-gray-700"
            }`}
            title="Compare with real uploaded photo of Jenish Sapkota"
          >
            <Camera className="w-3.5 h-3.5 text-[#00E5FF]" />
            <span className="hidden sm:inline">Reference Photo</span>
            <span className="sm:hidden">Photo</span>
          </button>

          {/* Sunglasses Toggle */}
          <button
            onClick={() => setSunglassesOnHead(!sunglassesOnHead)}
            className="p-1.5 px-2 rounded-xl bg-gray-900/80 backdrop-blur-md text-xs font-bold text-gray-300 hover:text-white border border-gray-700 transition-all flex items-center gap-1 cursor-pointer"
            title={sunglassesOnHead ? "Lower sunglasses onto eyes" : "Push sunglasses up on head"}
          >
            <Eye className="w-3.5 h-3.5 text-[#FF6B35]" />
            <span className="hidden md:inline">{sunglassesOnHead ? "Glasses on Eyes" : "Glasses on Head"}</span>
          </button>

          {/* Auto Rotation Toggle */}
          <button
            onClick={() => setIsRotating(!isRotating)}
            className={`p-1.5 rounded-xl text-xs border transition-all cursor-pointer ${
              isRotating 
                ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40" 
                : "bg-gray-900/80 text-gray-400 border-gray-700"
            }`}
            title="Toggle turntable auto-rotation"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRotating ? "animate-spin" : ""}`} />
          </button>

          {/* Reset Camera */}
          <button
            onClick={handleResetCamera}
            className="p-1.5 rounded-xl bg-gray-900/80 backdrop-blur-md text-gray-400 hover:text-white border border-gray-700 transition-all cursor-pointer"
            title="Reset camera view"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Floating Side-by-Side Reference Photo Card (When Toggled) */}
      {showPhotoRef && (
        <div className="absolute top-14 right-3 z-30 max-w-[220px] bg-gray-950/95 backdrop-blur-md p-3 rounded-2xl border border-orange-500/40 shadow-2xl animate-fade-in text-white text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-extrabold text-[#FF8C42] text-[11px] uppercase tracking-wider">
              Real Photo Reference
            </span>
            <button
              onClick={() => setShowPhotoRef(false)}
              className="text-gray-400 hover:text-white text-xs"
            >
              &times;
            </button>
          </div>
          <div className="overflow-hidden rounded-xl border border-gray-700 mb-2">
            <img
              src="/public/assets/aistudio/IMG_20261003_100858_f430d7aa.jpg"
              alt="Jenish Sapkota real photo"
              className="w-full h-36 object-cover"
            />
          </div>
          <p className="text-[10px] text-gray-300 leading-tight">
            Short black hair swept up, faded sides, black rectangular sunglasses, and dark olive-green zip-up jacket.
          </p>
        </div>
      )}

      {/* Floating Dialogue Balloons: Synchronized with Character Voiceover */}
      {(selectedScene === 5 || selectedScene === 6 || (speakingCharacter && activeSpokenText)) && (
        <div className="absolute top-16 left-4 right-4 pointer-events-none z-20 flex justify-between gap-4">
          {/* Jenish Speech Bubble */}
          {(selectedScene === 5 || selectedScene === 6 || speakingCharacter === "jenish") && (
            <div className={`p-2.5 px-3.5 rounded-2xl rounded-tl-none border-2 shadow-xl max-w-[48%] pointer-events-auto transition-all duration-300 ${
              speakingCharacter === "jenish"
                ? "bg-white text-gray-950 border-orange-500 ring-4 ring-orange-500/30 scale-105 shadow-orange-500/30 animate-bounce-subtle"
                : "bg-white/90 text-gray-900 border-orange-400 opacity-90"
            }`}>
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="text-[10px] font-black uppercase text-orange-600 block">Jenish</span>
                {speakingCharacter === "jenish" && (
                  <span className="flex items-end gap-0.5 h-3 text-orange-600">
                    <span className="w-0.5 bg-orange-600 rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
                    <span className="w-0.5 bg-orange-600 rounded-full animate-bounce h-3" style={{ animationDelay: "150ms" }} />
                    <span className="w-0.5 bg-orange-600 rounded-full animate-bounce h-1.5" style={{ animationDelay: "300ms" }} />
                  </span>
                )}
              </div>
              <p className="text-xs font-bold leading-snug">
                {speakingCharacter === "jenish" && activeSpokenText
                  ? activeSpokenText
                  : selectedScene === 5
                  ? "Hey Zyro, how are you?"
                  : selectedScene === 6
                  ? "We need to make something."
                  : activeSpokenText || "Creating something extraordinary!"}
              </p>
            </div>
          )}

          {/* Zyro Speech Bubble */}
          {(selectedScene === 5 || selectedScene === 6 || speakingCharacter === "zyro") && (
            <div className={`p-2.5 px-3.5 rounded-2xl rounded-tr-none border-2 shadow-xl max-w-[48%] pointer-events-auto ml-auto transition-all duration-300 ${
              speakingCharacter === "zyro"
                ? "bg-[#051C2C] text-cyan-200 border-[#00E5FF] ring-4 ring-cyan-400/30 scale-105 shadow-cyan-500/30 animate-pulse-gentle"
                : "bg-[#051C2C]/90 text-cyan-200 border-[#00E5FF]/70 opacity-90"
            }`}>
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="text-[10px] font-black uppercase text-[#00E5FF] flex items-center gap-1">
                  <Bot className="w-3 h-3" />
                  Zyro
                </span>
                {speakingCharacter === "zyro" && (
                  <span className="flex items-end gap-0.5 h-3 text-[#00E5FF]">
                    <span className="w-0.5 bg-[#00E5FF] rounded-full animate-bounce h-2" style={{ animationDelay: "0ms" }} />
                    <span className="w-0.5 bg-[#00E5FF] rounded-full animate-bounce h-3" style={{ animationDelay: "150ms" }} />
                    <span className="w-0.5 bg-[#00E5FF] rounded-full animate-bounce h-1.5" style={{ animationDelay: "300ms" }} />
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-white leading-snug">
                {speakingCharacter === "zyro" && activeSpokenText
                  ? activeSpokenText
                  : selectedScene === 5
                  ? "Doing great, what are we working on today?"
                  : selectedScene === 6
                  ? "Then let's cook up Foodie Nepal!"
                  : activeSpokenText || "All systems online!"}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Floating Reveal CTA for Scene 7 */}
      {selectedScene === 7 && (
        <div className="absolute bottom-16 left-4 right-4 z-20 flex justify-center pointer-events-none">
          <div className="bg-[#0F141C]/90 backdrop-blur-md p-3 px-5 rounded-2xl border border-orange-500/50 shadow-2xl flex items-center gap-3 pointer-events-auto">
            <div>
              <h4 className="text-xs font-black text-white">Foodie Nepal Revealed!</h4>
              <p className="text-[11px] text-gray-300">Ready to explore Nepal's smart dining platform?</p>
            </div>
            {onExploreApp && (
              <button
                onClick={onExploreApp}
                className="px-3.5 py-1.5 rounded-xl bg-[#FF6B35] hover:bg-[#E85D04] text-white text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
              >
                <span>Visit App</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Scene Quick-Switcher Dock */}
      <div className="mt-auto px-3 py-2 bg-[#121824]/95 border-t border-gray-800 flex items-center justify-between gap-1 overflow-x-auto z-20">
        <div className="flex items-center gap-1 sm:gap-2">
          {sceneLabels.map((sc) => {
            const Icon = sc.icon;
            const isSelected = selectedScene === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => handleScenePick(sc.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  isSelected
                    ? "bg-[#FF6B35] text-white shadow-md shadow-orange-500/20"
                    : "bg-gray-800/80 text-gray-300 hover:text-white hover:bg-gray-700"
                }`}
                title={sc.desc}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? "text-white" : "text-[#FF8C42]"}`} />
                <span className="hidden sm:inline">{sc.name}</span>
                <span className="sm:hidden">{sc.id}</span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            setSelectedScene(0); // Free exploration mode
            setSunglassesOnHead(false);
          }}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shrink-0 border ${
            selectedScene === 0
              ? "bg-[#00E5FF]/20 text-[#00E5FF] border-[#00E5FF]/40"
              : "bg-gray-800 text-gray-400 hover:text-gray-200 border-gray-700"
          }`}
          title="Free Turntable 360° Studio Mode"
        >
          <RotateCw className="w-3 h-3" />
          <span className="hidden md:inline">360° Turntable</span>
        </button>
      </div>
    </div>
  );
}
