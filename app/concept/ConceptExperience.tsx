"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import styles from "./concept.module.css";

type NeonPath = {
  id: string;
  points: [number, number, number][];
  scroll: { headStart: number; headEnd: number; tailStart: number; tailEnd: number };
};

type NeonData = { paths: NeonPath[] };

type ConceptExperienceProps = {
  modelUrl: string;
  pathsUrl: string;
  posterUrl: string;
  dracoPath: string;
  materialBaseUrl: string;
  homeUrl: string;
};

type NeonRuntime = {
  head: { value: number };
  tail: { value: number };
  opacity: { value: number };
  maxOpacity: number;
  schedule: NeonPath["scroll"];
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function range(value: number, start: number, end: number) {
  return clamp01((value - start) / Math.max(0.0001, end - start));
}

function smooth(value: number, start: number, end: number) {
  const t = range(value, start, end);
  return t * t * (3 - 2 * t);
}

function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const environmentScene = new THREE.Scene();
  environmentScene.background = new THREE.Color(0x010102);

  const addPanel = (
    size: [number, number],
    position: [number, number, number],
    color: THREE.Color,
  ) => {
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0.5, 0);
    environmentScene.add(mesh);
  };

  addPanel([7.5, 0.75], [-0.4, 5.4, 0.1], new THREE.Color(3.1, 3.35, 3.7));
  addPanel([1.0, 5.8], [4.8, 2.0, 2.2], new THREE.Color(2.7, 2.95, 3.3));
  addPanel([0.8, 4.4], [-4.2, 1.8, 1.0], new THREE.Color(1.1, 1.35, 1.7));
  addPanel([2.2, 0.35], [2.9, 1.1, -3.2], new THREE.Color(1.2, 0.035, 0.018));

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(environmentScene, 0.08);
  environmentScene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    (object.material as THREE.Material).dispose();
  });
  pmrem.dispose();
  return target;
}

function neonMaterial(color: THREE.Vector3, opacity: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: color },
      uHead: { value: 0 },
      uTail: { value: 0 },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying float vPath;
      void main() {
        vPath = uv.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uHead;
      uniform float uTail;
      uniform float uOpacity;
      varying float vPath;
      void main() {
        float tail = smoothstep(uTail - 0.014, uTail + 0.014, vPath);
        float head = 1.0 - smoothstep(uHead - 0.014, uHead + 0.014, vPath);
        float alpha = tail * head * uOpacity;
        if (alpha < 0.006) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

function metalMaterial(name: string, revealPlane: THREE.Plane) {
  const common = { clippingPlanes: [revealPlane], clipShadows: true };

  if (name.includes("body")) {
    return new THREE.MeshPhysicalMaterial({
      ...common,
      color: 0x43070b,
      metalness: 0.46,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.13,
      envMapIntensity: 0.9,
    });
  }
  if (name.includes("rim") || name.includes("trim")) {
    return new THREE.MeshPhysicalMaterial({
      ...common,
      color: name.includes("rim") ? 0x20252b : 0x111418,
      metalness: 0.96,
      roughness: 0.17,
      clearcoat: 0.62,
      envMapIntensity: 0.96,
    });
  }
  if (name.includes("glass")) {
    return new THREE.MeshPhysicalMaterial({
      ...common,
      color: 0x0b1118,
      metalness: 0,
      roughness: 0.08,
      transmission: 0.35,
      thickness: 0.15,
      transparent: true,
      opacity: 0.76,
      envMapIntensity: 0.78,
    });
  }
  if (name.includes("headlight")) {
    return new THREE.MeshPhysicalMaterial({
      ...common,
      color: 0x2d3945,
      metalness: 0.18,
      roughness: 0.11,
      clearcoat: 0.8,
      envMapIntensity: 0.82,
    });
  }
  if (name.includes("tire")) {
    return new THREE.MeshStandardMaterial({
      ...common,
      color: 0x090a0b,
      metalness: 0,
      roughness: 0.78,
      envMapIntensity: 0.28,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    ...common,
    color: 0x0b0d10,
    metalness: 0.46,
    roughness: 0.28,
    clearcoat: 0.35,
    envMapIntensity: 0.76,
  });
}

type SurfaceTextures = {
  wallDiffuse: THREE.Texture;
  wallNormal: THREE.Texture;
  wallRoughness: THREE.Texture;
  floorDiffuse: THREE.Texture;
  floorNormal: THREE.Texture;
  floorRoughness: THREE.Texture;
};

function addStudio(scene: THREE.Scene, textures: SurfaceTextures) {
  const root = new THREE.Group();
  root.name = "AF_Architectural_Studio";

  const panelMaterial = new THREE.MeshStandardMaterial({
    color: 0x48464a,
    map: textures.wallDiffuse,
    normalMap: textures.wallNormal,
    normalScale: new THREE.Vector2(0.54, 0.54),
    roughnessMap: textures.wallRoughness,
    roughness: 0.96,
    metalness: 0.02,
    envMapIntensity: 0.18,
  });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13, 7.4, 0.5), panelMaterial);
  backWall.position.set(0, 3.45, -4.55);
  root.add(backWall);

  const panelGeometry = new THREE.BoxGeometry(1.18, 7.1, 0.92);
  const panels = [
    [-4.45, -0.08, 0.16, -3.76],
    [-2.65, 0.12, -0.18, -3.66],
    [-0.72, -0.06, 0.12, -3.72],
    [1.45, 0.1, -0.15, -3.68],
    [3.72, -0.08, 0.18, -3.74],
  ];
  for (const [x, rotationY, rotationZ, z] of panels) {
    const panel = new THREE.Mesh(panelGeometry, panelMaterial);
    panel.position.set(x, 3.18, z);
    panel.rotation.set(0, rotationY, rotationZ);
    root.add(panel);
  }

  const wallWash = new THREE.RectAreaLight(0xb7c5d6, 3.1, 8.4, 3.8);
  wallWash.position.set(0, 3.5, -0.55);
  wallWash.lookAt(0, 3.15, -4.2);
  root.add(wallWash);

  scene.add(root);
  return { root, panelMaterial, panelGeometry };
}

export function ConceptExperience({ modelUrl, pathsUrl, posterUrl, dracoPath, materialBaseUrl, homeUrl }: ConceptExperienceProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const [loadProgress, setLoadProgress] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    let disposed = false;
    let animationFrame = 0;
    let targetProgress = 0;
    let currentProgress = 0;
    const pointer = new THREE.Vector2();
    const pointerTarget = new THREE.Vector2();
    const lowPower = window.innerWidth < 760 || (navigator.hardwareConcurrency ?? 8) <= 4;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !lowPower,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setStatus("fallback");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1 : 1.45));
    renderer.setClearColor(0x030305, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030305);
    scene.fog = new THREE.FogExp2(0x030305, 0.032);

    const environment = studioEnvironment(renderer);
    scene.environment = environment.texture;

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    const cameraLook = new THREE.Vector3(-0.46, 0.58, 0.04);
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.28, 1.18);
    composer.addPass(bloom);

    RectAreaLightUniformsLib.init();
    const key = new THREE.RectAreaLight(0xe7efff, 4.6, 6.6, 1.5);
    key.position.set(4.2, 4.8, 3.8);
    key.lookAt(0.2, 0.55, 0);
    scene.add(key);

    const roof = new THREE.RectAreaLight(0xa8c7ec, 4.2, 7.2, 1.0);
    roof.position.set(-0.4, 5.4, 0.25);
    roof.lookAt(0, 0.4, 0);
    scene.add(roof);

    const fill = new THREE.RectAreaLight(0x8ca9cf, 2.7, 4.2, 2.0);
    fill.position.set(-4.1, 2.25, 2.6);
    fill.lookAt(0, 0.5, 0);
    scene.add(fill);

    const rim = new THREE.RectAreaLight(0xff5a47, 2.4, 2.8, 0.75);
    rim.position.set(3.5, 1.7, -2.9);
    rim.lookAt(0.4, 0.65, -0.4);
    scene.add(rim);

    const sideStrip = new THREE.RectAreaLight(0xdce9ff, 3.0, 3.8, 0.34);
    sideStrip.position.set(4.8, 1.35, 0.45);
    sideStrip.lookAt(0.25, 0.58, 0.15);
    scene.add(sideStrip);

    const floorWash = new THREE.RectAreaLight(0xa9bad0, 1.2, 7.5, 2.8);
    floorWash.position.set(0.3, 4.4, 2.8);
    floorWash.lookAt(0.2, 0, 0.7);
    scene.add(floorWash);

    let surfaceTextures: SurfaceTextures | null = null;

    const revealPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.58);
    const wirePlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.58);
    const ghostMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x434a52,
      metalness: 0.18,
      roughness: 0.48,
      transparent: true,
      opacity: 0.045,
      depthWrite: false,
      clippingPlanes: [wirePlane],
      envMapIntensity: 0.42,
    });
    const wireMaterial = new THREE.MeshBasicMaterial({
      color: 0x76808a,
      wireframe: true,
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
      clippingPlanes: [wirePlane],
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    const draco = new DRACOLoader();
    draco.setDecoderPath(dracoPath);
    draco.preload();
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(draco);

    const modelPromise = new Promise<THREE.Group>((resolve, reject) => {
      gltfLoader.load(
        modelUrl,
        (gltf) => resolve(gltf.scene),
        (event) => {
          if (event.total) setLoadProgress(Math.round((event.loaded / event.total) * 100));
        },
        reject,
      );
    });
    const pathPromise = fetch(pathsUrl).then((response) => {
      if (!response.ok) throw new Error("Neon path data failed to load");
      return response.json() as Promise<NeonData>;
    });

    const textureLoader = new THREE.TextureLoader();
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const loadTexture = (url: string, isColor = false) =>
      new Promise<THREE.Texture>((resolve, reject) => {
        textureLoader.load(
          url,
          (texture) => {
            if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.RepeatWrapping;
            texture.anisotropy = maxAnisotropy;
            resolve(texture);
          },
          undefined,
          reject,
        );
      });
    const materialPromise = Promise.all([
      loadTexture(`${materialBaseUrl}/rough-concrete-diff.webp`, true),
      loadTexture(`${materialBaseUrl}/rough-concrete-normal.webp`),
      loadTexture(`${materialBaseUrl}/rough-concrete-rough.webp`),
      loadTexture(`${materialBaseUrl}/floor-diff.webp`, true),
      loadTexture(`${materialBaseUrl}/floor-normal.webp`),
      loadTexture(`${materialBaseUrl}/floor-rough.webp`),
    ]).then(([wallDiffuse, wallNormal, wallRoughness, floorDiffuse, floorNormal, floorRoughness]) => {
      for (const texture of [wallDiffuse, wallNormal, wallRoughness]) texture.repeat.set(2.3, 5.2);
      for (const texture of [floorDiffuse, floorNormal, floorRoughness]) texture.repeat.set(3.2, 3.2);
      return { wallDiffuse, wallNormal, wallRoughness, floorDiffuse, floorNormal, floorRoughness };
    });

    const metalMaterials: THREE.Material[] = [];
    const headlightMaterials: THREE.MeshStandardMaterial[] = [];
    const neonRuntime: NeonRuntime[] = [];
    const carRoot = new THREE.Group();
    carRoot.position.x = 0.62;
    scene.add(carRoot);

    const headlightSpots = [-0.63, 0.63].map((x) => {
      const light = new THREE.SpotLight(0xd8edff, 0, 14, 0.17, 0.72, 1.7);
      light.position.set(x + carRoot.position.x, 0.65, 2.48);
      light.target.position.set(x + carRoot.position.x, 0.12, 7.2);
      scene.add(light, light.target);
      return light;
    });

    Promise.all([modelPromise, pathPromise, materialPromise])
      .then(([source, pathData, textures]) => {
        if (disposed) {
          Object.values(textures).forEach((texture) => texture.dispose());
          return;
        }
        surfaceTextures = textures;
        addStudio(scene, textures);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(18, 18),
          new THREE.MeshPhysicalMaterial({
            color: 0xb8b3b6,
            map: textures.floorDiffuse,
            normalMap: textures.floorNormal,
            normalScale: new THREE.Vector2(0.3, 0.3),
            roughnessMap: textures.floorRoughness,
            roughness: 0.5,
            metalness: 0.12,
            clearcoat: 0.42,
            clearcoatRoughness: 0.48,
            envMapIntensity: 0.42,
          }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -0.009;
        scene.add(floor);

        source.updateMatrixWorld(true);

        const ghost = source.clone(true);
        ghost.traverse((object) => {
          if (object instanceof THREE.Mesh) object.material = ghostMaterial;
        });

        const metal = source.clone(true);
        metal.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const material = metalMaterial(object.name.toLowerCase(), revealPlane);
          object.material = material;
          metalMaterials.push(material);
        });

        const wire = source.clone(true);
        wire.traverse((object) => {
          if (object instanceof THREE.Mesh) object.material = wireMaterial;
        });

        const headlightGlow = new THREE.Group();
        source.traverse((object) => {
          if (!(object instanceof THREE.Mesh) || !object.name.toLowerCase().includes("headlight")) return;
          const material = new THREE.MeshStandardMaterial({
            color: 0x111922,
            emissive: 0xd9efff,
            emissiveIntensity: 0,
            metalness: 0.04,
            roughness: 0.13,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          });
          const mesh = new THREE.Mesh(object.geometry, material);
          mesh.applyMatrix4(object.matrixWorld);
          mesh.scale.setScalar(1.003);
          mesh.renderOrder = 10;
          material.depthTest = false;
          material.toneMapped = false;
          headlightGlow.add(mesh);
          headlightMaterials.push(material);
          metalMaterials.push(material);
        });

        carRoot.add(ghost, metal, wire, headlightGlow);

        const neonRoot = new THREE.Group();
        for (const path of pathData.paths) {
          if (path.points.length < 2) continue;
          const points = path.points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
          const closed = path.id.includes("rim");
          const curve = new THREE.CatmullRomCurve3(points, closed, "centripetal");
          const tubularSegments = lowPower ? 44 : 72;
          const haloOpacity = 0.22;
          const coreOpacity = 0.92;
          const haloMaterial = neonMaterial(new THREE.Vector3(1.22, 0.008, 0.003), haloOpacity);
          const coreMaterial = neonMaterial(new THREE.Vector3(2.45, 0.34, 0.16), coreOpacity);
          neonRoot.add(
            new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegments, 0.0065, lowPower ? 4 : 5, closed), haloMaterial),
            new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegments, 0.0023, 4, closed), coreMaterial),
          );
          for (const [material, maxOpacity] of [[haloMaterial, haloOpacity], [coreMaterial, coreOpacity]] as const) {
            neonRuntime.push({
              head: material.uniforms.uHead as { value: number },
              tail: material.uniforms.uTail as { value: number },
              opacity: material.uniforms.uOpacity as { value: number },
              maxOpacity,
              schedule: path.scroll,
            });
          }
        }
        carRoot.add(neonRoot);
        setLoadProgress(100);
        setStatus("ready");
      })
      .catch(() => {
        if (!disposed) setStatus("fallback");
      });

    const updateScroll = () => {
      const rect = section.getBoundingClientRect();
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      targetProgress = clamp01(-rect.top / distance);
      const phase = targetProgress < 0.14 ? 0 : targetProgress < 0.44 ? 1 : targetProgress < 0.79 ? 2 : 3;
      section.dataset.phase = String(phase);
    };

    const updatePointer = (event: PointerEvent) => {
      pointerTarget.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };

    const resize = () => {
      const width = canvas.clientWidth || window.innerWidth;
      const height = canvas.clientHeight || window.innerHeight;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      bloom.setSize(width, height);
      updateScroll();
    };

    const animate = () => {
      if (disposed) return;
      animationFrame = window.requestAnimationFrame(animate);
      currentProgress += (targetProgress - currentProgress) * 0.07;
      pointer.lerp(pointerTarget, 0.045);

      const reveal = smooth(currentProgress, 0.065, 0.91);
      const threshold = THREE.MathUtils.lerp(2.58, -2.6, reveal);
      revealPlane.constant = -threshold;
      wirePlane.constant = threshold;
      const wireFade = 1 - smooth(currentProgress, 0.82, 0.98);
      wireMaterial.opacity = 0.065 * wireFade;
      ghostMaterial.opacity = 0.045 * wireFade;

      const ignition = smooth(currentProgress, 0.925, 0.985);
      for (const material of headlightMaterials) {
        material.opacity = 0.95 * ignition;
        material.emissiveIntensity = 5.5 * ignition;
      }
      for (const light of headlightSpots) light.intensity = 3.8 * ignition;

      for (const runtime of neonRuntime) {
        runtime.head.value = range(currentProgress, runtime.schedule.headStart, runtime.schedule.headEnd);
        runtime.tail.value = range(currentProgress, runtime.schedule.tailStart, runtime.schedule.tailEnd);
        runtime.opacity.value = currentProgress >= runtime.schedule.tailEnd ? 0 : runtime.maxOpacity;
      }

      key.intensity = 5.2 + reveal * 4.2;
      roof.intensity = 4.6 + reveal * 3.7;
      fill.intensity = 2.8 + reveal * 2.2;
      rim.intensity = 1.9 + reveal * 2.0;
      sideStrip.intensity = 2.2 + reveal * 2.6;
      carRoot.rotation.y = -0.065 + currentProgress * 0.035 + pointer.x * 0.012;
      carRoot.position.y = -0.002;

      const mobile = window.innerWidth < 760;
      camera.position.set(
        (mobile ? 4.85 : 4.18) - currentProgress * 0.22 + pointer.x * 0.045,
        (mobile ? 1.54 : 1.42) + pointer.y * -0.025,
        (mobile ? 9.25 : 7.18) - currentProgress * 0.14,
      );
      cameraLook.set(mobile ? 0.08 : -0.48, 0.57, 0.06 - currentProgress * 0.08);
      camera.lookAt(cameraLook);

      if (lowPower) renderer.render(scene, camera);
      else composer.render();
    };

    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("resize", resize);
    resize();
    animate();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("pointermove", updatePointer);
      window.removeEventListener("resize", resize);
      draco.dispose();
      composer.dispose();
      renderer.dispose();
      environment.texture.dispose();
      if (surfaceTextures) Object.values(surfaceTextures).forEach((texture) => texture.dispose());
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>([ghostMaterial, wireMaterial, ...metalMaterials]);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        geometries.add(object.geometry);
        const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
        objectMaterials.forEach((material) => materials.add(material));
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
    };
  }, [dracoPath, materialBaseUrl, modelUrl, pathsUrl]);

  return (
    <main className={styles.page}>
      <section ref={sectionRef} className={styles.sequence} data-phase="0">
        <div className={styles.sticky}>
          <img
            className={`${styles.poster} ${status === "fallback" ? styles.posterVisible : ""}`}
            src={posterUrl}
            alt=""
            aria-hidden="true"
          />
          <canvas ref={canvasRef} className={styles.canvas} aria-label="Интерактивная трёхмерная сцена автомобиля" />
          <div className={styles.vignette} />

          <header className={styles.header}>
            <a className={styles.brand} href={homeUrl}>AUTOFERMA</a>
            <div className={styles.headerMeta}>PRIVATE SELECTION · 01</div>
            <a className={styles.contact} href="#request">Запросить доступ</a>
          </header>

          <div className={styles.intro}>
            <span>Не транспорт. Личный манифест.</span>
            <h1>РЕДКОЕ.<br />В ДВИЖЕНИИ.</h1>
            <p>Автомобили, которые не ищут.<br />Их находят для вас.</p>
          </div>

          <div className={styles.chapterRail} aria-hidden="true">
            <span>00 · Контур</span>
            <span>01 · Импульс</span>
            <span>02 · Материя</span>
            <span>03 · Зажигание</span>
          </div>

          <div className={styles.scrollCue}>
            <span>Проведите, чтобы раскрыть</span>
            <i />
          </div>

          <div id="request" className={styles.finalCta}>
            <span>PRIVATE SOURCING · WORLDWIDE</span>
            <h2>Найденная<br />для вас.</h2>
            <p>Редкие спецификации. Закрытые предложения.<br />Один персональный маршрут.</p>
            <button type="button">Начать поиск</button>
          </div>

          <div className={`${styles.loader} ${status !== "loading" ? styles.loaderDone : ""}`}>
            <span>AUTOFERMA / DIGITAL ATELIER</span>
            <strong>{`${loadProgress.toString().padStart(2, "0")}%`}</strong>
          </div>
        </div>
      </section>
    </main>
  );
}
