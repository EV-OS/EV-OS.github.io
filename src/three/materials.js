import * as THREE from 'three';

/**
 * Generates a realistic 2x2 twill carbon-fiber weave texture & bump map
 */
export function createCarbonTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0d1118';
  ctx.fillRect(0, 0, size, size);

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const shift = ((x + y) / cell) % 2 === 0;
      const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (shift) {
        grad.addColorStop(0, '#1e2636');
        grad.addColorStop(0.5, '#2d3748');
        grad.addColorStop(1, '#111622');
      } else {
        grad.addColorStop(0, '#0b0f17');
        grad.addColorStop(0.5, '#192130');
        grad.addColorStop(1, '#090c12');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-resolution UV livery texture specifically painted for OSCAR (#404)
 * Matches the real streamliner: White tail cone, Deep Airlangga Cobalt fuselage,
 * Carbon-fiber dorsal spine, sweeping Gold canopy trim, tinted canopy/windows, and #404 plate.
 */
export function createOscarLiveryTextures() {
  const w = 2048;
  const h = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d');

  // Base roughness: glossy automotive paint (42/255 ~ 0.16)
  rctx.fillStyle = '#2a2a2a';
  rctx.fillRect(0, 0, w, h);

  // UV convention:
  // u (x: 0 -> w) runs from tail (0) to nose (1)
  // v (y: 0 -> h) wraps around cross section:
  // v = 0.0 bottom-center, v = 0.25 right side, v = 0.50 top-center spine, v = 0.75 left side, v = 1.0 bottom-center

  // 1. Deep Royal Cobalt main fuselage
  const cobaltGrad = ctx.createLinearGradient(0, 0, w, 0);
  cobaltGrad.addColorStop(0, '#102169');
  cobaltGrad.addColorStop(0.5, '#132982');
  cobaltGrad.addColorStop(1, '#0c1c5e');
  ctx.fillStyle = cobaltGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Crisp Glacier White Aerodynamic Tail Section (u: 0.0 -> 0.23) with slanted forward cut
  ctx.fillStyle = '#F4F7FB';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w * 0.24, 0);
  ctx.lineTo(w * 0.20, h * 0.5);
  ctx.lineTo(w * 0.24, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Subtle cobalt & red/emerald sponsor accent bars on white tail
  const drawTailBadge = (yCenter) => {
    ctx.save();
    ctx.translate(w * 0.12, yCenter);
    ctx.fillStyle = '#1442D8';
    ctx.fillRect(-55, -14, 24, 10);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-27, -14, 14, 10);
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 22px "Space Grotesk", sans-serif';
    ctx.fillText('EV-OS UNAIR', -55, 14);
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#475569';
    ctx.fillText('FTMM // KMHE PROTO', -55, 32);
    ctx.restore();
  };
  drawTailBadge(h * 0.27);
  drawTailBadge(h * 0.73);

  // 3. Woven Carbon-Fiber Dorsal Spine (top center v around 0.50, u from 0.20 to 0.72)
  const cfPatternCanvas = document.createElement('canvas');
  cfPatternCanvas.width = 24;
  cfPatternCanvas.height = 24;
  const pctx = cfPatternCanvas.getContext('2d');
  pctx.fillStyle = '#10141d';
  pctx.fillRect(0, 0, 24, 24);
  pctx.fillStyle = '#242c3d';
  pctx.fillRect(0, 0, 11, 11);
  pctx.fillRect(12, 12, 11, 11);
  pctx.fillStyle = '#19202e';
  pctx.fillRect(12, 0, 11, 11);
  pctx.fillRect(0, 12, 11, 11);
  const cfPattern = ctx.createPattern(cfPatternCanvas, 'repeat');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.20, h * 0.50);
  ctx.quadraticCurveTo(w * 0.35, h * 0.34, w * 0.68, h * 0.37);
  ctx.lineTo(w * 0.72, h * 0.50);
  ctx.lineTo(w * 0.68, h * 0.63);
  ctx.quadraticCurveTo(w * 0.35, h * 0.66, w * 0.20, h * 0.50);
  ctx.closePath();
  ctx.fillStyle = cfPattern;
  ctx.fill();

  // Slightly Satin roughness on carbon weave
  rctx.save();
  rctx.beginPath();
  rctx.moveTo(w * 0.20, h * 0.50);
  rctx.quadraticCurveTo(w * 0.35, h * 0.34, w * 0.68, h * 0.37);
  rctx.lineTo(w * 0.72, h * 0.63);
  rctx.quadraticCurveTo(w * 0.35, h * 0.66, w * 0.20, h * 0.50);
  rctx.closePath();
  rctx.fillStyle = '#525252';
  rctx.fill();
  rctx.restore();

  // 4. Sweeping Gold Canopy & Spine Border Pin-Stripe (Signature detail from OSCAR photo!)
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#EAB308';
  ctx.beginPath();
  ctx.moveTo(w * 0.21, h * 0.50);
  ctx.quadraticCurveTo(w * 0.38, h * 0.33, w * 0.67, h * 0.36);
  ctx.quadraticCurveTo(w * 0.82, h * 0.33, w * 0.93, h * 0.46);
  ctx.quadraticCurveTo(w * 0.955, h * 0.50, w * 0.93, h * 0.54);
  ctx.quadraticCurveTo(w * 0.82, h * 0.67, w * 0.67, h * 0.64);
  ctx.quadraticCurveTo(w * 0.38, h * 0.67, w * 0.21, h * 0.50);
  ctx.stroke();
  ctx.restore();

  // 5. Flush Smoked Polycarbonate Front Windshield Canopy (u: 0.66 -> 0.925)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.67, h * 0.372);
  ctx.quadraticCurveTo(w * 0.82, h * 0.342, w * 0.922, h * 0.465);
  ctx.quadraticCurveTo(w * 0.945, h * 0.50, w * 0.922, h * 0.535);
  ctx.quadraticCurveTo(w * 0.82, h * 0.658, w * 0.67, h * 0.628);
  ctx.quadraticCurveTo(w * 0.70, h * 0.50, w * 0.67, h * 0.372);
  ctx.closePath();
  const glassGrad = ctx.createLinearGradient(w * 0.67, h * 0.35, w * 0.93, h * 0.65);
  glassGrad.addColorStop(0, '#08101f');
  glassGrad.addColorStop(0.5, '#13233f');
  glassGrad.addColorStop(1, '#060b16');
  ctx.fillStyle = glassGrad;
  ctx.fill();

  // Ultra-mirror roughness for polycarbonate glass
  rctx.fillStyle = '#080808';
  rctx.fill();
  ctx.restore();

  // 6. Teardrop Side Windows (both right v~0.34 and left v~0.66, u: 0.36 -> 0.63)
  const drawSideWindow = (vCenter, flip) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(w * 0.50, h * vCenter, w * 0.125, h * 0.048, flip ? -0.04 : 0.04, 0, Math.PI * 2);
    ctx.fillStyle = '#070d1a';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();
    ctx.restore();

    rctx.save();
    rctx.beginPath();
    rctx.ellipse(w * 0.50, h * vCenter, w * 0.125, h * 0.048, flip ? -0.04 : 0.04, 0, Math.PI * 2);
    rctx.fillStyle = '#080808';
    rctx.fill();
    rctx.restore();
  };
  drawSideWindow(0.32, false);
  drawSideWindow(0.68, true);

  // 7. Silver Quarter-Turn Fastener Rivets along monocoque parting line
  ctx.fillStyle = '#CBD5E1';
  for (let u = 0.27; u <= 0.88; u += 0.065) {
    ctx.beginPath();
    ctx.arc(w * u, h * 0.25, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w * u, h * 0.75, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 8. Competition #404 Race Number Plate on both lower flanks
  const draw404Plate = (xCenter, yCenter, flipY = false) => {
    ctx.save();
    ctx.translate(xCenter, yCenter);
    if (flipY) ctx.scale(1, 1);

    // White plate background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-78, -42, 156, 84);

    // Top & bottom cyan/cobalt competition header strip
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(-78, -42, 156, 15);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(-78, 30, 156, 12);

    // Crisp 404 digits
    ctx.fillStyle = '#0F172A';
    ctx.font = 'italic 900 44px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('404', 0, 5);
    ctx.restore();
  };
  draw404Plate(w * 0.64, h * 0.20);
  draw404Plate(w * 0.64, h * 0.80);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = 4;

  return { map, roughnessMap };
}

/**
 * Generates crisp door number plate & cobalt-gold racing stripe decal (#103 for SVARA, EV-OS for ALUNA)
 */
export function createDoorDecalTexture(numberStr = '103', subtitle = 'PLN ICE // UNAIR', showHeritageStripe = true) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Ceramic white base matching body
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, 512, 256);

  if (showHeritageStripe) {
    // Classic Royal Cobalt + Gold lower side stripe from Micro Car #103 photo
    ctx.fillStyle = '#EAB308';
    ctx.fillRect(0, 196, 512, 8);
    ctx.fillStyle = '#1442D8';
    ctx.fillRect(0, 206, 512, 26);
  } else {
    // Sleek championship cobalt pin-line for ALUNA
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(0, 212, 512, 10);
  }

  // Competition Number Box
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#0E7490';
  ctx.lineWidth = 5;
  ctx.fillRect(166, 36, 180, 124);
  ctx.strokeRect(166, 36, 180, 124);

  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(169, 39, 174, 24);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(subtitle, 256, 55);

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 56px "Space Grotesk", sans-serif';
  ctx.fillText(numberStr, 256, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a custom automotive light-tunnel environment map so clearcoat paint
 * reflects realistic studio softboxes & cobalt rim lights without any external HDR downloads.
 */
export function createAutomotiveStudioEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#02050C');

  // Overhead Main Chrome Softbox Strip (gives crisp horizon sheen across car roofs & curves)
  const softboxGeo = new THREE.PlaneGeometry(18, 4.5);
  const softboxMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 2.5, 2.8),
    side: THREE.DoubleSide,
  });
  const topBox = new THREE.Mesh(softboxGeo, softboxMat);
  topBox.position.set(0, 8.5, 0);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Left Royal Cobalt Rim Light Wall
  const rimGeo = new THREE.PlaneGeometry(16, 3.2);
  const cobaltRimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.35, 0.85, 2.8),
    side: THREE.DoubleSide,
  });
  const leftRim = new THREE.Mesh(rimGeo, cobaltRimMat);
  leftRim.position.set(0, 3.2, -9.5);
  envScene.add(leftRim);

  // Right Cool Ice Rim Light Wall
  const iceRimMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.1, 1.45, 2.2),
    side: THREE.DoubleSide,
  });
  const rightRim = new THREE.Mesh(rimGeo, iceRimMat);
  rightRim.position.set(0, 3.0, 9.5);
  rightRim.rotation.y = Math.PI;
  envScene.add(rightRim);

  // Front Accent Fill Strip
  const frontStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 2.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.6, 2.1), side: THREE.DoubleSide })
  );
  frontStrip.position.set(10, 3.5, 0);
  frontStrip.rotation.y = -Math.PI / 2;
  envScene.add(frontStrip);

  const envRT = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return envRT.texture;
}
