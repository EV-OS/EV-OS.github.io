export const SCRIPT_URL =
  import.meta.env.VITE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzdEMe1RIvmo9G66MToDySmemkslKv3K3NbsnjiJ6XQNvBE42konlbYbdT25IiZhhg/exec';

export const INTRO_CONFIG = {
  videoSrc: '', // e.g. '/videos/intro.mp4' when ready
  fallbackDurationMs: 3250,
  fadeOutToDarkMs: 1150,
};

/**
 * PHASE 1 ARRIVAL BACKGROUND TEMPLATE (2/5 LEFT BLANK + 3/5 RIGHT DESIGN):
 * Recommended canvas size: 1920 x 1080 (16:9)
 * - Left 2/5 (0px – 768px / 0% – 40%): Blank dark space for PC headline & CTA.
 * - Right 3/5 (768px – 1920px / 40% – 100%): Your announcement visual design.
 * On Mobile, the left 2/5 is automatically cropped out and the right 3/5 is zoomed to 100% phone width!
 */
export const ARRIVAL_BACKGROUNDS = [
  {
    id: 'timeline-2027',
    image: `${import.meta.env.BASE_URL}images/arrival-timeline.png`,
    mode: 'poster-stage',
    mobileWidth: '136%',
  },
  {
    id: 'double-trophy-2026',
    image: `${import.meta.env.BASE_URL}images/arrival-trophy.png?v=2`,
    mode: 'poster-stage',
    mobileWidth: '124%',
  },
  {
    id: 'next-generation-2027',
    image: `${import.meta.env.BASE_URL}images/arrival-nextgen.png?v=3`,
    mode: 'poster-stage',
    mobileWidth: '122%',
  },
];

export const APPLICANTS_DB = [
  {
    nim: '164241028',
    email: 'arya.pratama@ftmm.unair.ac.id',
    name: 'Arya Pratama Wijaya',
    faculty: 'FTMM — Electrical Engineering',
    status: 'interview', // 'interview' = Passed CV Screening -> Next Interview Phase
    applicationId: 'EVOS-27-0142',
  },
  {
    nim: '163241054',
    email: 'nadia.kusuma@ftmm.unair.ac.id',
    name: 'Nadia Kusuma Wardani',
    faculty: 'FTMM — Robotics & AI Engineering',
    status: 'interview',
    applicationId: 'EVOS-27-0189',
  },
  {
    nim: '162241091',
    email: 'reza.mahendra@vokasi.unair.ac.id',
    name: 'Reza Mahendra Putra',
    faculty: 'Faculty of Vocational Studies',
    status: 'not_selected',
    applicationId: 'EVOS-27-0231',
  },
];

export const DEMO_SHORTCUTS = [
  {
    label: 'Demo: Passed to Interview',
    nim: '164241028',
    email: 'arya.pratama@ftmm.unair.ac.id',
  },
  {
    label: 'Demo: Not Selected',
    nim: '162241091',
    email: 'reza.mahendra@vokasi.unair.ac.id',
  },
];

export const INTERVIEW_STEPS = [
  {
    step: '1',
    title: 'Join the WhatsApp Group',
    detail:
      'Join the WhatsApp group by clicking the green button and wait for the next information.',
  },
  {
    step: '2',
    title: 'Prepare for Workshop Arrival',
    detail:
      'Preparing arrival to campus for participating an offline internship program for a specified duration.',
  },
];

export const IMPORTANT_DATES = [
  {
    date: '04 - 17 Jan 2027',
    label: 'Internship Phase (OFFLINE)',
    note: 'Workshop, Kampus C Universitas Airlangga',
  },
  {
    date: '18 - 19 Jan 2027',
    label: 'Internship Presentation (OFFLINE)',
    note: 'Workshop, Kampus C Universitas Airlangga',
  },
  {
    date: '20 Jan 2027',
    label: 'Live Interview Phase (OFFLINE)',
    note: 'Workshop, Kampus C Universitas Airlangga',
  },
  {
    date: '30 Jan 2027',
    label: 'Final Cohort Announcement',
    note: 'Official EV-OS 2027 team roster release',
  },
];

export const RECRUITMENT_CONTACTS = {
  scheduleUrl: '#book-slot',
  groupUrl: 'https://chat.whatsapp.com/KBqenfmX5fVDqKMjyjryyY',
  pics: [
    {
      name: 'Nayla',
      waUrl: 'https://wa.me/6281392053971',
    },
    {
      name: 'Kafa',
      waUrl: 'https://wa.me/6282132617317',
    },
  ],
  location: 'FTMM Kampus C, Universitas Airlangga, Surabaya',
};
