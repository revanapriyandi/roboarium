// What happens to data, and what everybody agrees to. Every line has to be true for the code:
// whoever changes what is stored, sent or shown changes it here as well, and the date below.
import type { IconName } from '../ui/icon-shapes.ts';
import { ABOUT } from './about.ts';

export const CHANGED = '2026-12-25';

export type NoticeName = 'about' | 'privacy' | 'terms';

export interface NoticePart {
  icon: IconName;
  title: string;
  /** The same in one line. On a phone the points only come with a tap. */
  short: string;
  points: string[];
  /** Everybody can see this, so it stands out. */
  isOpenToAll?: boolean;
}

export interface NoticeText {
  title: string;
  intro: string;
  parts: NoticePart[];
}

const en: Record<NoticeName, NoticeText> = {
  about: ABOUT.en,
  privacy: {
    title: 'Your data',
    intro: 'Projects can belong to you, your employer or your clients. This is who can see what.',
    parts: [
      {
        icon: 'lock',
        title: 'Stays on your computer',
        short: 'Files, passwords, the name of your folder',
        points: [
          'The files of your projects. Roboarium never sends them.',
          'Passwords and keys of your AI accounts. Roboarium does not open the files with them.',
          'Your home folder, which is often your name. It is replaced by ~ in every text.',
          'Your profile and your settings. They stay in this browser.',
        ],
      },
      {
        icon: 'eye',
        title: 'Devices that you let in',
        short: 'The work of your agents, encrypted',
        points: [
          'Names of projects and changed files, tasks, commands with the end of their output, and what agents say. Pieces of code can be in there.',
          'It is encrypted on your computer and opened on that device. The server in between has no key.',
          'Who watches can neither send messages nor allow anything.',
        ],
      },
      {
        icon: 'walk',
        title: 'Others in the city',
        short: 'The name of your building, and what you do outside',
        isOpenToAll: true,
        points: [
          'The name of your building, for everybody.',
          'Where you stand and what you do on the street, but nothing from inside a building.',
          'What you write in the chat, for those around the same building. The server can read it, and keeps none of it.',
        ],
      },
      {
        icon: 'files',
        title: 'Kept on the server',
        short: 'Account number, names, your sign-in',
        points: [
          'The number and display name of your GitHub or Google account, but not your email address.',
          'The name of your building, and a number that stands for your computer.',
          'That you are signed in, for 30 days.',
        ],
      },
      {
        icon: 'unplug',
        title: 'Taking it back',
        short: 'Stop, lock out, sign out, delete',
        points: [
          'Ctrl+C in the terminal where “npx roboarium connect” runs, and nothing is sent any more.',
          'On your computer: access card, “Take access away”. That device is locked out within a second.',
          'Signing out also destroys the key to your building in this browser.',
          'Your name in the menu, “Delete account”: everything the server kept about you is gone, with no copy in Roboarium.',
        ],
      },
      {
        icon: 'alarm',
        title: 'What nobody can promise',
        short: 'Masking has limits, and servers have owners',
        points: [
          'Keys and passwords in commands and messages are masked where they are recognised. Not every one is.',
          'Whoever runs this server also delivers this page, so you have to trust them not to change it.',
          'Claude Code, Codex and the others send your work to their own companies, with or without Roboarium. Their terms apply to that.',
        ],
      },
      {
        icon: 'cloud',
        title: 'Cookie, address, weather',
        short: 'No advertising and no tracking',
        points: [
          'One cookie keeps you signed in. There are no statistics either.',
          'The server holds internet addresses in memory to slow down attacks, and does not write them down. A hosting company may keep records of its own.',
          'The weather comes from BMKG. It is asked for Jakarta, and nothing about you is in the question.',
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    intro: 'Short on purpose. With signing in or connecting a computer you agree to them.',
    parts: [
      {
        icon: 'folder',
        title: 'Projects of others',
        short: 'Ask before you show them',
        points: [
          'Only connect a computer when you may show the work on it. For code of an employer or a client, ask them first.',
          'You decide who comes into your building, and you answer for whom you let in.',
        ],
      },
      {
        icon: 'home',
        title: 'What is yours stays yours',
        short: 'Not sold, and trains no AI',
        points: [
          'Your projects, and everything your agents make, belong to you or to whom they belonged before.',
          'What passes through here is only shown to those you let in. It is not sold, and trains no AI.',
        ],
      },
      {
        icon: 'delegate',
        title: 'Your agents',
        short: 'Read a command before you allow it',
        points: [
          'Agents work on your computer and with your rights. Read a command before you allow it, and keep backups.',
          'Your AI accounts stay under the terms of Anthropic, OpenAI and the others.',
        ],
      },
      {
        icon: 'smile',
        title: 'On the street',
        short: 'Be kind, and write no secrets',
        points: [
          'No harassment, no threats, no advertising, and no names that pretend to be somebody else.',
          'Write no secrets and no personal data of others in the chat.',
          'Do not try to get into the building of somebody else, or to overload the server.',
        ],
      },
      {
        icon: 'alarm',
        title: 'What you can expect',
        short: 'Open source, without a warranty',
        points: [
          'Roboarium is open source under the MIT licence and comes without a warranty. It may change, fail or end.',
          'Whoever breaks these terms can lose their account here.',
          'When the terms change, the date at the top changes too.',
        ],
      },
    ],
  },
};

const id: Record<NoticeName, NoticeText> = {
  about: ABOUT.id,
  privacy: {
    title: 'Data Anda',
    intro: 'Project bisa milik Anda, kantor, atau klien. Inilah siapa yang bisa melihat apa.',
    parts: [
      {
        icon: 'lock',
        title: 'Tetap di komputer Anda',
        short: 'Berkas, kata sandi, nama folder',
        points: [
          'Berkas project Anda. Roboarium tidak pernah mengirimnya.',
          'Kata sandi dan kunci akun AI Anda. Roboarium tidak membuka berkas yang menyimpannya.',
          'Folder pribadi Anda, yang sering berisi nama Anda. Di semua teks diganti menjadi ~.',
          'Profil dan pengaturan Anda. Keduanya tersimpan di browser ini.',
        ],
      },
      {
        icon: 'eye',
        title: 'Perangkat yang Anda izinkan',
        short: 'Pekerjaan agent, terenkripsi',
        points: [
          'Nama project dan berkas yang diubah, tugas, perintah beserta akhir keluarannya, dan ucapan agent. Potongan kode bisa ikut terlihat di sana.',
          'Semuanya dienkripsi di komputer Anda dan dibuka di perangkat itu. Server di tengahnya tidak punya kunci.',
          'Yang memantau tidak bisa mengirim pesan atau mengizinkan apa pun.',
        ],
      },
      {
        icon: 'walk',
        title: 'Orang lain di kota',
        short: 'Nama gedung, posisi di jalan, chat',
        isOpenToAll: true,
        points: [
          'Nama gedung Anda, untuk semua orang.',
          'Posisi dan gerakan Anda di jalan, tetapi tidak ada yang terlihat dari dalam gedung.',
          'Tulisan Anda di chat, untuk orang di sekitar gedung yang sama. Server bisa membacanya, tetapi tidak menyimpannya.',
        ],
      },
      {
        icon: 'files',
        title: 'Disimpan di server',
        short: 'Nomor akun, nama, status masuk',
        points: [
          'Nomor dan nama tampilan akun GitHub atau Google Anda, tanpa alamat email.',
          'Nama gedung Anda, dan sebuah nomor yang mewakili komputer Anda.',
          'Status masuk Anda, selama 30 hari.',
        ],
      },
      {
        icon: 'unplug',
        title: 'Menarik kembali',
        short: 'Hentikan, cabut akses, keluar, hapus',
        points: [
          'Tekan Ctrl+C di terminal tempat “npx roboarium connect” berjalan, dan tidak ada lagi yang dikirim.',
          'Di komputer Anda: kartu akses, “Cabut akses”. Perangkat itu terkunci di luar dalam hitungan detik.',
          'Keluar dari akun juga memusnahkan kunci gedung Anda di browser ini.',
          'Nama Anda di menu, “Hapus akun”: semua yang disimpan server tentang Anda hilang, tanpa salinan di Roboarium.',
        ],
      },
      {
        icon: 'alarm',
        title: 'Yang tidak bisa dijanjikan',
        short: 'Batas penyamaran dan kepercayaan',
        points: [
          'Kunci dan kata sandi di dalam perintah dan pesan disamarkan jika dikenali. Tidak semuanya dikenali.',
          'Pengelola server ini juga yang mengirim halaman ini, jadi Anda perlu percaya bahwa mereka tidak mengubahnya.',
          'Claude Code, Codex, dan alat lain mengirim pekerjaan Anda ke perusahaannya masing-masing, dengan atau tanpa Roboarium. Untuk itu berlaku syarat mereka.',
        ],
      },
      {
        icon: 'cloud',
        title: 'Cookie, alamat, cuaca',
        short: 'Tanpa iklan dan tanpa pelacakan',
        points: [
          'Satu cookie menjaga Anda tetap masuk. Statistik juga tidak ada.',
          'Server mengingat alamat internet di memori untuk menahan serangan, dan tidak mencatatnya. Penyedia hosting bisa punya catatan sendiri.',
          'Cuaca berasal dari BMKG. Yang ditanyakan adalah Jakarta, tanpa keterangan apa pun tentang Anda.',
        ],
      },
    ],
  },
  terms: {
    title: 'Syarat penggunaan',
    intro: 'Sengaja singkat. Dengan masuk atau menghubungkan komputer, Anda menyetujuinya.',
    parts: [
      {
        icon: 'folder',
        title: 'Project milik orang lain',
        short: 'Minta izin sebelum menampilkannya',
        points: [
          'Hubungkan komputer hanya jika Anda boleh menampilkan pekerjaan di dalamnya. Untuk kode milik kantor atau klien, minta izin mereka dulu.',
          'Anda yang menentukan siapa yang masuk ke gedung Anda, dan bertanggung jawab atas siapa yang Anda izinkan.',
        ],
      },
      {
        icon: 'home',
        title: 'Milik Anda tetap milik Anda',
        short: 'Tidak dijual, tidak melatih AI',
        points: [
          'Project Anda dan semua hasil kerja agent tetap milik Anda atau pemilik asalnya.',
          'Yang lewat di sini hanya ditampilkan kepada orang yang Anda izinkan. Tidak dijual, dan tidak dipakai melatih AI.',
        ],
      },
      {
        icon: 'delegate',
        title: 'Agent Anda',
        short: 'Baca perintah sebelum mengizinkan',
        points: [
          'Agent bekerja di komputer Anda dengan hak akses Anda. Baca perintahnya sebelum mengizinkan, dan simpan cadangan.',
          'Akun AI Anda tetap mengikuti syarat Anthropic, OpenAI, dan penyedia lainnya.',
        ],
      },
      {
        icon: 'smile',
        title: 'Di jalan',
        short: 'Bersikap baik, jangan tulis rahasia',
        points: [
          'Tidak boleh melecehkan, mengancam, beriklan, atau memakai nama yang menyamar sebagai orang lain.',
          'Jangan menulis rahasia atau data pribadi orang lain di chat.',
          'Jangan mencoba menerobos gedung orang lain atau membebani server.',
        ],
      },
      {
        icon: 'alarm',
        title: 'Yang bisa Anda harapkan',
        short: 'Open source, tanpa jaminan',
        points: [
          'Roboarium adalah open source berlisensi MIT, tanpa jaminan. Layanan ini bisa berubah, gagal, atau berhenti.',
          'Yang melanggar syarat ini bisa kehilangan akunnya di sini.',
          'Jika syarat berubah, tanggal di atas ikut berubah.',
        ],
      },
    ],
  },
};

export const NOTICE_TEXTS = { en, id };
