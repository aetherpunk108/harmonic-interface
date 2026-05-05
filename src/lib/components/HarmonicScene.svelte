<script lang="ts">
  /// <reference types="svelte" />
  import { onMount, onDestroy } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
  import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
  import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
  import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
  import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
  import { generatePattern, type SacredPattern } from '$lib/scene/sacredGeometry';
  import { generateLightField, createRadianceFieldVisualization } from '$lib/scene/lightField';
  import { registerObject, unregisterObject, updateObjectProperty } from '$lib/stores/sceneStore';

  let { selectedId = null }: { selectedId?: string | null } = $props();

  let container: HTMLDivElement;
  let renderer: THREE.WebGLRenderer;
  let scene: THREE.Scene;
  let camera: THREE.PerspectiveCamera;
  let composer: EffectComposer;
  let controls: OrbitControls;
  let clock = new THREE.Clock();
  let dodecahedron: THREE.Mesh;
  let haloParticles: THREE.Points;
  let sacredGroup: THREE.Group;
  let particleField: THREE.Group;

  // Sacred geometry patterns for each face
  const facePatterns: SacredPattern[] = [
    'flower-of-life', 'metatron', 'sri-yantra', 'platonic',
    'seed-of-life', 'merkaba', 'flower-of-life', 'metatron',
    'sri-yantra', 'platonic', 'seed-of-life', 'merkaba'
  ];
  const faceColors = [
    '#64ffda', '#7c4dff', '#ff6ec7', '#00bcd4',
    '#ffd54f', '#69f0ae', '#ff8a65', '#64ffda',
    '#7c4dff', '#ff6ec7', '#ffd54f', '#69f0ae'
  ];

  // Shaman gesture state
  let mouseX = 0, mouseY = 0;
  let targetOrbitY = 0;
  let targetOrbitX = 0;
  let gestureFluid = 0;
  let isShamanGrabbing = false;

  onMount(() => {
    initScene();
    animate();
  });

  onDestroy(() => {
    if (renderer) {
      renderer.dispose();
      composer?.dispose();
    }
    cancelAnimationFrame(0);
  });

  function initScene() {
    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0a12, 0.012);

    // Camera
    camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 50);
    camera.position.set(6, 4, 8);
    camera.lookAt(0, 0, 0);

    // Renderer
    renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 3;
    controls.maxDistance = 20;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.8;
    controls.target.set(0, 0.5, 0);

    // === LIGHTING ===
    const ambientLight = new THREE.AmbientLight(0x1a1a2e, 0.4);
    ambientLight.name = 'Ambient Light';
    scene.add(ambientLight);

    // Key light (cool)
    const keyLight = new THREE.DirectionalLight(0x64ffda, 2.5);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = true;
    keyLight.name = 'Key Light (Cyan)';
    scene.add(keyLight);

    // Fill light (warm)
    const fillLight = new THREE.DirectionalLight(0xff6ec7, 1.5);
    fillLight.position.set(-4, 2, -5);
    fillLight.name = 'Fill Light (Magenta)';
    scene.add(fillLight);

    // Rim light
    const rimLight = new THREE.DirectionalLight(0x7c4dff, 1.0);
    rimLight.position.set(0, -3, -6);
    rimLight.name = 'Rim Light (Purple)';
    scene.add(rimLight);

    // Point lights for bloom effect
    const pointColors = [0x64ffda, 0x7c4dff, 0xff6ec7, 0xffd54f];
    pointColors.forEach((color, i) => {
      const angle = (i / 4) * Math.PI * 2;
      const pl = new THREE.PointLight(color, 0.8, 8);
      pl.position.set(Math.cos(angle) * 4.5, 1 + Math.sin(i * 1.5) * 2, Math.sin(angle) * 4.5);
      pl.name = `Bloom Point Light ${i + 1}`;
      scene.add(pl);
    });

    // === DODECAHEDRON WITH PROJECTION MAPPING ===
    sacredGroup = new THREE.Group();
    sacredGroup.name = 'Sacred Dodecahedron';
    buildDodecahedron();
    scene.add(sacredGroup);

    // === HALO / EMISSION CLOUD ===
    buildHaloParticles();
    scene.add(haloParticles);

    // === PARTICLE FIELD ===
    buildParticleField();
    scene.add(particleField);

    // === LIGHT FIELD ===
    const probes = generateLightField();
    const fieldViz = createRadianceFieldVisualization(probes, scene);
    scene.add(fieldViz);

    // === GROUND PLANE (glow reflection) ===
    const groundGeo = new THREE.PlaneGeometry(20, 20);
    const groundMat = new THREE.MeshBasicMaterial({
      color: 0x0a0a12,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -3;
    ground.name = 'Ground Plane';
    scene.add(ground);

    // === POST-PROCESSING ===
    initPostProcessing();
    
    // Event listeners for shaman gestures
    renderer.domElement.addEventListener('pointermove', onShamanGesture);
    renderer.domElement.addEventListener('pointerdown', () => isShamanGrabbing = true);
    renderer.domElement.addEventListener('pointerup', () => isShamanGrabbing = false);
  }

  function buildDodecahedron() {
    const dodecGeo = new THREE.DodecahedronGeometry(2.2, 0);
    
    // Core material — emissive inner glow
    const innerMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a0a1e,
      emissive: 0x64ffda,
      emissiveIntensity: 0.08,
      metalness: 0.3,
      roughness: 0.2,
      transparent: true,
      opacity: 0.6,
      wireframe: false,
      side: THREE.DoubleSide,
    });
    
    dodecahedron = new THREE.Mesh(dodecGeo.clone(), innerMat);
    dodecahedron.castShadow = true;
    dodecahedron.name = 'Dodecahedron Core';
    registerObject(dodecahedron, {
      name: 'Dodecahedron Core',
      type: 'dodecahedron',
      properties: { emissiveIntensity: 0.08, metalness: 0.3, roughness: 0.2 }
    });
    sacredGroup.add(dodecahedron);

    // Wireframe overlay
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x64ffda,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const wireMesh = new THREE.Mesh(dodecGeo.clone(), wireMat);
    wireMesh.name = 'Dodecahedron Wireframe';
    registerObject(wireMesh, {
      name: 'Dodecahedron Wireframe',
      type: 'dodecahedron',
      properties: { opacity: '0.15' }
    });
    sacredGroup.add(wireMesh);

    // Projection-mapped face textures
    // We place a small plane at each face centroid, facing outward
    // Dodecahedron face centers (normalized)
    const positions = [
      [0, 0.618, 1.618], [0, 0.618, -1.618], [0, -0.618, 1.618], [0, -0.618, -1.618],
      [1.618, 0, 0.618], [-1.618, 0, 0.618], [1.618, 0, -0.618], [-1.618, 0, -0.618],
      [0.618, 1.618, 0], [0.618, -1.618, 0], [-0.618, 1.618, 0], [-0.618, -1.618, 0],
    ];
    
    // Scale to dodecahedron radius ~2.2
    const faceDist = 2.25;
    
    positions.forEach((pos, i) => {
      const [x, y, z] = pos;
      const len = Math.sqrt(x * x + y * y + z * z);
      const nx = x / len, ny = y / len, nz = z / len;
      
      // Generate the sacred geometry texture
      const canvas = generatePattern(facePatterns[i % facePatterns.length], {
        size: 256,
        color: faceColors[i % faceColors.length],
        glow: true
      });
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      
      // Face plane — pentagonal shape approximated by circle
      const faceGeo = new THREE.CircleGeometry(0.95, 5);
      const faceMat = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        toneMapped: false, // Bright for bloom
      });
      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.set(nx * faceDist, ny * faceDist, nz * faceDist);
      
      // Orient the face to face outward
      const quat = new THREE.Quaternion();
      quat.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(nx, ny, nz));
      face.quaternion.copy(quat);
      
      face.name = `Face ${i + 1} — ${facePatterns[i % facePatterns.length]}`;
      registerObject(face, {
        name: face.name,
        type: 'plane',
        properties: { pattern: facePatterns[i % facePatterns.length], color: faceColors[i % faceColors.length] }
      });
      sacredGroup.add(face);
    });
  }

  function buildHaloParticles() {
    const count = 2000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    
    const palette = [
      new THREE.Color('#64ffda'),
      new THREE.Color('#7c4dff'),
      new THREE.Color('#ff6ec7'),
      new THREE.Color('#ffd54f'),
    ];
    
    for (let i = 0; i < count; i++) {
      // Shell distribution around sphere
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 2.8 + Math.random() * 1.5;
      
      positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      positions[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r * 0.7;
      positions[i * 3 + 2] = Math.cos(phi) * r;
      
      const color = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      
      sizes[i] = 0.02 + Math.random() * 0.06;
    }
    
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const mat = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    
    haloParticles = new THREE.Points(geo, mat);
    haloParticles.name = 'Emissive Halo';
    registerObject(haloParticles, {
      name: 'Emissive Halo Particles',
      type: 'particle-field',
      properties: { count: count, size: '0.05' }
    });
  }

  function buildParticleField() {
    const count = 4000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    
    const palette = [
      new THREE.Color('#64ffda'),
      new THREE.Color('#7c4dff'),
      new THREE.Color('#00bcd4'),
    ];
    
    for (let i = 0; i < count; i++) {
      // Distribute in a torus-shaped cloud
      const theta = Math.random() * Math.PI * 2;
      const r = 5 + Math.random() * 3;
      const yDisp = (Math.random() - 0.5) * 4;
      
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = yDisp;
      positions[i * 3 + 2] = Math.sin(theta) * r;
      
      const color = palette[Math.floor(Math.random() * palette.length)];
      colors[i * 3] = color.r * 0.4;
      colors[i * 3 + 1] = color.g * 0.4;
      colors[i * 3 + 2] = color.b * 0.4;
    }
    
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const mat = new THREE.PointsMaterial({
      size: 0.03,
      vertexColors: true,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    
    particleField = new THREE.Points(geo, mat);
    particleField.name = 'Ambient Particle Field';
    registerObject(particleField, {
      name: 'Ambient Particle Field',
      type: 'particle-field',
      properties: { count: count }
    });
  }

  function initPostProcessing() {
    composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    
    // UnrealBloomPass — creates the bloom/glow effect
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.6,   // strength
      0.3,   // radius
      0.1    // threshold
    );
    composer.addPass(bloomPass);
    
    // Output pass for tone mapping
    const outputPass = new OutputPass();
    composer.addPass(outputPass);
  }

  // === SHAMAN GESTURE HANDLER ===
  function onShamanGesture(e: PointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    
    if (isShamanGrabbing) {
      targetOrbitY = mouseY * 15;
      targetOrbitX = mouseX * 20;
      
      // Gesture fluid — affects bloom intensity based on movement
      gestureFluid = Math.min(1, Math.abs(mouseX) + Math.abs(mouseY) * 0.5);
    } else {
      gestureFluid *= 0.95; // Decay
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    const time = clock.getElapsedTime();
    
    // Rotate dodecahedron slowly
    if (sacredGroup) {
      sacredGroup.rotation.y = time * 0.15;
      sacredGroup.rotation.x = Math.sin(time * 0.05) * 0.1;
      sacredGroup.position.y = Math.sin(time * 0.3) * 0.2 + 0.3;
    }
    
    // Pulse emissive intensity
    if (dodecahedron) {
      const mat = dodecahedron.material as THREE.MeshPhysicalMaterial;
      mat.emissiveIntensity = 0.08 + Math.sin(time * 0.5) * 0.04 + gestureFluid * 0.3;
    }
    
    // Halo particle breathing
    if (haloParticles) {
      haloParticles.rotation.y = time * 0.08;
      haloParticles.rotation.x = Math.sin(time * 0.03) * 0.05;
    }
    
    // Particle field drift
    if (particleField) {
      particleField.rotation.y = time * 0.03;
      particleField.rotation.z = Math.sin(time * 0.02) * 0.02;
    }
    
    // Shaman gesture: when grabbing, influence bloom + controls
    if (isShamanGrabbing) {
      controls.autoRotate = false;
      if (composer) {
        const bloomPass = (composer as any).passes[1] as UnrealBloomPass;
        if (bloomPass) {
          bloomPass.strength = 0.6 + gestureFluid * 0.8;
          bloomPass.radius = 0.3 + gestureFluid * 0.5;
        }
      }
    } else {
      if (!controls.autoRotate && controls) {
        controls.autoRotate = true;
      }
      // Decay bloom back to default
      if (composer) {
        const bloomPass = (composer as any).passes[1] as UnrealBloomPass;
        if (bloomPass) {
          bloomPass.strength += (0.6 - bloomPass.strength) * 0.02;
          bloomPass.radius += (0.3 - bloomPass.radius) * 0.02;
        }
      }
    }
    
    controls.update();
    
    // Resize
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w !== renderer.domElement.width || h !== renderer.domElement.height) {
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
    }
    
    // Render through composer
    composer.render();
  }
</script>

<div bind:this={container} class="scene-container">
  <!-- HUD overlay -->
  <div class="shaman-hint" class:active={isShamanGrabbing}>
    {isShamanGrabbing ? '🌀 Shaman Gesture Active' : 'Click & drag to shape the field'}
  </div>
</div>

<style>
  .scene-container {
    flex: 1;
    position: relative;
    overflow: hidden;
    background: #0a0a12;
  }
  .shaman-hint {
    position: absolute;
    bottom: 60px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(10,10,18,0.7);
    border: 1px solid rgba(100,255,218,0.2);
    border-radius: 20px;
    padding: 8px 20px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--text-dim);
    letter-spacing: 0.5px;
    backdrop-filter: blur(8px);
    transition: all 0.3s ease;
    white-space: nowrap;
    pointer-events: none;
  }
  .shaman-hint.active {
    border-color: rgba(100,255,218,0.6);
    color: var(--text-bright);
    box-shadow: 0 0 20px rgba(100,255,218,0.15);
  }
</style>
