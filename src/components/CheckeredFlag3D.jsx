import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Generates a high-resolution woven racing silk 9x6 black-and-white checkered texture
 * with a sewn left hoist sleeve so studio light catches realistic cloth folds.
 */
function createCheckeredClothTextures() {
  const w = 1024;
  const h = 682;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const cols = 9;
  const rows = 6;
  const sleeveWidth = 42;
  const fieldW = w - sleeveWidth;
  const cellW = fieldW / cols;
  const cellH = h / rows;

  // White sewn hoist sleeve along flagpole edge (left)
  const sleeveGrad = ctx.createLinearGradient(0, 0, sleeveWidth, 0);
  sleeveGrad.addColorStop(0, '#D8DEE9');
  sleeveGrad.addColorStop(0.45, '#F8FAFC');
  sleeveGrad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = sleeveGrad;
  ctx.fillRect(0, 0, sleeveWidth, h);

  // Subtle seam stitch line
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sleeveWidth - 2, 0);
  ctx.lineTo(sleeveWidth - 2, h);
  ctx.stroke();

  // 9 x 6 Checkered Squares (matching uploaded racing flag pattern)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const isWhite = (r + c) % 2 === 0;
      ctx.fillStyle = isWhite ? '#F3F5F9' : '#101319';
      ctx.fillRect(
        sleeveWidth + c * cellW,
        r * cellH,
        Math.ceil(cellW) + 0.5,
        Math.ceil(cellH) + 0.5
      );
    }
  }

  // Fine woven nylon fabric micro-grain across entire cloth
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
  for (let x = 0; x < w; x += 4) {
    ctx.fillRect(x, 0, 1, h);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/**
 * Real-time 60fps Three.js Cloth-Simulated Waving Black-and-White Racing Flag
 * Dramatically lit in a dark luxury paddock studio.
 */
export default function CheckeredFlag3D({ dimmed = false }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0.15, 0.05, 5.6);
    camera.lookAt(0.15, 0.02, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Dramatic Dark Studio Lighting Rig (makes cloth ripples gleam and cast rich fold shadows)
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.34);
    scene.add(ambient);

    const keySpot = new THREE.SpotLight(0xffffff, 48, 22, Math.PI * 0.34, 0.7, 1.3);
    keySpot.position.set(-1.4, 3.8, 4.6);
    scene.add(keySpot);

    const silverRim = new THREE.DirectionalLight(0xe2e8f0, 1.9);
    silverRim.position.set(3.8, 1.6, 2.2);
    scene.add(silverRim);

    const cobaltBacklight = new THREE.PointLight(0x2563eb, 8.5, 14);
    cobaltBacklight.position.set(0.5, -0.6, -2.4);
    scene.add(cobaltBacklight);

    // Flag Rig Group — framed cleanly on the right studio stage so both pole and fluttering fly edge breathe
    const flagRig = new THREE.Group();
    const updateFlagPlacement = (vw) => {
      if (vw >= 1024) {
        flagRig.position.set(-0.24, 0.02, 0);
        flagRig.scale.setScalar(0.84);
      } else {
        flagRig.position.set(-1.22, 0.38, -0.4);
        flagRig.scale.setScalar(0.76);
      }
    };
    updateFlagPlacement(width);
    flagRig.rotation.z = 0.045;
    flagRig.rotation.y = -0.16;
    scene.add(flagRig);

    // Sleek Flagpole + Finial Cap
    const poleLen = 4.1;
    const poleGeo = new THREE.CylinderGeometry(0.028, 0.032, poleLen, 24);
    const poleMat = new THREE.MeshPhysicalMaterial({
      color: 0x9ca3af,
      metalness: 0.78,
      roughness: 0.26,
      clearcoat: 0.6,
    });
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(0, -0.78, 0);
    flagRig.add(pole);

    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 20, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })
    );
    finial.position.set(0, 1.28, 0);
    flagRig.add(finial);

    // Subdivided Cloth Mesh anchored on left edge x = 0 -> x = flagW
    const flagW = 3.05;
    const flagH = 1.96;
    const segX = 76;
    const segY = 48;

    const clothGeo = new THREE.PlaneGeometry(flagW, flagH, segX, segY);
    // Shift geometry so hoist edge sits cleanly at x = 0.028 right against the pole
    clothGeo.translate(flagW / 2 + 0.024, 0.24, 0);

    const clothTex = createCheckeredClothTextures();
    const clothMat = new THREE.MeshPhysicalMaterial({
      map: clothTex,
      roughness: 0.52,
      metalness: 0.05,
      sheen: 0.85,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color('#e2e8f0'),
      side: THREE.DoubleSide,
    });

    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    flagRig.add(clothMesh);

    // Store rest positions for real-time wind simulation
    const posAttr = clothGeo.attributes.position;
    const vCount = posAttr.count;
    const restX = new Float32Array(vCount);
    const restY = new Float32Array(vCount);

    for (let i = 0; i < vCount; i++) {
      restX[i] = posAttr.getX(i);
      restY[i] = posAttr.getY(i);
    }

    // Gentle subtle mouse camera drift for living depth
    let targetCamX = 0.15;
    let targetCamY = 0.05;
    const onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetCamX = 0.15 + nx * 0.18;
      targetCamY = 0.05 - ny * 0.12;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const clock = new THREE.Clock();
    let rafId;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      for (let i = 0; i < vCount; i++) {
        const rx = restX[i];
        const ry = restY[i];

        // Normalized u in [0..1] from flagpole hoist (0) to free fly edge (1)
        const u = Math.max(0, (rx - 0.024) / flagW);
        // Normalized v in [-0.5..0.5] bottom to top
        const v = (ry - 0.24) / flagH;

        // Smooth ease-in from pinned sleeve so cloth stays firmly stitched to pole
        const pinEnvelope = Math.pow(u, 1.22);

        // Multi-harmonic wind billows traveling left -> right
        const primaryWave = Math.sin(u * 5.4 - t * 3.1 + v * 0.85) * 0.24;
        const diagonalFold = Math.sin(u * 9.2 - v * 3.4 - t * 4.5) * 0.085;
        const microFlutter = Math.sin(u * 15.0 + v * 5.0 - t * 6.8) * 0.024 * u;

        const z = pinEnvelope * (primaryWave + diagonalFold + microFlutter);

        // Realistic cloth foreshortening & subtle aerodynamic sag toward fly corner
        const dx = -0.055 * z * z - 0.022 * pinEnvelope * Math.abs(primaryWave);
        const dy =
          -0.045 * Math.pow(u, 1.6) +
          pinEnvelope * Math.cos(u * 5.4 - t * 3.1) * 0.032;

        posAttr.setXYZ(i, rx + dx, ry + dy, z);
      }

      posAttr.needsUpdate = true;
      clothGeo.computeVertexNormals();

      camera.position.x += (targetCamX - camera.position.x) * 0.04;
      camera.position.y += (targetCamY - camera.position.y) * 0.04;
      camera.lookAt(0.15, 0.02, 0);

      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw > 0 && nh > 0) {
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        updateFlagPlacement(nw);
      }
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onPointerMove);
      ro.disconnect();
      clothTex.dispose();
      clothGeo.dispose();
      clothMat.dispose();
      poleGeo.dispose();
      poleMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        dimmed ? 'opacity-15 scale-[0.97] blur-[3px]' : 'opacity-95 scale-100 blur-0'
      }`}
    >
      <div ref={mountRef} className="w-full h-full" />
      {/* Subtle Asymmetric Dark Vignette: deep dark on left for Arrival copy, crystal clear on right for waving flag */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(4, 5, 9, 0.92) 0%, rgba(4, 5, 9, 0.52) 42%, rgba(4, 5, 9, 0.12) 72%, rgba(4, 5, 9, 0.65) 100%)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#040509]/70 via-transparent to-[#040509]/90" />
    </div>
  );
}
