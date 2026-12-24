// What the page says about everybody who can be recruited.
import type { Role } from '../../shared/team.ts';

export interface RoleText {
  name: string;
  short: string;
  does: [string, string, string];
}

const en: Record<Role, RoleText> = {
  architect: {
    name: 'Architect',
    short: 'Plans before others build',
    does: ['Chooses structure and libraries', 'Writes down decisions', 'Points out risks early'],
  },
  frontend: {
    name: 'Frontend',
    short: 'Builds what people see',
    does: ['Components and pages', 'Phones and wide screens', 'Loading, empty and error states'],
  },
  backend: {
    name: 'Backend',
    short: 'Builds servers and logic',
    does: ['APIs and business rules', 'Checks input from outside', 'A test for every endpoint'],
  },
  mobile: {
    name: 'Mobile',
    short: 'Builds the app for phones',
    does: ['Android and iOS', 'Works with a slow network', 'Follows the platform'],
  },
  designer: {
    name: 'Designer',
    short: 'Decides how it looks and feels',
    does: ['Flow and layout', 'Colours, type and tokens', 'Contrast that everybody can read'],
  },
  database: {
    name: 'Database',
    short: 'Models and queries the data',
    does: ['Tables and constraints', 'Migrations with a way back', 'Fast queries'],
  },
  tester: {
    name: 'Tester',
    short: 'Finds what does not work',
    does: ['Writes and runs tests', 'Covers edges and errors', 'Reports with the output'],
  },
  security: {
    name: 'Security',
    short: 'Looks for ways in',
    does: ['Sign-in and permissions', 'Leaked secrets', 'Only reports, changes nothing'],
  },
  devops: {
    name: 'DevOps',
    short: 'Builds and delivers',
    does: ['Continuous integration', 'Repeatable builds', 'Never deploys unasked'],
  },
  writer: {
    name: 'Writer',
    short: 'Explains the project',
    does: ['Readme and guides', 'Commands that were tried', 'Short and clear'],
  },
  data: {
    name: 'Data',
    short: 'Cleans and analyses data',
    does: ['Collects and cleans', 'Scripts that run again', 'Says what is missing'],
  },
  reviewer: {
    name: 'Reviewer',
    short: 'Reads it before it counts as done',
    does: ['Finds mistakes that matter', 'Ranks them', 'Only reports, changes nothing'],
  },
};

const id: Record<Role, RoleText> = {
  architect: {
    name: 'Arsitek',
    short: 'Merancang sebelum yang lain membangun',
    does: ['Memilih struktur dan library', 'Mencatat keputusan', 'Menunjukkan risiko sejak awal'],
  },
  frontend: {
    name: 'Frontend',
    short: 'Membangun yang dilihat orang',
    does: ['Komponen dan halaman', 'Ponsel dan layar lebar', 'Kondisi memuat, kosong, dan gagal'],
  },
  backend: {
    name: 'Backend',
    short: 'Membangun server dan logika',
    does: ['API dan aturan bisnis', 'Memeriksa data dari luar', 'Tes untuk setiap endpoint'],
  },
  mobile: {
    name: 'Mobile',
    short: 'Membangun aplikasi ponsel',
    does: ['Android dan iOS', 'Tetap jalan saat sinyal lemah', 'Mengikuti kebiasaan platform'],
  },
  designer: {
    name: 'Desainer',
    short: 'Menentukan tampilan dan rasanya',
    does: ['Alur dan tata letak', 'Warna, huruf, dan token', 'Kontras yang mudah dibaca'],
  },
  database: {
    name: 'Database',
    short: 'Merancang data dan kuerinya',
    does: ['Tabel dan batasannya', 'Migrasi yang bisa dibatalkan', 'Kueri yang cepat'],
  },
  tester: {
    name: 'Penguji',
    short: 'Mencari yang tidak beres',
    does: [
      'Menulis dan menjalankan tes',
      'Mencakup kasus tepi dan galat',
      'Melapor beserta hasilnya',
    ],
  },
  security: {
    name: 'Keamanan',
    short: 'Mencari celah masuk',
    does: ['Masuk akun dan izin', 'Rahasia yang bocor', 'Hanya melapor, tidak mengubah'],
  },
  devops: {
    name: 'DevOps',
    short: 'Membangun dan mengirim rilis',
    does: ['Pemeriksaan otomatis (CI)', 'Build yang bisa diulang', 'Tidak merilis tanpa diminta'],
  },
  writer: {
    name: 'Penulis',
    short: 'Menjelaskan project',
    does: ['Readme dan panduan', 'Perintah yang sudah dicoba', 'Singkat dan jelas'],
  },
  data: {
    name: 'Data',
    short: 'Membersihkan dan menganalisis data',
    does: ['Mengumpulkan dan merapikan', 'Skrip yang bisa diulang', 'Menyebutkan yang kurang'],
  },
  reviewer: {
    name: 'Peninjau',
    short: 'Membaca sebelum dianggap selesai',
    does: ['Menemukan kesalahan penting', 'Mengurutkannya', 'Hanya melapor, tidak mengubah'],
  },
};

export const ROLE_TEXTS = { en, id };
