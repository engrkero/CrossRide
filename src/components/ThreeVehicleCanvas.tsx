import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FleetTier } from '../types';
import { Eye, RotateCw, Sparkles, Shield, Cpu, Zap } from 'lucide-react';

interface ThreeVehicleCanvasProps {
  tier: FleetTier;
  wireframeMode?: boolean;
  speedKmH?: number;
  interactive?: boolean;
  accentColor?: string;
  className?: string;
  showLidarScan?: boolean;
}

export const ThreeVehicleCanvas: React.FC<ThreeVehicleCanvasProps> = ({
  tier,
  wireframeMode = false,
  speedKmH = 0,
  interactive = true,
  className = '',
  showLidarScan = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isRotating, setIsRotating] = useState(true);
  const [wireframe, setWireframe] = useState(wireframeMode);
  const [lidar, setLidar] = useState(showLidarScan);
  const [headlightsOn, setHeadlightsOn] = useState(true);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const carGroupRef = useRef<THREE.Group | null>(null);
  const wheelsRef = useRef<THREE.Mesh[]>([]);
  const lidarBeamRef = useRef<THREE.Mesh | null>(null);
  const materialsRef = useRef<THREE.Material[]>([]);

  useEffect(() => {
    setWireframe(wireframeMode);
  }, [wireframeMode]);

  useEffect(() => {
    setLidar(showLidarScan);
  }, [showLidarScan]);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 300;

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera setup
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(4.5, 2.2, 5.0);
    camera.lookAt(0, 0.4, 0);

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Studio Lights for Light Canvas
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 2.5);
    dirLight.position.set(6, 10, 6);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.4);
    rimLight.position.set(-6, 6, -6);
    scene.add(rimLight);

    const topLight = new THREE.PointLight(0xffffff, 1.2, 25);
    topLight.position.set(0, 5, 0);
    scene.add(topLight);

    // Subtle Ground platform / studio turntable disc
    const turntableGeo = new THREE.CylinderGeometry(3.6, 3.8, 0.08, 64);
    const turntableMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.1,
      roughness: 0.8,
    });
    const turntable = new THREE.Mesh(turntableGeo, turntableMat);
    turntable.position.y = -0.04;
    turntable.receiveShadow = true;
    scene.add(turntable);

    const gridHelper = new THREE.GridHelper(8, 16, 0x94a3b8, 0xe2e8f0);
    gridHelper.position.y = 0.001;
    scene.add(gridHelper);

    // 5. Construct Vehicle 3D Model
    const carGroup = new THREE.Group();
    carGroupRef.current = carGroup;
    wheelsRef.current = [];
    materialsRef.current = [];

    buildVehicleModel(carGroup, tier, wireframe, headlightsOn, wheelsRef, materialsRef);
    scene.add(carGroup);

    // 6. LiDAR Scan Cone
    const lidarGeo = new THREE.CylinderGeometry(0.05, 3.8, 0.1, 32, 1, true);
    const lidarMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
    });
    const lidarMesh = new THREE.Mesh(lidarGeo, lidarMat);
    lidarMesh.position.set(0, 0.7, 0);
    lidarBeamRef.current = lidarMesh;
    scene.add(lidarMesh);

    // Drag interaction
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    const onMouseDown = (e: MouseEvent) => {
      if (!interactive) return;
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging || !interactive) return;
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;

      if (carGroupRef.current) {
        carGroupRef.current.rotation.y += deltaX * 0.008;
      }
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const domElement = renderer.domElement;
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Touch events
    const onTouchStart = (e: TouchEvent) => {
      if (!interactive || e.touches.length === 0) return;
      isDragging = true;
      previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging || !interactive || e.touches.length === 0) return;
      const deltaX = e.touches[0].clientX - previousMousePosition.x;
      if (carGroupRef.current) {
        carGroupRef.current.rotation.y += deltaX * 0.008;
      }
      previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    const onTouchEnd = () => {
      isDragging = false;
    };

    domElement.addEventListener('touchstart', onTouchStart);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onTouchEnd);

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect;
        if (newWidth > 0 && newHeight > 0 && rendererRef.current) {
          camera.aspect = newWidth / newHeight;
          camera.updateProjectionMatrix();
          rendererRef.current.setSize(newWidth, newHeight);
        }
      }
    });
    resizeObserver.observe(container);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Auto rotation
      if (isRotating && !isDragging && carGroupRef.current) {
        carGroupRef.current.rotation.y += 0.006;
      }

      // Wheel spin based on speed
      const wheelSpinSpeed = Math.max(speedKmH * 0.05, 0.4);
      wheelsRef.current.forEach((wheel) => {
        wheel.rotation.x += wheelSpinSpeed * delta;
      });

      // Lidar pulse
      if (lidarBeamRef.current) {
        lidarBeamRef.current.visible = lidar;
        if (lidar) {
          lidarBeamRef.current.rotation.y += 0.04;
          const scale = 1 + Math.sin(elapsed * 4) * 0.15;
          lidarBeamRef.current.scale.set(scale, 1, scale);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      domElement.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      renderer.dispose();
    };
  }, [tier, interactive]);

  // Update wireframe & materials dynamically
  useEffect(() => {
    materialsRef.current.forEach((mat) => {
      if ('wireframe' in mat) {
        (mat as THREE.MeshStandardMaterial).wireframe = wireframe;
      }
    });
  }, [wireframe]);

  return (
    <div className={`relative w-full h-full min-h-[300px] flex items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-slate-100/90 via-slate-50 to-white border border-slate-200/90 shadow-sm ${className}`}>
      {/* 3D Canvas Mount Point */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Floating Controls HUD */}
      {interactive && (
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white/90 backdrop-blur-md rounded-xl border border-slate-200 shadow-sm text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            <span className="font-semibold text-slate-900">
              {tier === 'executive' ? '2026 Toyota Alphard Hybrid VIP' : '2026 Toyota Corolla Hybrid'}
            </span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500 font-medium">{speedKmH > 0 ? `${speedKmH} km/h` : 'Interactive 3D'}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsRotating(!isRotating)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-all ${
                isRotating 
                  ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs' 
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title="Toggle Auto-Rotation"
            >
              Rotate
            </button>

            <button
              onClick={() => setWireframe(!wireframe)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-all ${
                wireframe 
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-xs' 
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title="Toggle Wireframe Chassis"
            >
              Wireframe
            </button>

            <button
              onClick={() => setLidar(!lidar)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-all ${
                lidar 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs' 
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title="Toggle Sensor Radar"
            >
              Sensor
            </button>
          </div>
        </div>
      )}

      {/* Top watermark */}
      <div className="absolute top-3 left-4 flex items-center gap-2 pointer-events-none">
        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {tier === 'executive' ? 'Executive VIP Fleet' : 'Standard Fleet'}
        </span>
      </div>
    </div>
  );
};

// Procedural 3D Model Constructor
function buildVehicleModel(
  group: THREE.Group,
  tier: FleetTier,
  wireframe: boolean,
  headlightsOn: boolean,
  wheelsRef: React.MutableRefObject<THREE.Mesh[]>,
  materialsRef: React.MutableRefObject<THREE.Material[]>
) {
  const isExecutive = tier === 'executive';

  // 1. Paint Material
  const bodyColor = isExecutive ? 0x071126 : 0x0f2744; // Executive Midnight Navy vs Standard Royal Blue
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: bodyColor,
    metalness: 0.85,
    roughness: 0.18,
    wireframe,
  });
  materialsRef.current.push(bodyMaterial);

  // Chrome / Trim Material
  const chromeMaterial = new THREE.MeshStandardMaterial({
    color: isExecutive ? 0xd4af37 : 0xe2e8f0, // Gold chrome on Alphard, Silver on Corolla
    metalness: 0.95,
    roughness: 0.05,
    wireframe,
  });
  materialsRef.current.push(chromeMaterial);

  // Glass Material
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: isExecutive ? 0x0a0f1d : 0x1e293b,
    transparent: true,
    opacity: isExecutive ? 0.92 : 0.65, // Executive limo privacy tint
    metalness: 0.1,
    roughness: 0.1,
    transmission: 0.7,
    thickness: 0.5,
    wireframe,
  });
  materialsRef.current.push(glassMaterial);

  // Tire Rubber
  const tireMaterial = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.9,
    metalness: 0.1,
    wireframe,
  });
  materialsRef.current.push(tireMaterial);

  // Rim Alloy
  const rimMaterial = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.2,
    wireframe,
  });
  materialsRef.current.push(rimMaterial);

  // Lights
  const headlightMaterial = new THREE.MeshBasicMaterial({
    color: headlightsOn ? 0xa5f3fc : 0x475569,
  });
  const taillightMaterial = new THREE.MeshBasicMaterial({
    color: 0xef4444,
  });

  if (isExecutive) {
    // === ALPHARD HYBRID VIP MONOLITH ===
    // Main Cabin
    const bodyGeo = new THREE.BoxGeometry(2.1, 1.4, 4.4);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMaterial);
    bodyMesh.position.y = 0.95;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Aerodynamic Sloped Roof & Cabin Glass
    const cabinGeo = new THREE.BoxGeometry(2.02, 0.95, 3.2);
    const cabinMesh = new THREE.Mesh(cabinGeo, glassMaterial);
    cabinMesh.position.set(0, 1.3, -0.2);
    group.add(cabinMesh);

    // Grand VIP Front Grille
    const grilleGeo = new THREE.BoxGeometry(1.8, 0.9, 0.2);
    const grilleMesh = new THREE.Mesh(grilleGeo, chromeMaterial);
    grilleMesh.position.set(0, 0.8, 2.22);
    group.add(grilleMesh);

    // Executive Privacy Divider bar inside
    const dividerGeo = new THREE.BoxGeometry(1.9, 0.9, 0.05);
    const dividerMesh = new THREE.Mesh(dividerGeo, chromeMaterial);
    dividerMesh.position.set(0, 1.1, 0.1);
    group.add(dividerMesh);

    // Headlights (Twin Matrix LED)
    const hlLeftGeo = new THREE.BoxGeometry(0.35, 0.15, 0.1);
    const hlLeft = new THREE.Mesh(hlLeftGeo, headlightMaterial);
    hlLeft.position.set(0.7, 1.0, 2.25);
    group.add(hlLeft);

    const hlRight = hlLeft.clone();
    hlRight.position.x = -0.7;
    group.add(hlRight);

    // Taillights (Full-width LED bar)
    const tlGeo = new THREE.BoxGeometry(1.9, 0.12, 0.1);
    const tlMesh = new THREE.Mesh(tlGeo, taillightMaterial);
    tlMesh.position.set(0, 1.1, -2.22);
    group.add(tlMesh);
  } else {
    // === COROLLA LE HYBRID SEDAN ===
    // Lower Chassis
    const chassisGeo = new THREE.BoxGeometry(1.85, 0.6, 4.2);
    const chassisMesh = new THREE.Mesh(chassisGeo, bodyMaterial);
    chassisMesh.position.y = 0.55;
    chassisMesh.castShadow = true;
    group.add(chassisMesh);

    // Cabin Dome
    const domeGeo = new THREE.BoxGeometry(1.6, 0.65, 2.2);
    const domeMesh = new THREE.Mesh(domeGeo, glassMaterial);
    domeMesh.position.set(0, 1.0, -0.2);
    group.add(domeMesh);

    // Hood Slope
    const hoodGeo = new THREE.BoxGeometry(1.7, 0.2, 1.2);
    const hoodMesh = new THREE.Mesh(hoodGeo, bodyMaterial);
    hoodMesh.position.set(0, 0.72, 1.3);
    group.add(hoodMesh);

    // Trunk
    const trunkGeo = new THREE.BoxGeometry(1.7, 0.3, 0.8);
    const trunkMesh = new THREE.Mesh(trunkGeo, bodyMaterial);
    trunkMesh.position.set(0, 0.72, -1.6);
    group.add(trunkMesh);

    // Headlights
    const hlLeftGeo = new THREE.BoxGeometry(0.3, 0.12, 0.1);
    const hlLeft = new THREE.Mesh(hlLeftGeo, headlightMaterial);
    hlLeft.position.set(0.65, 0.62, 2.12);
    group.add(hlLeft);

    const hlRight = hlLeft.clone();
    hlRight.position.x = -0.65;
    group.add(hlRight);

    // Taillights
    const tlLeftGeo = new THREE.BoxGeometry(0.35, 0.1, 0.1);
    const tlLeft = new THREE.Mesh(tlLeftGeo, taillightMaterial);
    tlLeft.position.set(0.65, 0.7, -2.12);
    group.add(tlLeft);

    const tlRight = tlLeft.clone();
    tlRight.position.x = -0.65;
    group.add(tlRight);
  }

  // 4 Wheels
  const wheelRadius = isExecutive ? 0.42 : 0.36;
  const wheelThickness = 0.24;
  const wheelX = isExecutive ? 1.0 : 0.92;
  const wheelZFront = 1.35;
  const wheelZRear = -1.35;
  const wheelY = wheelRadius;

  const wheelPositions = [
    [wheelX, wheelY, wheelZFront],
    [-wheelX, wheelY, wheelZFront],
    [wheelX, wheelY, wheelZRear],
    [-wheelX, wheelY, wheelZRear],
  ];

  wheelPositions.forEach(([x, y, z]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(x, y, z);

    // Tire
    const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelThickness, 24);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMesh = new THREE.Mesh(tireGeo, tireMaterial);
    tireMesh.castShadow = true;
    wheelGroup.add(tireMesh);

    // Rim
    const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.65, wheelRadius * 0.65, wheelThickness + 0.02, 16);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, rimMaterial);
    wheelGroup.add(rimMesh);

    group.add(wheelGroup);
    wheelsRef.current.push(tireMesh);
  });

  // Underglow LED Bar
  const underglowGeo = new THREE.PlaneGeometry(1.6, 3.4);
  const underglowMat = new THREE.MeshBasicMaterial({
    color: isExecutive ? 0x38bdf8 : 0x06b6d4,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
  });
  const underglowMesh = new THREE.Mesh(underglowGeo, underglowMat);
  underglowMesh.rotation.x = Math.PI / 2;
  underglowMesh.position.y = 0.05;
  group.add(underglowMesh);
}
