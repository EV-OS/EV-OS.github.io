import * as THREE from 'three';
import {
  createCarbonTexture,
  createOscarLiveryTextures,
  createDoorDecalTexture,
} from './materials';

const CAD_WIRE_MAT = new THREE.LineBasicMaterial({
  color: 0x60a5fa,
  transparent: true,
  opacity: 0.65,
});

export const XRAY_SHELL_MAT = new THREE.MeshPhysicalMaterial({
  color: new THREE.Color('#1d4ed8'),
  emissive: new THREE.Color('#0a1e5e'),
  emissiveIntensity: 0.35,
  roughness: 0.15,
  metalness: 0.1,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  side: THREE.DoubleSide,
});

/**
 * Tags an outer bodywork mesh so it can toggle seamlessly between
 * Studio Clearcoat Livery and Sapphire CAD X-Ray Wireframe mode.
 */
function tagShell(mesh, edgeAngle = 24) {
  mesh.userData.layer = 'shell';
  mesh.userData.origMaterial = mesh.material;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const edges = new THREE.EdgesGeometry(mesh.geometry, edgeAngle);
  const line = new THREE.LineSegments(edges, CAD_WIRE_MAT);
  line.visible = false;
  line.userData.isCadWire = true;
  mesh.add(line);
  return mesh;
}

function tagInternal(mesh) {
  mesh.userData.layer = 'internal';
  return mesh;
}

/**
 * Builds animated wind-tunnel aerodynamic streamline tubes over a vehicle
 */
function buildAeroRibbons(paths) {
  const group = new THREE.Group();
  group.userData.layer = 'aero';
  group.visible = false;

  paths.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 64, 0.011, 6, false);
    const mat = new THREE.MeshBasicMaterial({
      color: idx % 2 === 0 ? 0x38bdf8 : 0x60a5fa,
      transparent: true,
      opacity: 0.55,
    });
    const ribbon = new THREE.Mesh(geo, mat);
    ribbon.userData.phaseOffset = idx * 0.9;
    group.add(ribbon);
  });

  return group;
}

/**
 * Builds a detailed multi-spoke alloy wheel with tire, drilled brake rotor, and caliper
 */
function createDetailedWheel({
  radius = 0.32,
  width = 0.16,
  spokeCount = 6,
  rimColor = 0x111827,
  caliperColor = 0x2563eb,
} = {}) {
  const wheel = new THREE.Group();
  wheel.userData.layer = 'wheel';

  // Sculpted Tire (Cylinder + Twin Sidewall Torus Shoulders)
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x10131a,
    roughness: 0.78,
    metalness: 0.08,
  });

  const tread = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width * 0.82, 36, 1, true),
    tireMat
  );
  tread.rotation.x = Math.PI / 2;
  tread.castShadow = true;
  wheel.add(tread);

  const shoulderGeo = new THREE.TorusGeometry(radius - width * 0.16, width * 0.17, 14, 36);
  [-1, 1].forEach((side) => {
    const sh = new THREE.Mesh(shoulderGeo, tireMat);
    sh.position.z = side * (width * 0.34);
    wheel.add(sh);
  });

  // Alloy Outer Rim Barrel
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: rimColor,
    metalness: 0.82,
    roughness: 0.24,
    clearcoat: 0.7,
  });
  const rimRadius = radius * 0.68;
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.78, 32, 1, true),
    rimMat
  );
  barrel.rotation.x = Math.PI / 2;
  wheel.add(barrel);

  // Center Hub + Chrome Lug Cap
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius * 0.26, rimRadius * 0.26, width * 0.82, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.18 })
  );
  hub.rotation.x = Math.PI / 2;
  wheel.add(hub);

  // Spokes
  for (let i = 0; i < spokeCount; i++) {
    const angle = (i / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(rimRadius * 0.88, rimRadius * 0.11, width * 0.14),
      rimMat
    );
    spoke.position.set(
      Math.cos(angle) * rimRadius * 0.48,
      Math.sin(angle) * rimRadius * 0.48,
      width * 0.22
    );
    spoke.rotation.z = angle;
    wheel.add(spoke);

    const spokeBack = spoke.clone();
    spokeBack.position.z = -width * 0.22;
    wheel.add(spokeBack);
  }

  // Stainless Steel Brake Disc Rotor + Caliper
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius * 0.76, rimRadius * 0.76, 0.016, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, metalness: 0.92, roughness: 0.22 })
  );
  rotor.rotation.x = Math.PI / 2;
  wheel.add(rotor);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(rimRadius * 0.28, rimRadius * 0.38, 0.055),
    new THREE.MeshPhysicalMaterial({ color: caliperColor, metalness: 0.4, roughness: 0.25, clearcoat: 0.8 })
  );
  caliper.position.set(-rimRadius * 0.56, rimRadius * 0.2, 0);
  wheel.add(caliper);

  return wheel;
}

/* ============================================================================
 * 01 // OSCAR (#404) — AERO-STREAMLINER CARBON MONOCOQUE PROTOTYPE
 * ==========================================================================*/
function createOscarFuselageGeometry() {
  const uSteps = 76; // Tail (0) -> Nose (1)
  const vSteps = 56; // Cross-section wrap (0 -> 2PI)

  const positions = [];
  const uvs = [];
  const indices = [];

  const length = 3.96; // -1.98 to +1.98

  for (let iu = 0; iu <= uSteps; iu++) {
    const u = iu / uSteps;
    const x = -1.98 + u * length;

    // Longitudinal half-width W(u): narrow white tail fin -> wide front pod -> pointed bullet nose
    let halfW;
    if (u < 0.62) {
      const t = u / 0.62;
      halfW = 0.065 + 0.395 * Math.pow(Math.sin(t * Math.PI * 0.5), 0.78);
    } else {
      const t = (1.0 - u) / 0.38;
      halfW = 0.46 * Math.pow(Math.max(0, Math.sin(t * Math.PI * 0.5)), 0.72);
    }

    // Top profile yTop(u): sleek arched teardrop spine & canopy dome
    const dome = Math.pow(Math.sin(Math.pow(u, 0.86) * Math.PI), 0.68);
    const tailKeep = (1.0 - u) * 0.26 * Math.exp(-u * 5.0);
    const yTop = 0.19 + 0.69 * dome + tailKeep;

    // Bottom belly profile yBot(u): rising aero diffuser tail + low ground-effect midbelly + nose lift
    const yBot =
      0.13 +
      0.18 * Math.pow(Math.max(0, 0.28 - u) / 0.28, 1.7) +
      0.08 * Math.pow(Math.max(0, u - 0.78) / 0.22, 1.8);

    // Watertight closed tail apex (u=0) and nose apex (u=1)
    const yMid = 0.5 * (yTop + yBot);
    const isEndCap = iu === 0 || iu === uSteps;
    if (isEndCap) halfW = 0.0;
    const halfH = isEndCap ? 0.0 : Math.max(0.025, 0.5 * (yTop - yBot));

    // Twin front wheel-pod fairing bulges around u ~ 0.66
    const frontWheelFactor = Math.exp(-Math.pow((u - 0.66) / 0.095, 2));
    // Single rear center wheel fairing keel around u ~ 0.16
    const rearWheelFactor = Math.exp(-Math.pow((u - 0.16) / 0.09, 2));

    for (let iv = 0; iv <= vSteps; iv++) {
      const v = iv / vSteps;
      // theta = -PI/2 (bottom center) -> 0 (right) -> +PI/2 (top spine) -> PI (left) -> 3PI/2 (bottom)
      const theta = -Math.PI * 0.5 + v * Math.PI * 2.0;

      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Slight super-ellipse flattening on lower flanks for muscular streamliner stance
      const zSign = Math.sign(cosT);
      let z = zSign * Math.pow(Math.abs(cosT), 0.88) * halfW;
      let y = yMid + sinT * halfH;

      // Sculpt enclosed front wheel blisters on lower left/right flanks
      if (sinT < -0.15) {
        const sidePod = Math.pow(Math.abs(cosT), 1.4) * Math.pow(Math.abs(sinT), 1.2);
        y -= frontWheelFactor * sidePod * 0.075;
        z += zSign * frontWheelFactor * sidePod * 0.035;

        // Rear single centerline wheel blister
        const centerKeel = Math.pow(Math.max(0, 1 - Math.abs(cosT) * 2.2), 1.5) * Math.abs(sinT);
        y -= rearWheelFactor * centerKeel * 0.085;
      }

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = vSteps + 1;
  for (let iu = 0; iu < uSteps; iu++) {
    for (let iv = 0; iv < vSteps; iv++) {
      const a = iu * stride + iv;
      const b = (iu + 1) * stride + iv;
      const c = (iu + 1) * stride + (iv + 1);
      const d = iu * stride + (iv + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildOscar() {
  const root = new THREE.Group();
  root.name = 'OSCAR';

  const { map, roughnessMap } = createOscarLiveryTextures();
  const hullMat = new THREE.MeshPhysicalMaterial({
    map,
    roughnessMap,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.75,
  });

  const hullMesh = new THREE.Mesh(createOscarFuselageGeometry(), hullMat);
  tagShell(hullMesh, 28);
  root.add(hullMesh);

  // Tadpole 3-Wheel Layout (2 front enclosed wheels, 1 rear center drive wheel)
  const frontLeftWheel = createDetailedWheel({ radius: 0.22, width: 0.09, spokeCount: 8, rimColor: 0x1e293b });
  frontLeftWheel.position.set(0.64, 0.22, 0.34);
  root.add(frontLeftWheel);

  const frontRightWheel = createDetailedWheel({ radius: 0.22, width: 0.09, spokeCount: 8, rimColor: 0x1e293b });
  frontRightWheel.position.set(0.64, 0.22, -0.34);
  root.add(frontRightWheel);

  const rearCenterWheel = createDetailedWheel({ radius: 0.23, width: 0.1, spokeCount: 8, rimColor: 0x0f172a });
  rearCenterWheel.position.set(-1.35, 0.23, 0);
  root.add(rearCenterWheel);

  // Internal Engineering Subsystem (Visible through canopy & highlighted in X-Ray CAD Mode)
  const internals = new THREE.Group();

  // Golden/Bronze Composite Structural Roll Hoops (visible under OSCAR's real canopy!)
  const hoopMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    metalness: 0.72,
    roughness: 0.25,
  });
  [0.42, 0.92].forEach((hx, i) => {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(i === 0 ? 0.33 : 0.26, 0.022, 12, 32, Math.PI),
      hoopMat
    );
    hoop.position.set(hx, 0.34, 0);
    hoop.rotation.y = Math.PI / 2;
    internals.add(tagInternal(hoop));
  });

  // Lower Twin Aluminium Chassis Rails
  const railMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.2 });
  [-0.14, 0.14].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.55, 12), railMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-0.2, 0.24, rz);
    internals.add(tagInternal(rail));
  });

  // Recumbent Carbon Racing Bucket Seat & Steering Yoke
  const cfTex = createCarbonTexture();
  const seatMat = new THREE.MeshStandardMaterial({ map: cfTex, roughness: 0.4, metalness: 0.2 });
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.34), seatMat);
  seatBack.position.set(0.08, 0.38, 0);
  seatBack.rotation.z = 0.46;
  internals.add(tagInternal(seatBack));

  const yoke = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.014, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
  );
  yoke.position.set(0.62, 0.54, 0);
  yoke.rotation.y = Math.PI / 2;
  yoke.rotation.x = 0.25;
  internals.add(tagInternal(yoke));

  // Li-Ion Energy Core & glowing Cyan BMS Telemetry Module
  const batteryPack = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.16, 0.28),
    new THREE.MeshPhysicalMaterial({
      color: 0x059669,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      metalness: 0.5,
      roughness: 0.25,
    })
  );
  batteryPack.position.set(-0.36, 0.33, 0);
  internals.add(tagInternal(batteryPack));

  // Rear FOC BLDC Motor & Orange HV Bus Cables
  const motor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.18, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  motor.rotation.x = Math.PI / 2;
  motor.position.set(-1.12, 0.34, 0);
  internals.add(tagInternal(motor));

  const hvBus = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.35 })
  );
  hvBus.rotation.z = Math.PI / 2;
  hvBus.position.set(-0.75, 0.36, 0.08);
  internals.add(tagInternal(hvBus));

  root.add(internals);

  // Wind-Tunnel Laminar Streamlines
  root.add(
    buildAeroRibbons([
      [
        [2.3, 0.26, 0.0],
        [1.5, 0.64, 0.0],
        [0.4, 0.96, 0.0],
        [-0.9, 0.78, 0.0],
        [-2.3, 0.48, 0.0],
      ],
      [
        [2.3, 0.32, 0.25],
        [1.2, 0.52, 0.48],
        [0.0, 0.50, 0.46],
        [-1.3, 0.44, 0.22],
        [-2.3, 0.40, 0.08],
      ],
      [
        [2.3, 0.32, -0.25],
        [1.2, 0.52, -0.48],
        [0.0, 0.50, -0.46],
        [-1.3, 0.44, -0.22],
        [-2.3, 0.40, -0.08],
      ],
    ])
  );

  return root;
}

/* ============================================================================
 * 02 // SAGA — ELECTRIC STREETFIGHTER / CAFÉ PERFORMANCE MOTORCYCLE
 * ==========================================================================*/
export function buildSaga() {
  const root = new THREE.Group();
  root.name = 'SAGA';

  const whitePaint = new THREE.MeshPhysicalMaterial({
    color: 0xf4f7fb,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const matteBlack = new THREE.MeshStandardMaterial({
    color: 0x11151e,
    roughness: 0.58,
    metalness: 0.28,
  });
  const navyTrim = new THREE.MeshPhysicalMaterial({
    color: 0x0f256e,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.9,
  });
  const goldAccent = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.25,
    metalness: 0.7,
  });
  const chromeMetal = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.12,
  });

  // 1. Front & Rear 5-Spoke Sport Wheels
  const frontWheel = createDetailedWheel({
    radius: 0.35,
    width: 0.12,
    spokeCount: 5,
    rimColor: 0x0c1018,
    caliperColor: 0xd97706,
  });
  frontWheel.position.set(0.95, 0.35, 0);
  root.add(frontWheel);

  const rearWheel = createDetailedWheel({
    radius: 0.36,
    width: 0.16,
    spokeCount: 5,
    rimColor: 0x0c1018,
    caliperColor: 0x2563eb,
  });
  rearWheel.position.set(-0.92, 0.36, 0);
  root.add(rearWheel);

  // 2. Inverted Silver USD Front Forks (24-deg rake)
  const forkAngle = 0.40;
  [-0.1, 0.1].forEach((fz) => {
    const upperTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.52, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.18 })
    );
    upperTube.position.set(0.73, 0.89, fz);
    upperTube.rotation.z = forkAngle;
    root.add(tagInternal(upperTube));

    const lowerSlider = new THREE.Mesh(
      new THREE.CylinderGeometry(0.021, 0.021, 0.44, 16),
      chromeMetal
    );
    lowerSlider.position.set(0.87, 0.54, fz);
    lowerSlider.rotation.z = forkAngle;
    root.add(tagInternal(lowerSlider));
  });

  // Triple Clamps & Matte Black Front Fender
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.26), matteBlack);
  clamp.position.set(0.64, 1.08, 0);
  clamp.rotation.z = forkAngle;
  root.add(tagInternal(clamp));

  const frontFender = new THREE.Mesh(
    new THREE.TorusGeometry(0.385, 0.068, 10, 24, Math.PI * 0.52),
    matteBlack
  );
  frontFender.position.set(0.95, 0.35, 0);
  frontFender.rotation.z = Math.PI * 0.28;
  frontFender.scale.set(1, 1, 1.15);
  root.add(tagShell(frontFender, 30));

  // Streetfighter Wide Handlebars, Grips & Angular Mirrors
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.74, 12), matteBlack);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0.58, 1.18, 0);
  root.add(tagInternal(bar));

  [-0.34, 0.34].forEach((mz) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8), matteBlack);
    stem.position.set(0.58, 1.25, mz * 1.02);
    stem.rotation.x = mz > 0 ? 0.3 : -0.3;
    root.add(stem);

    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.11), matteBlack);
    mirrorHead.position.set(0.58, 1.32, mz * 1.12);
    root.add(mirrorHead);
  });

  // 3. Sculpted Angular V-Wedge Streetfighter Headlight Cowl tucked cleanly onto USD forks
  const cowlGroup = new THREE.Group();
  cowlGroup.position.set(0.715, 1.005, 0);
  cowlGroup.rotation.z = 0.34;

  // Fork mounting brackets connecting cowl directly to USD fork tubes
  const forkBracket = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.23), matteBlack);
  forkBracket.position.set(-0.04, 0.02, 0);
  cowlGroup.add(forkBracket);

  // Tapered angular streetfighter mask profile
  const maskShape = new THREE.Shape();
  maskShape.moveTo(-0.04, -0.14);
  maskShape.lineTo(0.08, -0.11);
  maskShape.lineTo(0.10, 0.03);
  maskShape.lineTo(0.02, 0.17);
  maskShape.lineTo(-0.05, 0.14);
  maskShape.closePath();

  const maskGeo = new THREE.ExtrudeGeometry(maskShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 2,
  });
  maskGeo.translate(0, 0, -0.11);
  const cowlMask = new THREE.Mesh(maskGeo, whitePaint);
  tagShell(cowlMask);
  cowlGroup.add(cowlMask);

  // Smoked Flyscreen Visor Crest
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, 0.09, 0.16),
    new THREE.MeshPhysicalMaterial({ color: 0x091224, roughness: 0.1, clearcoat: 1.0 })
  );
  visor.position.set(0.01, 0.16, 0);
  visor.rotation.z = 0.28;
  cowlGroup.add(visor);

  // Twin Navy + Gold Racing Stripes on Headlight Mask
  [-0.045, 0.045].forEach((sz) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.032), navyTrim);
    stripe.position.set(0.062, 0.08, sz);
    stripe.rotation.z = 0.45;
    cowlGroup.add(stripe);

    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.12, 0.008), goldAccent);
    goldEdge.position.set(0.064, 0.08, sz + (sz > 0 ? 0.02 : -0.02));
    goldEdge.rotation.z = 0.45;
    cowlGroup.add(goldEdge);
  });

  // Rectangular Glowing Bi-LED Headlight Ring
  const ledFrame = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.085, 0.135), matteBlack);
  ledFrame.position.set(0.095, -0.04, 0);
  cowlGroup.add(ledFrame);

  const ledGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.056, 0.105),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xbae6fd,
      emissiveIntensity: 2.2,
    })
  );
  ledGlow.position.set(0.099, -0.04, 0);
  cowlGroup.add(ledGlow);

  // Compact Front Number Plate Bracket tucked under lower triple clamp
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.075, 0.20),
    new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.45, metalness: 0.2 })
  );
  frontPlate.position.set(0.095, -0.175, 0);
  frontPlate.rotation.z = 0.25;
  cowlGroup.add(frontPlate);

  root.add(cowlGroup);

  // 4. Central Matte-Black Trapezoidal HV Battery Monolith (Signature SAGA Silhouette!)
  const battShape = new THREE.Shape();
  battShape.moveTo(0.46, 0.88);
  battShape.lineTo(0.24, 0.34);
  battShape.lineTo(-0.24, 0.32);
  battShape.lineTo(-0.34, 0.62);
  battShape.lineTo(-0.12, 0.86);
  battShape.closePath();

  const battExtrude = new THREE.ExtrudeGeometry(battShape, {
    depth: 0.25,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  battExtrude.translate(0, 0, -0.125);

  const batteryCase = new THREE.Mesh(battExtrude, matteBlack);
  tagShell(batteryCase, 22);
  root.add(batteryCase);

  // Internal Glowing High-Discharge Li-Ion Cell Array + PMSM Mid-Drive Motor (revealed in X-Ray!)
  const internalCells = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.36, 0.19),
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.55,
      metalness: 0.5,
      roughness: 0.25,
    })
  );
  internalCells.position.set(0.06, 0.60, 0);
  root.add(tagInternal(internalCells));

  const midMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.27, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x475569,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  midMotor.rotation.x = Math.PI / 2;
  midMotor.position.set(-0.18, 0.43, 0);
  root.add(tagInternal(midMotor));

  // 5. Sculpted White Angular Tank Shroud, Diagonal Navy Slashes & Café Tail
  const shroudShape = new THREE.Shape();
  shroudShape.moveTo(0.54, 0.90);
  shroudShape.lineTo(0.35, 1.07);
  shroudShape.lineTo(-0.08, 1.04);
  shroudShape.lineTo(-0.22, 0.88);
  shroudShape.lineTo(-0.88, 0.92);
  shroudShape.lineTo(-0.95, 0.97);
  shroudShape.lineTo(-0.78, 0.99);
  shroudShape.lineTo(-0.34, 0.74);
  shroudShape.lineTo(0.28, 0.78);
  shroudShape.lineTo(0.36, 0.64);
  shroudShape.closePath();

  const shroudGeo = new THREE.ExtrudeGeometry(shroudShape, {
    depth: 0.27,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.02,
    bevelSegments: 3,
  });
  shroudGeo.translate(0, 0, -0.135);
  const tankAndTail = new THREE.Mesh(shroudGeo, whitePaint);
  tagShell(tankAndTail, 24);
  root.add(tankAndTail);

  // Dark Navy + Gold Knee Recess & 3 Diagonal Racing Gill Slashes on both flanks
  [-0.155, 0.155].forEach((sz) => {
    const kneePanel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.012), navyTrim);
    kneePanel.position.set(0.11, 0.94, sz);
    kneePanel.rotation.z = -0.1;
    root.add(kneePanel);

    const kneeGold = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.012, 0.014), goldAccent);
    kneeGold.position.set(0.11, 0.90, sz);
    kneeGold.rotation.z = -0.1;
    root.add(kneeGold);

    // 3 Diagonal Navy Racing Slashes below seat
    for (let g = 0; g < 3; g++) {
      const slash = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.012), navyTrim);
      slash.position.set(-0.18 - g * 0.055, 0.81, sz);
      slash.rotation.z = 0.52;
      root.add(slash);
    }
  });

  // Flat Black Tracker Bench Seat
  const seat = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.075, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x0e1117, roughness: 0.82 })
  );
  seat.position.set(-0.44, 0.94, 0);
  seat.rotation.z = -0.04;
  root.add(tagShell(seat));

  // 6. Crimson Red Rear Mono-Shock Coilover + Dual Box Swingarm + Chain Drive
  const shockCoil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.24, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
      metalness: 0.45,
      roughness: 0.25,
    })
  );
  shockCoil.position.set(-0.39, 0.62, 0);
  shockCoil.rotation.z = -0.46;
  root.add(tagInternal(shockCoil));

  [-0.11, 0.11].forEach((az) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.05, 0.028), matteBlack);
    arm.position.set(-0.56, 0.39, az);
    arm.rotation.z = 0.05;
    root.add(tagInternal(arm));
  });

  // Drive Chain & Rear Sprocket
  const sprocket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.012, 24),
    chromeMetal
  );
  sprocket.rotation.x = Math.PI / 2;
  sprocket.position.set(-0.92, 0.36, 0.095);
  root.add(tagInternal(sprocket));

  // Aerodynamic Streamlines
  root.add(
    buildAeroRibbons([
      [
        [1.55, 0.95, 0.0],
        [0.85, 1.22, 0.0],
        [0.1, 1.24, 0.0],
        [-0.75, 1.12, 0.0],
        [-1.55, 1.02, 0.0],
      ],
      [
        [1.5, 0.55, 0.24],
        [0.6, 0.68, 0.28],
        [-0.2, 0.64, 0.26],
        [-1.4, 0.58, 0.18],
      ],
      [
        [1.5, 0.55, -0.24],
        [0.6, 0.68, -0.28],
        [-0.2, 0.64, -0.26],
        [-1.4, 0.58, -0.18],
      ],
    ])
  );

  return root;
}

/* ============================================================================
 * SHARED MICRO-CAR CHASSIS & CABIN BUILDER FOR SVARA (#103) & ALUNA (PLN CHAMP)
 * ==========================================================================*/
function buildMicroCarPlatform({ isAluna = false }) {
  const root = new THREE.Group();
  root.name = isAluna ? 'ALUNA' : 'SVARA';

  const whiteBodyMat = new THREE.MeshPhysicalMaterial({
    color: isAluna ? 0xf8fafc : 0xf1f5f9,
    roughness: 0.15,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const obsidianTrimMat = new THREE.MeshStandardMaterial({
    color: 0x10141d,
    roughness: 0.62,
    metalness: 0.22,
  });

  const cobaltTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x1442d8,
    roughness: 0.2,
    metalness: 0.4,
    clearcoat: 0.9,
  });

  const smokedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091224,
    roughness: 0.05,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
    clearcoat: 1.0,
  });

  // 1. Four Wheels at Wide Corner Stance
  const wheelCoords = [
    [1.04, 0.31, 0.68],
    [1.04, 0.31, -0.68],
    [-1.02, 0.31, 0.68],
    [-1.02, 0.31, -0.68],
  ];
  wheelCoords.forEach(([wx, wy, wz]) => {
    const w = createDetailedWheel({
      radius: 0.31,
      width: 0.17,
      spokeCount: isAluna ? 7 : 8,
      rimColor: isAluna ? 0x1e293b : 0x111827,
      caliperColor: isAluna ? 0x38bdf8 : 0x2563eb,
    });
    w.position.set(wx, wy, wz);
    if (wz < 0) w.rotation.y = Math.PI;
    root.add(w);
  });

  // 2. Sculpted Boxy Micro-EV Side Profile Extrusion
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(1.56, 0.36); // Front lower bumper valence
  bodyShape.lineTo(1.56, 0.86); // Upright flat nose
  bodyShape.lineTo(0.76, 0.91); // Hood cowl base
  bodyShape.lineTo(0.46, 1.48); // Upright A-pillar top
  if (isAluna) {
    // ALUNA: Full sleek enclosed hardtop roofline
    bodyShape.lineTo(-1.38, 1.46);
    bodyShape.lineTo(-1.52, 0.92);
  } else {
    // SVARA (#103): White B-pillar cab + stepped rear utility bed
    bodyShape.lineTo(-0.34, 1.48);
    bodyShape.lineTo(-0.36, 0.93);
    bodyShape.lineTo(-1.52, 0.91);
  }
  bodyShape.lineTo(-1.52, 0.36);
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  bodyGeo.translate(0, 0, -0.66);

  const mainBody = new THREE.Mesh(bodyGeo, whiteBodyMat);
  tagShell(mainBody, 22);
  root.add(mainBody);

  // SVARA (#103) Matte-Black Soft-Top Rear Canopy over Utility Bed
  if (!isAluna) {
    const canopyShape = new THREE.Shape();
    canopyShape.moveTo(-0.35, 0.92);
    canopyShape.lineTo(-0.33, 1.47);
    canopyShape.lineTo(-1.32, 1.44);
    canopyShape.lineTo(-1.49, 0.92);
    canopyShape.closePath();

    const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
      depth: 1.28,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    canopyGeo.translate(0, 0, -0.64);
    const canopyMesh = new THREE.Mesh(canopyGeo, obsidianTrimMat);
    tagShell(canopyMesh, 25);
    root.add(canopyMesh);
  }

  // 3. Door Decal Panels (#103 with Heritage Stripe for SVARA, Championship #01 for ALUNA)
  const doorTex = isAluna
    ? createDoorDecalTexture('01', 'PLN ICE 1ST PLACE', false)
    : createDoorDecalTexture('103', 'PLN ICE // UNAIR', true);
  const doorMat = new THREE.MeshPhysicalMaterial({
    map: doorTex,
    roughness: 0.16,
    clearcoat: 0.9,
  });

  [-0.703, 0.703].forEach((dz) => {
    const doorPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.52), doorMat);
    doorPanel.position.set(0.05, 0.64, dz);
    if (dz < 0) doorPanel.rotation.y = Math.PI;
    root.add(tagShell(doorPanel));
  });

  // 4. Front Windshield (positioned proud of the +0.04 extrusion bevel so dark glass + gasket + wipers render crisply!)
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0.654, 1.20, 0);
  wsGroup.rotation.z = 0.484;

  const wsFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.59, 1.22),
    obsidianTrimMat
  );
  wsGroup.add(tagShell(wsFrame));

  const wsPane = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.53, 1.15),
    new THREE.MeshPhysicalMaterial({
      color: 0x071022,
      roughness: 0.04,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    })
  );
  wsPane.position.x = 0.004;
  wsGroup.add(tagShell(wsPane));

  // Twin Black Windshield Wiper Blades (authentic Micro Car #103 & ALUNA detail!)
  [-0.26, 0.18].forEach((wz) => {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.32, 0.018), obsidianTrimMat);
    wiper.position.set(0.02, -0.06, wz);
    wiper.rotation.x = 0.36;
    wsGroup.add(wiper);
  });

  root.add(wsGroup);

  // Rear Backlight Glass on ALUNA Hardtop
  if (isAluna) {
    const rearGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.42, 1.14),
      new THREE.MeshPhysicalMaterial({
        color: 0x071022,
        roughness: 0.05,
        clearcoat: 1.0,
      })
    );
    rearGlass.position.set(-1.49, 1.20, 0);
    rearGlass.rotation.z = -0.25;
    root.add(tagShell(rearGlass));
  }

  // Side Cabin Windows
  [-0.702, 0.702].forEach((wz) => {
    const sideWin = new THREE.Mesh(
      new THREE.PlaneGeometry(isAluna ? 1.38 : 0.74, 0.44),
      smokedGlassMat
    );
    sideWin.position.set(isAluna ? -0.35 : 0.02, 1.19, wz);
    if (wz < 0) sideWin.rotation.y = Math.PI;
    root.add(tagShell(sideWin));
  });

  // 5. Wheel-Arch Fender Flares (Black rugged flares on SVARA #103; Clean White + Cobalt lip on ALUNA)
  const flareMat = isAluna ? whiteBodyMat : obsidianTrimMat;
  [1.04, -1.02].forEach((fx) => {
    [-0.69, 0.69].forEach((fz) => {
      const flare = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.052, 8, 18, Math.PI),
        flareMat
      );
      flare.position.set(fx, 0.34, fz);
      root.add(tagShell(flare));
    });
  });

  // 6. Distinct Front Fascia, Grille, EV-OS Triangular V-Emblem & Circular Headlamps!
  // SVARA (#103): High-contrast Matte-Black Rectangular Grille + Black Steel Bumper
  // ALUNA (PLN ICE Champ): Monochrome White Horizontal-Slat Grille + Clean White Aero Bumper + Cobalt Lip
  const grilleBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.32, 1.24),
    obsidianTrimMat
  );
  grilleBacking.position.set(1.59, 0.66, 0);
  root.add(tagShell(grilleBacking));

  if (isAluna) {
    // 4 Crisp White Horizontal Aero Grille Slats (exact look of PLN ICE Double Trophy poster!)
    for (let s = -1; s <= 1; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.036, 0.76), whiteBodyMat);
      slat.position.set(1.605, 0.66 + s * 0.075, 0);
      root.add(tagShell(slat));
    }
  }

  // EV-OS Signature Triangular "V" Crest Emblem in Center of Grille
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.085, 0.085);
  vShape.lineTo(0.085, 0.085);
  vShape.lineTo(0, -0.085);
  vShape.closePath();
  const vBadgeGeo = new THREE.ExtrudeGeometry(vShape, { depth: 0.02, bevelEnabled: false });
  const vBadge = new THREE.Mesh(
    vBadgeGeo,
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 })
  );
  vBadge.rotation.y = Math.PI / 2;
  vBadge.position.set(1.618, 0.66, 0);
  root.add(vBadge);

  // Twin Round LED Headlamps
  [-0.45, 0.45].forEach((hz) => {
    const lampRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.016, 12, 24),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: isAluna ? 0x38bdf8 : 0xe0f2fe,
        emissiveIntensity: 2.0,
      })
    );
    lampRing.rotation.y = Math.PI / 2;
    lampRing.position.set(1.615, 0.67, hz);
    root.add(lampRing);

    const lampLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.02, 24),
      new THREE.MeshStandardMaterial({
        color: 0xf0f9ff,
        emissive: 0xbae6fd,
        emissiveIntensity: 1.2,
      })
    );
    lampLens.rotation.z = Math.PI / 2;
    lampLens.position.set(1.61, 0.67, hz);
    root.add(lampLens);
  });

  // Front & Rear Bumpers
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.12, 1.42),
    isAluna ? whiteBodyMat : obsidianTrimMat
  );
  frontBumper.position.set(1.61, 0.37, 0);
  root.add(tagShell(frontBumper));

  if (isAluna) {
    const cobaltSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.028, 1.43), cobaltTrimMat);
    cobaltSplitter.position.set(1.615, 0.305, 0);
    root.add(cobaltSplitter);
  }

  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.12, 1.40),
    isAluna ? whiteBodyMat : obsidianTrimMat
  );
  rearBumper.position.set(-1.55, 0.37, 0);
  root.add(tagShell(rearBumper));

  // LED Tail Lamps
  [-0.5, 0.5].forEach((tz) => {
    const tailLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.08, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.5 })
    );
    tailLamp.position.set(-1.565, 0.66, tz);
    root.add(tailLamp);
  });

  // Side Mirrors
  [-0.74, 0.74].forEach((mz) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.12), obsidianTrimMat);
    mirror.position.set(0.50, 0.98, mz);
    root.add(mirror);
  });

  // 7. Internal Spaceframe Roll-Cage, Underfloor LiFePO4 Battery Array & Rear E-Axle (for X-Ray CAD Mode!)
  const internals = new THREE.Group();
  const cageMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    metalness: 0.85,
    roughness: 0.22,
  });

  // Longitudinal Frame Rails
  [-0.44, 0.44].forEach((rz) => {
    const floorRail = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.055, 0.055), cageMat);
    floorRail.position.set(0.0, 0.32, rz);
    internals.add(tagInternal(floorRail));

    const roofRail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.55, 10), cageMat);
    roofRail.rotation.z = Math.PI / 2;
    roofRail.position.set(-0.35, 1.40, rz * 1.15);
    internals.add(tagInternal(roofRail));
  });

  // Underfloor LiFePO4 / HV Traction Battery Pack (6 Glowing Cell Modules)
  for (let bx = -0.35; bx <= 0.4; bx += 0.25) {
    const moduleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.21, 0.13, 0.76),
      new THREE.MeshPhysicalMaterial({
        color: isAluna ? 0x2563eb : 0x059669,
        emissive: isAluna ? 0x38bdf8 : 0x10b981,
        emissiveIntensity: 0.5,
        metalness: 0.45,
        roughness: 0.25,
      })
    );
    moduleMesh.position.set(bx, 0.37, 0);
    internals.add(tagInternal(moduleMesh));
  }

  // Twin Cockpit Bucket Seats + Steering Wheel + Illuminated VCU Telemetry Screen
  [-0.28, 0.28].forEach((sz) => {
    const seatBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    seatBase.position.set(0.02, 0.56, sz);
    internals.add(tagInternal(seatBase));

    const seatBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.52, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    seatBack.position.set(-0.18, 0.84, sz);
    seatBack.rotation.z = 0.16;
    internals.add(tagInternal(seatBack));
  });

  const steeringWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.018, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x0f172a })
  );
  steeringWheel.position.set(0.38, 0.94, -0.28);
  steeringWheel.rotation.y = Math.PI / 2;
  steeringWheel.rotation.x = 0.4;
  internals.add(tagInternal(steeringWheel));

  // Center VCU Display Tablet
  const dashHud = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.14, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.1,
    })
  );
  dashHud.position.set(0.48, 0.96, 0);
  internals.add(tagInternal(dashHud));

  // Rear Electric Transaxle Motor & Inverter
  const eAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.44, 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  eAxle.rotation.x = Math.PI / 2;
  eAxle.position.set(-1.02, 0.34, 0);
  internals.add(tagInternal(eAxle));

  root.add(internals);

  // Wind-Tunnel Streamlines over Micro-Car Roof & Flanks
  root.add(
    buildAeroRibbons([
      [
        [2.1, 0.55, 0.0],
        [1.55, 0.95, 0.0],
        [0.5, 1.58, 0.0],
        [-0.9, 1.58, 0.0],
        [-2.0, 1.32, 0.0],
      ],
      [
        [2.1, 0.52, 0.45],
        [1.4, 0.72, 0.82],
        [0.0, 0.76, 0.84],
        [-1.5, 0.72, 0.78],
        [-2.1, 0.68, 0.55],
      ],
      [
        [2.1, 0.52, -0.45],
        [1.4, 0.72, -0.82],
        [0.0, 0.76, -0.84],
        [-1.5, 0.72, -0.78],
        [-2.1, 0.68, -0.55],
      ],
    ])
  );

  return root;
}

export function buildSvara() {
  return buildMicroCarPlatform({ isAluna: false });
}

export function buildAluna() {
  return buildMicroCarPlatform({ isAluna: true });
}

export const VEHICLE_BUILDERS = {
  oscar: buildOscar,
  saga: buildSaga,
  svara: buildSvara,
  aluna: buildAluna,
};
