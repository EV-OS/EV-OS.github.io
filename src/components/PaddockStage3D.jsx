import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createAutomotiveStudioEnvMap } from '../three/materials';
import { VEHICLE_BUILDERS } from '../three/vehicleBuilders';

export default function PaddockStage3D({ vehicle }) {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const vehicleRef = useRef(vehicle);
  vehicleRef.current = vehicle;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(4.4, 1.55, 4.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envMap = createAutomotiveStudioEnvMap(renderer);
    scene.environment = envMap;

    const ambient = new THREE.AmbientLight(0xbfd8ff, 0.38);
    scene.add(ambient);

    const keyLight = new THREE.SpotLight(0xffffff, 34, 24, Math.PI * 0.3, 0.75, 1.4);
    keyLight.position.set(2.8, 7.0, 3.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const cobaltRim = new THREE.DirectionalLight(0x2563eb, 3.3);
    cobaltRim.position.set(-4.5, 2.5, -4.0);
    scene.add(cobaltRim);

    const chromeFill = new THREE.DirectionalLight(0xe2e8f0, 1.75);
    chromeFill.position.set(4.2, 1.8, -3.2);
    scene.add(chromeFill);

    // Seamless dark studio contact shadow
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    const sgrad = sctx.createRadialGradient(128, 128, 10, 128, 128, 122);
    sgrad.addColorStop(0, 'rgba(0, 0, 0, 0.88)');
    sgrad.addColorStop(0.5, 'rgba(3, 8, 22, 0.48)');
    sgrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = sgrad;
    sctx.fillRect(0, 0, 256, 256);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.5, 2.2),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.004;
    scene.add(contactShadow);

    const turntable = new THREE.Group();
    scene.add(turntable);

    const models = {};
    Object.entries(VEHICLE_BUILDERS).forEach(([key, buildFn]) => {
      const grp = buildFn();
      grp.visible = false;
      turntable.add(grp);
      models[key] = grp;
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.55, 0);

    let userInteracting = false;
    let lastInteractionTime = 0;
    let spinBoost = 0;

    controls.addEventListener('start', () => {
      userInteracting = true;
    });
    controls.addEventListener('end', () => {
      userInteracting = false;
      lastInteractionTime = performance.now();
    });

    const desiredCamPos = new THREE.Vector3(4.4, 1.55, 4.2);
    const desiredTarget = new THREE.Vector3(0, 0.55, 0);
    let camLerpActive = false;

    engineRef.current = {
      models,
      turntable,
      contactShadow,
      glideTo: (posArr, targetArr) => {
        desiredCamPos.set(...posArr);
        desiredTarget.set(...targetArr);
        camLerpActive = true;
        spinBoost = 0.024; // Smooth entrance rotational momentum when switching machines
      },
    };

    const clock = new THREE.Clock();
    let rafId;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Subtle living studio rim-light shimmer across vehicle clearcoat
      cobaltRim.intensity = 3.1 + Math.sin(t * 1.1) * 0.45;

      // Decay entrance spin momentum smoothly into gentle continuous turntable rotation
      spinBoost *= 0.94;
      const idleEnough = performance.now() - lastInteractionTime > 1200;
      if (!userInteracting && idleEnough) {
        turntable.rotation.y += 0.0032 + spinBoost;
      }

      if (camLerpActive && !userInteracting) {
        camera.position.lerp(desiredCamPos, 0.06);
        controls.target.lerp(desiredTarget, 0.08);
        if (camera.position.distanceTo(desiredCamPos) < 0.03) {
          camLerpActive = false;
        }
      } else if (userInteracting) {
        camLerpActive = false;
      }

      const active = models[vehicleRef.current?.id];
      if (active) {
        active.scale.lerp(new THREE.Vector3(1, 1, 1), 0.09);
      }

      controls.update();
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
      }
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      envMap.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !vehicle) return;

    Object.entries(eng.models).forEach(([id, grp]) => {
      const selected = id === vehicle.id;
      grp.visible = selected;
      if (selected) {
        grp.scale.set(0.93, 0.93, 0.93);
      }
    });

    if (vehicle.id === 'saga') {
      eng.contactShadow.scale.set(0.68, 0.36, 1);
    } else if (vehicle.id === 'oscar') {
      eng.contactShadow.scale.set(1.08, 0.56, 1);
    } else {
      eng.contactShadow.scale.set(0.92, 0.88, 1);
    }

    eng.turntable.rotation.y = -0.68;
    eng.glideTo(vehicle.cameraPreset.pos, vehicle.cameraPreset.target);
  }, [vehicle]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      aria-label={`3D turntable model of ${vehicle.name}`}
    />
  );
}
