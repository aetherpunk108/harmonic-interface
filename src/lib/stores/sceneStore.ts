/// <reference types="svelte" />
import { writable, derived } from 'svelte/store';

export interface SceneObject {
  id: string;
  name: string;
  type: 'dodecahedron' | 'icosahedron' | 'torus' | 'sphere' | 'plane' | 'light' | 'particle-field';
  properties: Record<string, any>;
  visible: boolean;
  children?: SceneObject[];
}

let objectRegistry: Map<string, THREE.Object3D> = new Map();
let sceneObjects: SceneObject[] = $state([]);

export const selectedObjectId = writable<string | null>(null);
export const hoveredObjectId = writable<string | null>(null);

export function registerObject(obj3d: THREE.Object3D, meta: Partial<SceneObject>) {
  const id = obj3d.uuid;
  if (!objectRegistry.has(id)) {
    objectRegistry.set(id, obj3d);
    const entry: SceneObject = {
      id,
      name: meta.name || obj3d.name || `Object ${sceneObjects.length + 1}`,
      type: (meta.type || 'sphere') as SceneObject['type'],
      properties: meta.properties || extractProperties(obj3d),
      visible: obj3d.visible
    };
    sceneObjects = [...sceneObjects, entry];
  }
  return id;
}

export function unregisterObject(id: string) {
  objectRegistry.delete(id);
  sceneObjects = sceneObjects.filter(o => o.id !== id);
}

export function getSceneObjects(): SceneObject[] {
  return sceneObjects;
}

export function getObject3D(id: string): THREE.Object3D | undefined {
  return objectRegistry.get(id);
}

function extractProperties(obj: THREE.Object3D): Record<string, any> {
  const props: Record<string, any> = {
    position: obj.position.toArray().map(v => +v.toFixed(3)),
    rotation: [obj.rotation.x.toFixed(3), obj.rotation.y.toFixed(3), obj.rotation.z.toFixed(3)],
    scale: obj.scale.toArray().map(v => +v.toFixed(3))
  };
  if ((obj as any).material) {
    const mat = (obj as any).material;
    props.opacity = mat.opacity?.toFixed(2);
    props.transparent = mat.transparent;
    props.emissiveIntensity = mat.emissiveIntensity?.toFixed(2);
    props.color = mat.color?.getHexString();
  }
  if ((obj as any).geometry) {
    const geo = (obj as any).geometry;
    props.vertices = geo.attributes?.position?.count;
  }
  return props;
}

export function updateObjectProperty(id: string, key: string, value: any) {
  const obj3d = objectRegistry.get(id);
  if (!obj3d) return;
  if (key === 'visible') {
    obj3d.visible = value;
    sceneObjects = sceneObjects.map(o => o.id === id ? { ...o, visible: value } : o);
    return;
  }
  if (key.startsWith('position.')) {
    const axis = key.split('.')[1] as 'x' | 'y' | 'z';
    obj3d.position[axis] = parseFloat(value);
  }
  // Update store
  sceneObjects = sceneObjects.map(o => {
    if (o.id !== id) return o;
    const newProps = { ...o.properties, [key]: value };
    return { ...o, properties: newProps };
  });
}

export const scene = derived(
  selectedObjectId,
  ($id) => {
    if (!$id) return null;
    const obj = sceneObjects.find(o => o.id === $id);
    return obj || null;
  }
);
