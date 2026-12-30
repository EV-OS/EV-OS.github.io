export const HERO_SLIDES = [
  {
    id: 'identity',
    eyebrow: 'AIRLANGGA EV RESEARCH TEAM',
    titleLead: 'EV-OS',
    titleAccent: 'UNAIR',
    titlePlain: 'EV-OS Universitas Airlangga',
    hashtag: '#VoltsForFuture |',
    subtitle:
      "Engineering Universitas Airlangga's future in electric vehicle innovation and national motorsport.",
    ctaLabel: 'Explore',
    href: '#fleet',
    image: '/images/oscar-track.jpg',
    objectPosition: 'center 55%',
  },
  {
    id: 'plnice',
    eyebrow: 'PLN ICE 2026 · DESIGN ENGINEERING',
    titleLead: 'DOUBLE',
    titleAccent: 'CHAMPIONS',
    titlePlain: 'PLN ICE 2026 Double Champions',
    hashtag: '',
    subtitle:
      '1st Place Micro Car EV and 1st Place Gokart EV at the PLN Innovation & Competition in Electricity.',
    ctaLabel: 'Track Record',
    href: '#record',
    image: '/images/oscar-profile.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'recruitment2027',
    eyebrow: 'OPEN CALL · COHORT 2027',
    titleLead: 'THE NEW',
    titleAccent: 'CHAPTER',
    titlePlain: 'EV-OS Cohort 2027 Recruitment',
    hashtag: '',
    subtitle:
      'Begins with you. Join our mechanical, electrical, embedded, and management divisions for 2027.',
    ctaLabel: 'Join 2027',
    actionType: 'apply',
    image: '/images/saga-track.jpg',
    objectPosition: 'center 38%',
  },
  {
    id: 'fleet4',
    eyebrow: 'FTMM · FOUR PLATFORMS',
    titleLead: 'MEET THE',
    titleAccent: 'FLEET',
    titlePlain: 'EV-OS Four Electric Machines',
    hashtag: '',
    subtitle:
      'OSCAR, SAGA, SVARA, and ALUNA. Lighter. Cleaner. Engineered from the ground up in Surabaya.',
    ctaLabel: 'Discover Fleet',
    href: '#fleet',
    image: '/images/oscar-track.jpg',
    objectPosition: 'center 40%',
  },
];

export const FLEET_VEHICLES = [
  {
    id: 'oscar',
    index: '01',
    name: 'OSCAR',
    accent: '404',
    category: 'PROTOTYPE STREAMLINER EV',
    tagline: 'Carbon-fiber teardrop monocoque engineered for maximum energy efficiency.',
    glowColor: 'rgba(37, 99, 235, 0.36)',
    cameraPreset: { pos: [4.45, 1.42, 4.15], target: [0, 0.42, 0] },
  },
  {
    id: 'saga',
    index: '02',
    name: 'SAGA',
    accent: 'M1',
    category: 'ELECTRIC MOTORCYCLE',
    tagline: 'High-torque electric streetfighter built around a central battery monolith.',
    glowColor: 'rgba(56, 189, 248, 0.30)',
    cameraPreset: { pos: [3.6, 1.48, 3.6], target: [0, 0.68, 0] },
  },
  {
    id: 'svara',
    index: '03',
    name: 'SVARA',
    accent: '103',
    category: 'UTILITY MICRO EV',
    tagline: 'Modular tubular-frame micro utility vehicle built for rugged urban mobility.',
    glowColor: 'rgba(29, 78, 216, 0.36)',
    cameraPreset: { pos: [4.45, 1.72, 4.45], target: [0, 0.68, 0] },
  },
  {
    id: 'aluna',
    index: '04',
    name: 'ALUNA',
    accent: 'EV',
    category: 'URBAN MICRO EV',
    tagline: '1st Place National Champion at PLN ICE 2026 in Design Engineering.',
    glowColor: 'rgba(96, 165, 250, 0.32)',
    cameraPreset: { pos: [4.4, 1.68, 4.4], target: [0, 0.68, 0] },
  },
];

export const TRACK_RECORDS = [
  {
    event: 'PLN ICE 2026',
    result: '1st Place — Micro Car EV',
    note: 'Design Engineering Category',
  },
  {
    event: 'PLN ICE 2026',
    result: '1st Place — Gokart EV',
    note: 'Design Engineering Category',
  },
  {
    event: 'KMHE NATIONAL',
    result: 'Prototype EV Streamliner',
    note: 'OSCAR #404 Carbon Monocoque',
  },
  {
    event: 'TWO-WHEEL R&D',
    result: 'Electric Streetfighter',
    note: 'SAGA Mid-Drive Prototype',
  },
];

export const DIVISIONS_2027 = [
  {
    name: 'Mechanical',
    summary: 'Vehicle dynamics, chassis fabrication, CAD surfacing, and composite aerodynamics.',
  },
  {
    name: 'Electrical',
    summary: 'Battery management systems, motor controllers, power electronics, and HV wiring.',
  },
  {
    name: 'Embedded',
    summary: 'Vehicle control firmware, CAN-bus telemetry, and digital cockpit interfaces.',
  },
  {
    name: 'Non-Technical',
    summary: 'Team management, corporate sponsorship, competition logistics, and creative media.',
  },
];
