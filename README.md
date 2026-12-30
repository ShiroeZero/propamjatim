# PAMWAS Studio — Generator Administrasi Pengawasan

Aplikasi statis untuk menyiapkan berkas PAMWAS berbagai kegiatan dari satu set data penugasan. Workspace browser tanpa server atau akun.

## Menu

- Dashboard: ringkasan pekerjaan dan biaya
- Daftar PAMWAS: banyak proyek, duplikasi dan kegiatan baru
- Data Penugasan: Sprin, dasar hukum, penandatangan, nomor ND, narasi laporan
- Jadwal: satu judul untuk beberapa tanggal, luar/dalam mako, SPD
- Personel & Anggaran: nama, pangkat, NRP, jabatan, tarif, akumulasi
- Generator Dokumen: ekspor Word, pratinjau, cetak PDF dan paket ZIP
- Foto & Lampiran: foto kegiatan, keterangan waktu tanpa peta, lampiran Word
- Pengaturan: template Word final dan cadangan data JSON

## Delapan jenis dokumen

1. Nota Dinas anggaran dan lampiran rincian.
2. Rekapitulasi rencana penarikan uang harian.
3. Absensi — dua tanggal dalam satu lembar (lebih dari dua hari dilanjutkan halaman berikutnya).
4. SPD menurut kegiatan luar mako.
5. Perwabku: rekap biaya, nominatif, rincian anggaran, rincian tiap personel.
6. Daftar nominatif tersendiri.
7. LAPGAS BAB I–V berdasarkan narasi yang diinput.
8. Lampiran dokumentasi kegiatan beserta foto.

**Data contoh PAG 2026** memiliki lima kegiatan luar mako selama sembilan hari dan tarif awal Rp117.000 per orang per hari. Dengan enam personel totalnya Rp6.318.000. Ini hanya contoh; identitas dan nomor dokumen harus diisi dari sumber resmi.

## Cara menggunakan

1. Buka aplikasi dan buat PAMWAS baru atau gunakan contoh.
2. Isi Data Penugasan termasuk tarif, Sprin dan pejabat yang benar.
3. Masukkan Jadwal Kegiatan, pilih luar/dalam mako, masukkan nomor SPD.
4. Masukkan semua personel.
5. Isi hasil kegiatan bila membutuhkan LAPGAS, dan unggah foto bila ada.
6. Buka Generator Dokumen dan ekspor Word per jenis atau paket ZIP.
7. Periksa setiap naskah hasil ekspor dan otorisasinya sebelum digunakan.

## Template DOCX agar format asli tidak berubah

Generator bawaan menghasilkan Word dengan struktur administrasi kerja, bukan jaminan replika piksel format final. Bila ada dokumen final yang harus dipertahankan bentuknya, operator menyiapkan file DOCX dengan placeholder kemudian mengunggahnya di menu Pengaturan.

Contoh placeholder: {judul}, {ta}, {panda}, {sprin_internal}, {tanggal_sprin}, {dasar_hukum}, {nomor_nd}, {tarif}, {jumlah_personel}, {jumlah_hari}, {total}, {terbilang}, {penandatangan}, {pangkat_penandatangan}, {nrp_penandatangan}, {koordinator}.

Pengulangan daftar: {#kegiatan}{nama} - {tanggal} - {tempat}{/kegiatan}; {#harian}{tanggal} - {kegiatan} - {akumulasi}{/harian}; {#personel}{nama} - {pangkat} - {nrp}{/personel}.

Template DOCX yang tidak memiliki placeholder tidak dapat diisi otomatis. Templat bertabel yang rumit sebaiknya diuji manual. Lampiran foto menggunakan generator bawaan, bukan substitusi gambar otomatis dalam template kustom.

## Privasi dan penyimpanan

- Data pekerjaan dan personel disimpan pada localStorage browser.
- Foto dan template Word disimpan di IndexedDB browser.
- Tidak ada server penyimpanan dan tidak ada sinkronisasi otomatis ke GitHub.
- Repository contoh tidak berisi daftar nama dan NRP personel internal.
- Cadangan JSON hanya berisi data formulir, tidak membawa foto atau template Word.
- Jika data browser dihapus, data bisa hilang. Lakukan pencadangan rutin.
- Repo ini publik; hindari mengunggah dokumen dan data internal sebagai kode publik.
- Pustaka Word/ZIP dan font diperoleh dari CDN ketika aplikasi dibuka atau diekspor.

## Cara mengaktifkan GitHub Pages

Workflow deployment sudah ada di .github/workflows/pages.yml.

1. Buka Settings → Pages di repository.
2. Pada Build and deployment → Source, pilih GitHub Actions.
3. Buka tab Actions dan jalankan ulang Deploy PAMWAS Studio jika belum berhasil.
4. Jika deployment hijau, situs akan tersedia di https://shiroezero.github.io/propamjatim/.

**Situs belum dinyatakan aktif sampai GitHub Pages diaktifkan dan deployment berhasil.**

## Batasan

Ini alat bantu administrasi, bukan sistem pengesahan surat. Operator harus memeriksa rujukan, tanggal, nomor Sprin/SPD, pejabat yang berwenang, tarif, kebenaran laporan kegiatan serta tata letak Word. Keterangan waktu foto yang dimasukkan pengguna tidak dianggap metadata pengambilan kamera.
