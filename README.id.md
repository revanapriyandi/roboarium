# Roboarium

**Lihat agent coding Anda bekerja, dan kendalikan mereka.** Roboarium adalah kota 3D yang berjalan langsung di komputer Anda sendiri. Semua project Anda ada di satu gedung kantor, masing-masing di lantainya sendiri, dan setiap agent menjadi robot yang bekerja di mejanya sendiri. Layar di meja menunjukkan apa yang dikerjakan, dan robotnya bangkit saat membutuhkan Anda atau sudah selesai.

[English](README.md)

![Sebuah lantai dengan para agent-nya. Satu menunggu jawaban.](docs/images/room.jpg)

## Mengapa

Jalankan tiga agent dengan beberapa pembantu, dan Anda cepat kehilangan jejak. Satu menunggu jawaban yang tidak terlihat. Dua menulis ulang berkas yang sama. Yang lain gagal pada tes yang sama untuk keenam kalinya. Roboarium memperlihatkannya sekilas:

- **Membutuhkan Anda:** robotnya datang ke karpet kuning dan melambai. Izinkan atau tolak perintahnya langsung di sana.
- **Bentrok:** percikan merah menghubungkan agent yang mengubah berkas yang sama.
- **Berputar-putar:** agent gagal pada pemeriksaan yang sama tiga kali atau lebih.
- **Diam:** agent terlalu lama tidak bersuara.
- **Jatah habis:** akun Claude Code lain bisa mengambil alih sesinya, atau tugas berikutnya dimulai dengan akun lain.

Lift, tangga, dan tombol angka membawa Anda ke sebuah lantai. Papan namanya berubah kuning bila ada yang membutuhkan Anda, dan merah saat ada bentrokan, pengulangan, atau jatah yang habis, jadi terlihat dari jalan. Agent yang memimpin punya ruangan sendiri, dan project dengan banyak agent mendapat lantai tambahan.

Setiap berkas yang diubah menjadi satu bata di menara tengah lantainya, dengan warna agent yang menulisnya.

## Mulai

Anda membutuhkan [Node.js](https://nodejs.org) 22.18 atau lebih baru. Lalu:

```sh
npx roboarium
```

Agent Anda muncul dengan sendirinya. Untuk mencoba dengan agent buatan, pakai `npx roboarium --demo`. Untuk menjalankannya dari kode sumber, lihat [CONTRIBUTING.md](CONTRIBUTING.md).

## Menjelajah

![Kota dengan gedung Anda di tengahnya.](docs/images/world.jpg)

Anda berada di kota sebagai manusia, dan melihat diri sendiri dari belakang. `V` mengganti pandangan: dari belakang, lewat mata, atau dari udara.

| Untuk                                       | Lakukan                                                    |
| ------------------------------------------- | ---------------------------------------------------------- |
| Berjalan, lari, lompat                      | `W` `A` `S` `D`, `Shift`, `Space`, atau joystick di ponsel |
| Menoleh                                     | Tahan tombol kanan mouse, atau seret dengan satu jari      |
| Zoom                                        | Gulir, atau dua jari                                       |
| Bicara dengan robot, duduk, memakai sesuatu | `E`, atau klik                                             |
| Pergi ke sebuah lantai                      | `0` sampai `9`, lift, atau pilih project di bagian atas    |
| Ke agent berikutnya yang menunggu           | `J`                                                        |
| Memulai tugas, atau project baru            | `N`, `B`                                                   |

`?` menampilkan semua tombol, dan `O` mengatur kecepatan, lebar pandang, dan grafik.

**Dari udara, kameranya bekerja seperti di Blender:**

| Untuk                                | Lakukan                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------- |
| Memutar mengelilingi yang dilihat    | Tombol tengah mouse, tombol kiri di tempat kosong, atau satu jari           |
| Menggeser                            | `Shift` dan tombol tengah, tombol tangan di kanan, atau dua jari            |
| Zoom                                 | Gulir ke arah sesuatu, atau `Ctrl` dan tombol tengah                        |
| Melihat dari depan, kanan, atau atas | `1`, `3`, dan `7` di numpad, atau sumbu pada gizmo. `9` untuk sisi seberang |
| Memutar sedikit demi sedikit         | `2`, `4`, `6`, dan `8` di numpad                                            |
| Kembali ke robot atau lantai         | `.` di numpad                                                               |

![Anda di depan gedung sendiri. Satpam meminta kartu akses.](docs/images/walk.jpg)

**Project baru** dimulai di ruang rapat. Tulis hasil yang Anda mau, lalu rekrut timnya: Roboarium menyarankan siapa yang dibutuhkan, dan menuliskannya ke `.claude/agents` di folder baru.

Kota ini mengikuti jam komputer Anda dan cuaca Jakarta yang sebenarnya, dari data terbuka [BMKG](https://www.bmkg.go.id), jadi semua orang melihat langit yang sama. Setiap keadaan cuaca dari BMKG punya awannya sendiri, dari hari cerah sampai hujan petir. `ROBOARIUM_WEATHER=off` mematikannya.

Komputer yang lambat mendapat bayangan lebih sederhana dan hiasan lebih sedikit, dan pada akhirnya 30 gambar per detik yang rata. Gambarnya tetap tajam.

## Memantau dari tempat lain

Sebuah server kecil mempertemukan komputer dan ponsel Anda.

**Di server yang memakai akun, masuk dulu.** Buka halamannya, lanjutkan dengan GitHub atau Google, lalu beri nama gedung Anda. Setelah itu halamannya menampilkan satu perintah untuk komputer tempat agent bekerja. Komputer tanpa akun akan ditolak.

**Di server Anda sendiri tanpa akun,** jalankan ini. Muncul tautan dan kode QR:

```sh
npx roboarium connect --relay https://relay-anda.example
```

- Perangkat baru mengetuk dulu. Kedua layar menampilkan kode yang sama, dan Anda mengizinkannya di komputer.
- Pekerjaan agent dienkripsi antara komputer Anda dan perangkat itu. Servernya tidak punya kunci.
- Yang memantau tidak bisa mengendalikan: tidak ada pesan, izin, atau tugas baru.
- `--new-link` mengeluarkan semua orang. Satu tautan hanya jalan di satu komputer pada satu waktu, yaitu yang terbaru.

Cara menjalankan server sendiri dengan Docker, termasuk login GitHub dan Google, ada di [docs/hosting.md](docs/hosting.md) (bahasa Inggris). Server publik terbuka di [roboarium.rnevio.com](https://roboarium.rnevio.com).

## Yang didukung

| Alat                             | Pantau         | Mulai tugas | Lanjutkan sesi | Kirim pesan saat bekerja       |
| -------------------------------- | -------------- | ----------- | -------------- | ------------------------------ |
| Claude Code                      | ya             | ya          | ya             | ya, setelah kendali dinyalakan |
| Codex                            | ya             | ya          | ya             | tidak                          |
| GitHub Copilot CLI               | ya             | tidak       | tidak          | tidak                          |
| Gemini CLI                       | ya             | tidak       | tidak          | tidak                          |
| OpenCode                         | ya             | tidak       | tidak          | tidak                          |
| [Alat lain](docs/other-tools.md) | ya, lewat HTTP | tidak       | tidak          | tidak                          |

Claude Code dan Codex bisa punya **beberapa akun** di satu komputer, di menu Akun AI. Akun ini tidak ada hubungannya dengan akun di server.

Kendali menambahkan hook ke pengaturan Claude Code. Fitur ini mati sampai Anda menyalakannya, membuat cadangan lebih dulu, dan hanya menghapus hook miliknya sendiri saat dimatikan.

## Privasi

- Server hanya bisa dibuka dari komputer Anda, dan setiap permintaan membutuhkan kunci yang dibuat di komputer Anda.
- Roboarium membaca berkas sesi yang memang sudah ditulis alat-alat itu. Di komputer Anda sendiri, tidak ada data tentang Anda atau agent yang dikirim. Ia hanya menanyakan cuaca kepada BMKG.
- Selama Anda berbagi, orang lain melihat apa yang tertulis di menu **Data Anda**, dan tidak lebih.
- Kunci dan kata sandi dalam perintah disamarkan bila dikenali. Periksa dulu sebelum membagikan tangkapan layar.

## Lisensi

[MIT](LICENSE). Ikon dari [Lucide](https://lucide.dev) (ISC). Karakter manusianya dari [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT).
