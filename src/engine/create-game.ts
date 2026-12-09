import * as THREE from "three/webgpu";
import { color, mix, positionLocal, sin, time } from "three/tsl";
import type { ActiveRendererBackend, RendererPreference } from "./renderer-mode";
import { FpsMeter } from "./fps-meter";
import type { TechnicalHud } from "../ui/technical-hud";

export interface GameHandle {
  readonly backend: ActiveRendererBackend;
  dispose(): void;
}

interface SceneElements {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly focus: THREE.Group;
  readonly orbit: THREE.Group;
}

function createStoneMaterial(): THREE.MeshStandardNodeMaterial {
  const material = new THREE.MeshStandardNodeMaterial({
    roughness: 0.88,
    metalness: 0.02,
  });
  const height = positionLocal.y.mul(0.22).add(0.48).clamp(0, 1);
  material.colorNode = mix(color(0x182a25), color(0x49675b), height);
  return material;
}

function createWindMaterial(): THREE.MeshStandardNodeMaterial {
  const material = new THREE.MeshStandardNodeMaterial({
    roughness: 0.25,
    metalness: 0.08,
  });
  const pulse = sin(time.mul(1.15).add(positionLocal.y.mul(2.6)))
    .mul(0.5)
    .add(0.5);
  material.colorNode = mix(color(0x2dbb9c), color(0xd9f0a3), pulse);
  material.emissiveNode = color(0x0b5b4d).mul(pulse.mul(0.32));
  return material;
}

function createScene(): SceneElements {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07120f);
  scene.fog = new THREE.FogExp2(0x07120f, 0.038);

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120);
  camera.position.set(7.4, 4.6, 10.5);
  camera.lookAt(0, 1.2, 0);

  const hemisphere = new THREE.HemisphereLight(0xb8e8dc, 0x152019, 2.2);
  scene.add(hemisphere);

  const keyLight = new THREE.DirectionalLight(0xffe4ba, 5.4);
  keyLight.position.set(-5, 8, 4);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(0x50d9b1, 22, 18, 1.6);
  rimLight.position.set(2, 2.8, -2.5);
  scene.add(rimLight);

  const stoneMaterial = createStoneMaterial();
  const windMaterial = createWindMaterial();

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(18, 96),
    stoneMaterial,
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  scene.add(ground);

  const rings = new THREE.Group();
  for (let index = 0; index < 3; index += 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35 + index * 1.35, 0.045, 12, 96),
      windMaterial,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01 + index * 0.012;
    rings.add(ring);
  }
  scene.add(rings);

  const altar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 2.3, 0.72, 8, 1),
    stoneMaterial,
  );
  altar.position.y = 0.28;
  scene.add(altar);

  const focus = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.08, 4),
    windMaterial,
  );
  core.scale.set(0.66, 1.18, 0.66);
  core.position.y = 2.08;
  focus.add(core);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.075, 16, 128),
    windMaterial,
  );
  halo.position.y = 2.08;
  halo.rotation.x = Math.PI / 2.7;
  focus.add(halo);
  scene.add(focus);

  const pillars = new THREE.Group();
  for (let index = 0; index < 8; index += 1) {
    const angle = (index / 8) * Math.PI * 2;
    const height = 1.6 + (index % 3) * 0.38;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.48, height, 6),
      stoneMaterial,
    );
    pillar.position.set(Math.cos(angle) * 6.2, height / 2, Math.sin(angle) * 6.2);
    pillar.rotation.y = -angle * 0.5;
    pillars.add(pillar);
  }
  scene.add(pillars);

  const orbit = new THREE.Group();
  for (let index = 0; index < 18; index += 1) {
    const shard = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.07 + (index % 3) * 0.025, 0),
      windMaterial,
    );
    const angle = (index / 18) * Math.PI * 2;
    const radius = 2.15 + (index % 2) * 0.38;
    shard.position.set(
      Math.cos(angle) * radius,
      2.1 + Math.sin(angle * 3) * 0.52,
      Math.sin(angle) * radius,
    );
    orbit.add(shard);
  }
  scene.add(orbit);

  return { scene, camera, focus, orbit };
}

function getActiveBackend(renderer: THREE.WebGPURenderer): ActiveRendererBackend {
  return "isWebGPUBackend" in renderer.backend &&
    renderer.backend.isWebGPUBackend === true
    ? "WebGPU"
    : "WebGL 2";
}

export async function createGame(
  canvas: HTMLCanvasElement,
  preference: RendererPreference,
  hud: TechnicalHud,
): Promise<GameHandle> {
  const renderer = new THREE.WebGPURenderer({
    canvas,
    antialias: true,
    forceWebGL: preference === "webgl",
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const { scene, camera, focus, orbit } = createScene();
  const fpsMeter = new FpsMeter();
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const resize = (): void => {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  };

  window.addEventListener("resize", resize, { passive: true });
  resize();
  await renderer.init();

  const backend = getActiveBackend(renderer);
  hud.setReady(backend);

  renderer.setAnimationLoop((timeStamp) => {
    if (!reducedMotion.matches) {
      const seconds = timeStamp * 0.001;
      focus.rotation.y = seconds * 0.18;
      focus.position.y = Math.sin(seconds * 0.72) * 0.08;
      orbit.rotation.y = -seconds * 0.1;
    }

    const fps = fpsMeter.sample(timeStamp);
    if (fps !== undefined) {
      hud.setPerformance(fps.average, fps.frameTime);
    }
    renderer.render(scene, camera);
  });

  return {
    backend,
    dispose() {
      window.removeEventListener("resize", resize);
      renderer.setAnimationLoop(null);
      renderer.dispose();
    },
  };
}

