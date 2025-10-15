import * as THREE from "three";

function makeDataTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function createStoneTexture() {
  return makeDataTexture(128, (ctx) => {
    ctx.fillStyle = "#9aa3a6"; ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * 128; const y = Math.random() * 128;
      const r = 0.5 + Math.random() * 2.5;
      ctx.fillStyle = `rgba(80,90,95,${0.15 + Math.random() * 0.25})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 0.5; ctx.fillStyle = "#b9c1c4"; ctx.fillRect(0, 0, 128, 128);
    ctx.globalAlpha = 1;
  });
}

export function createWoodTexture() {
  return makeDataTexture(128, (ctx) => {
    ctx.fillStyle = "#7a563b"; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#5a3d29"; ctx.lineWidth = 2;
    for (let x = 0; x < 128; x += 8) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() * 4 - 2), 128); ctx.stroke();
    }
    for (let i = 0; i < 12; i++) {
      const y = Math.random() * 128; const r = 10 + Math.random() * 12;
      ctx.strokeStyle = "#5a3d29"; ctx.beginPath(); ctx.arc(20 + Math.random() * 88, y, r, 0, Math.PI * 2); ctx.stroke();
    }
  });
}

export function createCobbleTexture() {
  return makeDataTexture(128, (ctx) => {
    ctx.fillStyle = "#8b8f8f"; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#6b6f6f"; ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.strokeRect(x + Math.random() * 2, y + Math.random() * 2, 14, 14);
      }
    }
  });
}

export function createLeafTexture() {
  return makeDataTexture(64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = "rgba(80,160,60,0.0)"; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "rgba(120,190,90,0.9)";
    ctx.beginPath();
    ctx.moveTo(32, 8);
    ctx.quadraticCurveTo(8, 24, 20, 40);
    ctx.quadraticCurveTo(32, 56, 44, 40);
    ctx.quadraticCurveTo(56, 24, 32, 8);
    ctx.fill();
  });
}

export function createSmokeTexture() {
  return makeDataTexture(64, (ctx) => {
    ctx.clearRect(0, 0, 64, 64);
    const grd = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
    grd.addColorStop(0, "rgba(200,200,200,0.9)");
    grd.addColorStop(1, "rgba(200,200,200,0.0)");
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(32, 32, 28, 0, Math.PI * 2); ctx.fill();
  });
}
