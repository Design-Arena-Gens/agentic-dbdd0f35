"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { createStoneTexture, createWoodTexture, createCobbleTexture, createLeafTexture, createSmokeTexture } from "@/lib/textures";
import { createWaterMaterial } from "@/lib/waterMaterial";

// Basic controls smoothing helper
class SmoothValue {
  value: number;
  target: number;
  damping: number;
  constructor(initial: number, damping = 0.1) {
    this.value = initial;
    this.target = initial;
    this.damping = damping;
  }
  setTarget(t: number) { this.target = t; }
  update(dt: number) { this.value += (this.target - this.value) * Math.min(1, this.damping * dt * 60); }
}

function makeInstancedBox(count: number, material: THREE.Material | THREE.Material[], name: string) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = name;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addBoxInstance(inst: THREE.InstancedMesh, index: number, x: number, y: number, z: number, s = 1) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
  inst.setMatrixAt(index, m);
}

function buildCastle(scene: THREE.Scene, materials: Record<string, THREE.MeshStandardMaterial>) {
  // Parameters
  const wallHeight = 10;
  const wallThickness = 2;
  const innerSize = 32; // interior width/length
  const outerSize = innerSize + wallThickness * 2;

  const towers = [
    { x: -outerSize / 2, z: -outerSize / 2 },
    { x: outerSize / 2, z: -outerSize / 2 },
    { x: -outerSize / 2, z: outerSize / 2 },
    { x: outerSize / 2, z: outerSize / 2 },
  ];

  // Estimate counts
  const wallPerimeter = outerSize * 4;
  const wallBlocks = wallPerimeter * wallHeight * wallThickness;
  const towerBlocks = 4 * 10 * 10 * wallHeight; // rough
  const crenellations = outerSize * 4;

  const stoneInst = makeInstancedBox(wallBlocks + towerBlocks + crenellations + 500, materials.stone, "stone");

  let idx = 0;
  // Ground base platform under castle
  for (let x = -outerSize / 2; x <= outerSize / 2; x++) {
    for (let z = -outerSize / 2; z <= outerSize / 2; z++) {
      for (let y = 0; y < 2; y++) {
        addBoxInstance(stoneInst, idx++, x, y, z);
      }
    }
  }

  // Walls
  for (let y = 2; y < wallHeight + 2; y++) {
    for (let t = 0; t < wallThickness; t++) {
      for (let x = -outerSize / 2; x <= outerSize / 2; x++) {
        addBoxInstance(stoneInst, idx++, x, y, -outerSize / 2 + t);
        addBoxInstance(stoneInst, idx++, x, y, outerSize / 2 - t);
      }
      for (let z = -outerSize / 2; z <= outerSize / 2; z++) {
        addBoxInstance(stoneInst, idx++, -outerSize / 2 + t, y, z);
        addBoxInstance(stoneInst, idx++, outerSize / 2 - t, y, z);
      }
    }
  }

  // Gate opening
  const gateWidth = 6;
  for (let y = 2; y < wallHeight - 2; y++) {
    for (let t = 0; t < wallThickness; t++) {
      for (let x = -Math.floor(gateWidth / 2); x <= Math.floor(gateWidth / 2); x++) {
        // remove front wall blocks at z = -outerSize/2
        const posZ = -outerSize / 2 + t;
        // no-op: we just don't place here
      }
    }
  }
  // Rebuild front wall excluding gate
  for (let y = 2; y < wallHeight + 2; y++) {
    for (let t = 0; t < wallThickness; t++) {
      for (let x = -outerSize / 2; x <= outerSize / 2; x++) {
        if (x >= -Math.floor(gateWidth / 2) && x <= Math.floor(gateWidth / 2) && y < wallHeight - 2) continue;
        addBoxInstance(stoneInst, idx++, x, y, -outerSize / 2 + t);
      }
    }
  }

  // Crenellations
  for (let x = -outerSize / 2; x <= outerSize / 2; x++) {
    if ((x + 1000) % 2 === 0) {
      addBoxInstance(stoneInst, idx++, x, wallHeight + 2, -outerSize / 2);
      addBoxInstance(stoneInst, idx++, x, wallHeight + 2, outerSize / 2);
    }
  }
  for (let z = -outerSize / 2; z <= outerSize / 2; z++) {
    if ((z + 1000) % 2 === 0) {
      addBoxInstance(stoneInst, idx++, -outerSize / 2, wallHeight + 2, z);
      addBoxInstance(stoneInst, idx++, outerSize / 2, wallHeight + 2, z);
    }
  }

  // Towers
  const towerRadius = 4;
  for (const t of towers) {
    for (let y = 2; y < wallHeight + 8; y++) {
      for (let dx = -towerRadius; dx <= towerRadius; dx++) {
        for (let dz = -towerRadius; dz <= towerRadius; dz++) {
          if (dx * dx + dz * dz <= towerRadius * towerRadius) {
            addBoxInstance(stoneInst, idx++, t.x + dx, y, t.z + dz);
          }
        }
      }
    }
    // tower crenellations ring
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
      const x = Math.round(t.x + Math.cos(angle) * (towerRadius + 1));
      const z = Math.round(t.z + Math.sin(angle) * (towerRadius + 1));
      addBoxInstance(stoneInst, idx++, x, wallHeight + 9, z);
    }
  }

  // Drawbridge
  const woodInst = makeInstancedBox(200, materials.wood, "wood");
  let widx = 0;
  for (let x = -Math.floor(gateWidth / 2); x <= Math.floor(gateWidth / 2); x++) {
    for (let l = 1; l <= 8; l++) {
      addBoxInstance(woodInst, widx++, x, 1, -outerSize / 2 - l);
    }
  }
  woodInst.count = widx;

  stoneInst.count = idx;
  scene.add(stoneInst);
  scene.add(woodInst);
}

function buildVillage(scene: THREE.Scene, materials: Record<string, THREE.MeshStandardMaterial>) {
  // Place a ring of houses and a central marketplace
  const rng = (seed: number) => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const rand = rng(42);

  const maxHouses = 140;
  const woodInst = makeInstancedBox(maxHouses * 400, materials.wood, "village-wood");
  const cobbleInst = makeInstancedBox(maxHouses * 300, materials.cobble, "village-cobble");
  let w = 0; let c = 0;

  const placeHouse = (cx: number, cz: number, wBlocks: number, lBlocks: number, hBlocks: number) => {
    // Foundation cobble
    for (let x = cx; x < cx + wBlocks; x++) {
      for (let z = cz; z < cz + lBlocks; z++) {
        addBoxInstance(cobbleInst, c++, x, 0, z);
        addBoxInstance(cobbleInst, c++, x, 1, z);
      }
    }
    // Walls wood with windows gaps
    for (let y = 2; y < hBlocks; y++) {
      for (let x = cx; x < cx + wBlocks; x++) {
        addBoxInstance(woodInst, w++, x, y, cz);
        addBoxInstance(woodInst, w++, x, y, cz + lBlocks - 1);
      }
      for (let z = cz; z < cz + lBlocks; z++) {
        addBoxInstance(woodInst, w++, cx, y, z);
        addBoxInstance(woodInst, w++, cx + wBlocks - 1, y, z);
      }
    }
    // Roof (gable)
    for (let y = 0; y < Math.ceil(wBlocks / 2); y++) {
      for (let x = 0; x < wBlocks - y * 2; x++) {
        for (let z = 0; z < lBlocks; z++) {
          addBoxInstance(woodInst, w++, cx + y + x, hBlocks + y, cz + z);
        }
      }
    }
  };

  // Central market stalls
  const marketCenter = { x: 0, z: 70 };
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const radius = 18;
    const cx = Math.round(marketCenter.x + Math.cos(angle) * radius);
    const cz = Math.round(marketCenter.z + Math.sin(angle) * radius);
    placeHouse(cx, cz, 6, 6, 6);
  }

  // Houses around
  for (let i = 0; i < maxHouses; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 50 + rand() * 100;
    const cx = Math.round(Math.cos(angle) * radius);
    const cz = Math.round(Math.sin(angle) * radius) + 70; // shifted away from castle
    const wBlocks = 6 + Math.floor(rand() * 6);
    const lBlocks = 6 + Math.floor(rand() * 8);
    const hBlocks = 6 + Math.floor(rand() * 4);
    placeHouse(cx, cz, wBlocks, lBlocks, hBlocks);
  }

  woodInst.count = w;
  cobbleInst.count = c;
  scene.add(woodInst);
  scene.add(cobbleInst);
}

function addWater(scene: THREE.Scene) {
  const size = 400;
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  const mat = createWaterMaterial();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.8, 60);
  mesh.receiveShadow = true;
  mesh.name = "water";
  scene.add(mesh);
  return mesh as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
}

function addParticles(scene: THREE.Scene, textures: { leaf: THREE.Texture; smoke: THREE.Texture }) {
  const leafCount = 1200;
  const leafGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(leafCount * 3);
  const velocities = new Float32Array(leafCount);
  for (let i = 0; i < leafCount; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 300;
    positions[i * 3 + 1] = 10 + Math.random() * 30;
    positions[i * 3 + 2] = 40 + (Math.random() - 0.5) * 280;
    velocities[i] = 0.2 + Math.random() * 0.5;
  }
  leafGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  leafGeo.setAttribute("velocity", new THREE.BufferAttribute(velocities, 1));
  const leafMat = new THREE.PointsMaterial({ size: 0.8, map: textures.leaf, transparent: true, depthWrite: false });
  const leaves = new THREE.Points(leafGeo, leafMat);
  leaves.name = "leaves";
  scene.add(leaves);

  // Smoke stacks near market
  const smokeCount = 200;
  const smokeGeo = new THREE.BufferGeometry();
  const sp = new Float32Array(smokeCount * 3);
  const sv = new Float32Array(smokeCount);
  for (let i = 0; i < smokeCount; i++) {
    sp[i * 3 + 0] = -10 + (Math.random() - 0.5) * 20;
    sp[i * 3 + 1] = 2 + Math.random() * 2;
    sp[i * 3 + 2] = 70 + (Math.random() - 0.5) * 20;
    sv[i] = 0.3 + Math.random() * 0.4;
  }
  smokeGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  smokeGeo.setAttribute("velocity", new THREE.BufferAttribute(sv, 1));
  const smokeMat = new THREE.PointsMaterial({ size: 1.6, map: textures.smoke, transparent: true, depthWrite: false, opacity: 0.8 });
  const smoke = new THREE.Points(smokeGeo, smokeMat);
  smoke.name = "smoke";
  scene.add(smoke);

  return { leaves, smoke };
}

export default function VoxelScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerRef.current.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87b6ff);
    scene.fog = new THREE.FogExp2(0x9ec9ff, 0.005);

    const camera = new THREE.PerspectiveCamera(60, containerRef.current.clientWidth / containerRef.current.clientHeight, 0.1, 1000);
    camera.position.set(60, 35, 120);

    // Lights with time-of-day variation
    const hemi = new THREE.HemisphereLight(0xddeeff, 0x223344, 0.6);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.0);
    dir.position.set(60, 100, 20);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 1;
    dir.shadow.camera.far = 300;
    dir.shadow.camera.left = -150;
    dir.shadow.camera.right = 150;
    dir.shadow.camera.top = 150;
    dir.shadow.camera.bottom = -150;
    scene.add(dir);

    // Ground
    const groundGeo = new THREE.PlaneGeometry(800, 800);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x7dbd6b });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    scene.add(ground);

    // Materials
    const stoneTexture = createStoneTexture();
    const woodTexture = createWoodTexture();
    const cobbleTexture = createCobbleTexture();

    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTexture, roughness: 0.9, metalness: 0.0 });
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture, roughness: 0.8, metalness: 0.0 });
    const cobbleMat = new THREE.MeshStandardMaterial({ map: cobbleTexture, roughness: 1.0, metalness: 0.0 });

    buildCastle(scene, { stone: stoneMat, wood: woodMat, cobble: cobbleMat });
    buildVillage(scene, { stone: stoneMat, wood: woodMat, cobble: cobbleMat });
    const waterMesh = addWater(scene);

    const leafTex = createLeafTexture();
    const smokeTex = createSmokeTexture();
    const particles = addParticles(scene, { leaf: leafTex, smoke: smokeTex });

    // Cinematic camera controls: smooth orbit + dolly + tilt
    const target = new THREE.Vector3(0, 10, 20);
    const orbitYaw = new SmoothValue(0);
    const orbitPitch = new SmoothValue(-0.35);
    const distance = new SmoothValue(140);

    const keyState: Record<string, boolean> = {};
    const onKey = (e: KeyboardEvent) => { keyState[e.key.toLowerCase()] = e.type === "keydown"; };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    let isDragging = false; let lastX = 0; let lastY = 0;
    renderer.domElement.addEventListener("mousedown", (e) => { isDragging = true; lastX = e.clientX; lastY = e.clientY; });
    window.addEventListener("mouseup", () => { isDragging = false; });
    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX; const dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      orbitYaw.setTarget(orbitYaw.target - dx * 0.005);
      orbitPitch.setTarget(Math.max(-1.2, Math.min(0.2, orbitPitch.target - dy * 0.005)));
    });
    renderer.domElement.addEventListener("wheel", (e) => {
      distance.setTarget(Math.max(40, Math.min(220, distance.target + e.deltaY * 0.1)));
    }, { passive: true });

    // Resize
    const onResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth; const h = containerRef.current.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);

    // LOD simplification for distant elements: far houses merge proxy
    const farProxy = new THREE.Mesh(new THREE.BoxGeometry(200, 60, 200), new THREE.MeshBasicMaterial({ color: 0x9c7f6b, wireframe: false, opacity: 0.25, transparent: true }));
    farProxy.position.set(0, 30, 140);
    scene.add(farProxy);

    let t = 0;
    const clock = new THREE.Clock();

    function animate() {
      const dt = clock.getDelta();
      t += dt;

      // Time-of-day lighting
      const dayCycle = (Math.sin(t * 0.05) + 1) / 2; // 0..1
      dir.intensity = 0.6 + dayCycle * 0.8;
      dir.color.setHSL(0.12 + dayCycle * 0.08, 0.7, 0.6 + dayCycle * 0.2);
      hemi.intensity = 0.4 + dayCycle * 0.3;
      scene.fog && ((scene.fog as THREE.FogExp2).density = 0.004 + (1 - dayCycle) * 0.004);

      // Keyboard cinematic movements
      const panSpeed = 0.6;
      if (keyState["arrowleft"] || keyState["a"]) target.x -= panSpeed;
      if (keyState["arrowright"] || keyState["d"]) target.x += panSpeed;
      if (keyState["arrowup"] || keyState["w"]) target.z -= panSpeed;
      if (keyState["arrowdown"] || keyState["s"]) target.z += panSpeed;

      // Smooth updates
      orbitYaw.update(dt); orbitPitch.update(dt); distance.update(dt);
      const cosY = Math.cos(orbitYaw.value); const sinY = Math.sin(orbitYaw.value);
      const cosP = Math.cos(orbitPitch.value); const sinP = Math.sin(orbitPitch.value);
      camera.position.set(
        target.x + distance.value * cosP * sinY,
        target.y + distance.value * Math.max(0.15, -sinP),
        target.z + distance.value * cosP * cosY
      );
      camera.lookAt(target);

      // Water animation
      const water = scene.getObjectByName("water") as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
      if (water && water.material.uniforms) {
        water.material.uniforms.uTime.value = t;
      }

      // Particles update
      const leaves = particles.leaves;
      const lpos = leaves.geometry.getAttribute("position") as THREE.BufferAttribute;
      const lvel = leaves.geometry.getAttribute("velocity") as THREE.BufferAttribute;
      for (let i = 0; i < lpos.count; i++) {
        lpos.setY(i, lpos.getY(i) - lvel.getX(i) * dt);
        lpos.setX(i, lpos.getX(i) + Math.sin(t * 0.5 + i) * 0.01);
        if (lpos.getY(i) < 0.5) {
          lpos.setY(i, 25 + Math.random() * 20);
        }
      }
      lpos.needsUpdate = true;

      const smoke = particles.smoke;
      const spos = smoke.geometry.getAttribute("position") as THREE.BufferAttribute;
      const svel = smoke.geometry.getAttribute("velocity") as THREE.BufferAttribute;
      for (let i = 0; i < spos.count; i++) {
        spos.setY(i, spos.getY(i) + svel.getX(i) * dt);
        if (spos.getY(i) > 30) {
          spos.setY(i, 2 + Math.random() * 3);
        }
      }
      spos.needsUpdate = true;

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }

    animate();

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}
