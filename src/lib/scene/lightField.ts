/**
 * Light Field & Radiance Field System
 * Pre-calculated light field probes that create bloom-friendly volumetric illumination.
 */

import * as THREE from 'three';

export interface LightFieldProbe {
  position: THREE.Vector3;
  color: THREE.Color;
  intensity: number;
  radius: number;
}

export interface RadianceField {
  probes: LightFieldProbe[];
  environment: THREE.CubeTexture | null;
  ambient: THREE.Color;
}

export function generateLightField(): LightFieldProbe[] {
  const probes: LightFieldProbe[] = [];
  const ringColors = [
    new THREE.Color('#64ffda'),
    new THREE.Color('#7c4dff'),
    new THREE.Color('#ff6ec7'),
    new THREE.Color('#ffd54f'),
    new THREE.Color('#00bcd4'),
  ];
  
  // Ring 1: 6 probes at R=4
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    probes.push({
      position: new THREE.Vector3(Math.cos(angle) * 4, Math.sin(angle * 2) * 1.5, Math.sin(angle) * 4),
      color: ringColors[i % ringColors.length],
      intensity: 1.2 + Math.sin(i * 1.3) * 0.5,
      radius: 3.5
    });
  }
  
  // Ring 2: 12 probes at R=6.5
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const theta = Math.cos(i * 0.7) * 0.8;
    probes.push({
      position: new THREE.Vector3(
        Math.cos(angle) * Math.cos(theta) * 6.5,
        Math.sin(theta) * 6.5 + 1,
        Math.sin(angle) * Math.cos(theta) * 6.5
      ),
      color: ringColors[(i + 2) % ringColors.length],
      intensity: 0.6 + Math.sin(i * 2.1) * 0.3,
      radius: 5
    });
  }
  
  // Central pillar: 3 probes vertical
  for (let i = -1; i <= 1; i++) {
    probes.push({
      position: new THREE.Vector3(0, i * 2.5, 0),
      color: new THREE.Color('#ffffff'),
      intensity: 0.8,
      radius: 2
    });
  }
  
  return probes;
}

export function createRadianceFieldVisualization(probes: LightFieldProbe[], scene: THREE.Scene): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Light Field Probes';
  
  probes.forEach((probe, i) => {
    // Soft sphere for each probe
    const geo = new THREE.SphereGeometry(probe.radius, 16, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: probe.color,
      transparent: true,
      opacity: 0.03 + probe.intensity * 0.02,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(probe.position);
    mesh.name = `Radiance Probe ${i + 1}`;
    group.add(mesh);
    
    // Tiny bright center dot
    const dotMat = new THREE.PointsMaterial({
      color: probe.color,
      size: 0.08,
      transparent: true,
      opacity: 0.6,
    });
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.Float32BufferAttribute([probe.position.x, probe.position.y, probe.position.z], 3));
    const dot = new THREE.Points(dotGeo, dotMat);
    dot.name = `Probe ${i + 1} Center`;
    group.add(dot);
  });
  
  return group;
}

export function getRadianceAmbient(probes: LightFieldProbe[], position: THREE.Vector3): THREE.Color {
  // Simple probe blending
  let totalWeight = 0;
  const accum = new THREE.Color(0, 0, 0);
  
  probes.forEach(probe => {
    const dist = position.distanceTo(probe.position);
    const weight = Math.max(0, 1 - dist / probe.radius);
    if (weight > 0) {
      accum.add(probe.color.clone().multiplyScalar(weight * probe.intensity));
      totalWeight += weight * probe.intensity;
    }
  });
  
  if (totalWeight > 0) accum.divideScalar(totalWeight);
  return accum;
}
