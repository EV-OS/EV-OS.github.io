export const URL_SCRIPT =
  import.meta.env.VITE_APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzdEMe1RIvmo9G66MToDySmemkslKv3K3NbsnjiJ6XQNvBE42konlbYbdT25IiZhhg/exec';

export const CFG_INTRO = {
  videoSrc: '',
  durasiMs: 3250,
  fadeGelapMs: 1150,
};

export const LIST_SLIDE = [
  {
    id: 'timeline-2027',
    img: `${import.meta.env.BASE_URL}images/arrival-timeline.png`,
    mode: 'poster',
    lebarHp: '136%',
  },
  {
    id: 'double-trophy-2026',
    img: `${import.meta.env.BASE_URL}images/arrival-trophy.png?v=2`,
    mode: 'poster',
    lebarHp: '124%',
  },
  {
    id: 'next-generation-2027',
    img: `${import.meta.env.BASE_URL}images/arrival-nextgen.png?v=3`,
    mode: 'poster',
    lebarHp: '122%',
  },
];

export const DATA_LOKAL = [
  {
    nim: '164241028',
    email: 'arya.pratama@ftmm.unair.ac.id',
    name: 'Arya Pratama Wijaya',
    faculty: 'FTMM',
    status: 'interview',
  },
  {
    nim: '162241091',
    email: 'reza.mahendra@vokasi.unair.ac.id',
    name: 'Reza Mahendra Putra',
    faculty: 'Vokasi',
    status: 'not_selected',
  },
];

export const CONTOH_AKUN = [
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

export const STEP_LOLOS = [
  {
    no: '1',
    judul: 'Join the WhatsApp Group',
    isi: 'Join the WhatsApp group by clicking the green button and wait for the next information.',
  },
  {
    no: '2',
    judul: 'Prepare for Workshop Arrival',
    isi: 'Preparing arrival to campus for participating an offline internship program for a specified duration.',
  },
];

export const KONTAK_TIM = {
  linkGrup: 'https://chat.whatsapp.com/KBqenfmX5fVDqKMjyjryyY',
  cp: [
    {
      nama: 'Nayla',
      wa: 'https://wa.me/6281392053971',
    },
    {
      nama: 'Kafa',
      wa: 'https://wa.me/6282132617317',
    },
  ],
  lokasi: 'FTMM Kampus C, Universitas Airlangga, Surabaya',
};
