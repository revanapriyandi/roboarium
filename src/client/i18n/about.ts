// What Roboarium is, for everybody who comes to a server and has no account yet. It also says why
// somebody signs in, which GitHub and Google ask for.
import type { NoticeText } from './notice.ts';

const en: NoticeText = {
  title: 'What is Roboarium?',
  intro:
    'A live 3D city for people who work with coding agents such as Claude Code and Codex. Every agent is a robot at a desk of its own, so you see at a glance what it does and when it needs you.',
  parts: [
    {
      icon: 'eye',
      title: 'See your agents at work',
      short: 'Every project a floor, every agent a robot',
      points: [
        'It reads what Claude Code, Codex, Copilot CLI, Gemini CLI and OpenCode do on your computer, and shows it live.',
        'A robot waves when an agent waits for an answer. Agents that change the same file, repeat an error or fall silent stand out.',
        'On your own computer you can also answer, allow a command, or give a new task.',
      ],
    },
    {
      icon: 'cloud',
      title: 'Watch from anywhere',
      short: 'From a phone or another computer',
      points: [
        'Run “npx roboarium connect” on your computer and open your building here, in the browser.',
        'What your agents do is encrypted on your computer. This server passes it on and cannot read it.',
        'Only devices that you let in can watch, and they cannot steer.',
      ],
    },
    {
      icon: 'walk',
      title: 'Meet others',
      short: 'A city with the buildings of everybody',
      points: [
        'Your building stands in a city with those of others. Walk around, wave and chat on the street.',
        'The buildings of others are locked, and so is yours.',
      ],
    },
    {
      icon: 'lock',
      title: 'Why you sign in',
      short: 'So that your building is yours alone',
      points: [
        'Signing in with GitHub or Google tells Roboarium who you are, so that only you can open your building.',
        'It keeps the number of your account and your display name, and shows that name to you. It does not ask for your email address, files, contacts or anything else.',
        'You can delete your account at any time in the menu. More about this stands under “Your data”.',
      ],
    },
    {
      icon: 'files',
      title: 'Open source',
      short: 'Free, under the MIT licence',
      points: [
        'The code is at github.com/revanapriyandi/roboarium. You can also run it without this server, or run a server of your own.',
      ],
    },
  ],
};

const id: NoticeText = {
  title: 'Apa itu Roboarium?',
  intro:
    'Kota 3D langsung untuk orang yang bekerja dengan agent coding seperti Claude Code dan Codex. Setiap agent adalah robot di mejanya sendiri, jadi sekali lihat Anda tahu apa yang ia kerjakan dan kapan ia membutuhkan Anda.',
  parts: [
    {
      icon: 'eye',
      title: 'Lihat agent bekerja',
      short: 'Satu lantai per project, satu robot per agent',
      points: [
        'Roboarium membaca apa yang dikerjakan Claude Code, Codex, Copilot CLI, Gemini CLI, dan OpenCode di komputer Anda, lalu menampilkannya langsung.',
        'Robot melambai saat agent menunggu jawaban. Agent yang mengubah berkas yang sama, mengulang kesalahan, atau terdiam akan terlihat menonjol.',
        'Di komputer Anda sendiri, Anda juga bisa menjawab, mengizinkan perintah, atau memberi tugas baru.',
      ],
    },
    {
      icon: 'cloud',
      title: 'Pantau dari mana saja',
      short: 'Dari ponsel atau komputer lain',
      points: [
        'Jalankan “npx roboarium connect” di komputer Anda, lalu buka gedung Anda di sini lewat browser.',
        'Pekerjaan agent dienkripsi di komputer Anda. Server ini hanya meneruskannya dan tidak bisa membacanya.',
        'Hanya perangkat yang Anda izinkan yang bisa memantau, dan perangkat itu tidak bisa mengendalikan.',
      ],
    },
    {
      icon: 'walk',
      title: 'Bertemu orang lain',
      short: 'Kota berisi gedung semua orang',
      points: [
        'Gedung Anda berdiri di kota bersama gedung orang lain. Anda bisa berjalan-jalan, melambai, dan mengobrol di jalan.',
        'Gedung orang lain terkunci, begitu juga gedung Anda.',
      ],
    },
    {
      icon: 'lock',
      title: 'Mengapa perlu masuk',
      short: 'Agar gedung Anda hanya milik Anda',
      points: [
        'Dengan masuk lewat GitHub atau Google, Roboarium tahu siapa Anda, sehingga hanya Anda yang bisa membuka gedung Anda.',
        'Yang disimpan adalah nomor akun dan nama tampilan Anda, dan nama itu ditampilkan kepada Anda. Alamat email, berkas, kontak, dan hal lain tidak diminta.',
        'Akun bisa Anda hapus kapan saja lewat menu. Penjelasan lengkapnya ada di “Data Anda”.',
      ],
    },
    {
      icon: 'files',
      title: 'Open source',
      short: 'Gratis, berlisensi MIT',
      points: [
        'Kodenya ada di github.com/revanapriyandi/roboarium. Anda juga bisa memakainya tanpa server ini, atau menjalankan server sendiri.',
      ],
    },
  ],
};

export const ABOUT = { en, id };
