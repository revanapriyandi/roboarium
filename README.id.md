# Roboarium

**Lihat agent coding Anda bekerja, dan kendalikan mereka.** Roboarium adalah dunia 3D terbuka yang berjalan langsung di komputer Anda sendiri. Setiap project punya bengkel sendiri di sana, dan setiap agent menjadi robot yang bekerja di mejanya sendiri. Layar di meja menunjukkan apa yang dikerjakan, dan robotnya bangkit saat membutuhkan Anda atau sudah selesai.

[English](README.md)

![Sebuah bengkel dengan para agent-nya. Satu menunggu jawaban.](docs/images/room.jpg)

## Mengapa

Jalankan tiga agent dengan beberapa pembantu, dan Anda cepat kehilangan jejak. Satu menunggu jawaban yang tidak terlihat. Dua menulis ulang berkas yang sama. Yang lain gagal pada tes yang sama untuk keenam kalinya. Roboarium memperlihatkannya sekilas:

- **Membutuhkan Anda:** robotnya datang ke karpet kuning dan melambai. Izinkan atau tolak perintahnya langsung di sana.
- **Bentrok:** percikan merah menghubungkan agent yang mengubah berkas yang sama.
- **Berputar-putar:** agent gagal pada pemeriksaan yang sama tiga kali atau lebih.
- **Diam:** agent terlalu lama tidak bersuara.
- **Jatah habis:** akun Claude Code lain bisa mengambil alih sesinya.

Papan nama di atas bengkel berubah kuning bila ada yang membutuhkan Anda, jadi terlihat dari jauh.

Dari jauh, bengkel tampak sebagai gedung kantor di tengah kota, makin tinggi bila agent-nya makin banyak. Jendela yang menyala berarti ada yang bekerja, dan awan hujan menandai bengkel dengan bentrokan, pengulangan, atau jatah yang habis. Gedungnya terbuka saat Anda mendekat.

Setiap berkas yang diubah menjadi satu bata di menara tengah bengkelnya, dengan warna agent yang menulisnya.

## Mulai

Anda membutuhkan [Node.js](https://nodejs.org) 22.18 atau lebih baru. Paketnya belum ada di npm, jadi jalankan dari kode sumber:

```sh
git clone https://github.com/revanapriyandi/roboarium.git
cd roboarium
npm install
npm run build
npm start
```

Agent Anda muncul dengan sendirinya. Untuk mencoba dengan agent buatan, pakai `npm start -- --demo`.

## Menjelajah

![Kota dengan kantor beberapa project.](docs/images/world.jpg)

| Untuk                                       | Lakukan                                                       |
| ------------------------------------------- | ------------------------------------------------------------- |
| Melihat sekeliling                          | Seret, atau satu jari                                         |
| Zoom, dari wajah robot sampai seluruh dunia | Gulir, atau dua jari                                          |
| Bergerak                                    | `W` `A` `S` `D` atau tombol panah, lebih cepat dengan `Shift` |
| Menggeser dunia                             | Tombol kanan mouse, atau dua jari                             |
| Mengikuti dan mengendalikan robot           | Klik robotnya, atau pilih di daftar                           |
| Terbang ke sebuah project                   | Pilih di bagian atas, atau klik gedungnya yang tertutup       |

### Berjalan sendiri

![Anda di depan robot yang menunggu jawaban.](docs/images/walk.jpg)

Tekan tombol jejak kaki di bagian atas untuk masuk ke dunia sebagai manusia. Berjalan dengan `W` `A` `S` `D`, berlari dengan `Shift`, atau klik tempat tujuan. Di dekat robot, tekan `E` untuk berbicara dengannya dan `Esc` untuk mengakhirinya.

Waktu di dunia ini mengikuti jam komputer Anda, dari matahari terbit sampai malam. Tombol matahari atau bulan mengganti siang dan malam.

Komputer yang lambat mendapat bayangan lebih sederhana dan hiasan lebih sedikit, dan pada akhirnya 30 gambar per detik yang rata. Gambarnya tetap tajam.

Paling banyak sembilan project punya bengkel pada saat yang sama. Daftar di bawah selalu menampilkan semuanya.

## Yang didukung

| Alat                             | Pantau         | Mulai tugas | Lanjutkan sesi | Kirim pesan saat bekerja       |
| -------------------------------- | -------------- | ----------- | -------------- | ------------------------------ |
| Claude Code                      | ya             | ya          | ya             | ya, setelah kendali dinyalakan |
| Codex                            | ya             | ya          | ya             | tidak                          |
| GitHub Copilot CLI               | ya             | tidak       | tidak          | tidak                          |
| Gemini CLI                       | ya             | tidak       | tidak          | tidak                          |
| OpenCode                         | ya             | tidak       | tidak          | tidak                          |
| [Alat lain](docs/other-tools.md) | ya, lewat HTTP | tidak       | tidak          | tidak                          |

Kendali menambahkan hook ke pengaturan Claude Code. Fitur ini mati sampai Anda menyalakannya, membuat cadangan lebih dulu, dan hanya menghapus hook miliknya sendiri saat dimatikan.

## Privasi

- Server hanya bisa dibuka dari komputer Anda, dan setiap permintaan membutuhkan kunci yang dibuat di komputer Anda.
- Roboarium membaca berkas sesi yang memang sudah ditulis alat-alat itu, dan tidak mengirim apa pun ke pihak lain.
- Kunci dan kata sandi dalam perintah disamarkan bila dikenali. Periksa dulu sebelum membagikan tangkapan layar.

## Lisensi

[MIT](LICENSE). Ikon dari [Lucide](https://lucide.dev) (ISC). Karakter manusianya dari [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) (MIT).
