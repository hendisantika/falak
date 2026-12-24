import type {Metadata} from "next";
import type {ReactNode} from "react";

import {PageHeader, Panel} from "@/components/ui";

export const metadata: Metadata = {
  title: "Kebijakan Privasi & Syarat Layanan",
  description: "Data apa yang disimpan situs dan aplikasi PERSIS Times (Android & iOS), untuk apa, dan syarat penggunaan layanan.",
};

const UPDATED = "24 Desember 2026";
const CONTACT = "hendisantika@gmail.com";

function Section({id, title, children}: {id?: string; title: string; children: ReactNode}) {
  return (
    <section className="scroll-mt-20" id={id}>
      <Panel title={title}>
        <div className="grid gap-2 text-sm leading-relaxed [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      </Panel>
    </section>
  );
}

export default function PrivasiPage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4">
      <PageHeader title="Kebijakan Privasi & Syarat Layanan" />
      <p className="text-sm text-muted">
        Berlaku untuk situs times.persis.or.id dan aplikasi PERSIS Times untuk Android &amp; iOS. Terakhir diperbarui {UPDATED}.
      </p>

      <Section id="privasi" title="Ringkasan">
        <p>
          Fitur hitungan PERSIS Times (jadwal shalat, kalender Hijriah, hilal, gerhana, kiblat, dan lainnya) dapat dipakai
          setelah masuk dengan akun Google. Kami hanya memakai data profil dasar untuk mengenali akun Anda dan
          menghitung jumlah pengguna.
        </p>
      </Section>

      <Section title="Data yang kami simpan saat Anda masuk dengan Google">
        <ul>
          <li>ID akun Google (kode unik dari Google), alamat email, nama, dan URL foto profil.</li>
          <li>Waktu pertama kali masuk dan terakhir kali aktif.</li>
          <li>Tanggal-tanggal Anda membuka PERSIS Times saat sedang masuk, beserta jumlah kunjungan per hari.</li>
          <li>
            Fitur (menu) yang Anda buka per hari beserta jumlahnya, mis. &ldquo;Waktu Shalat&rdquo; atau &ldquo;Almanak&rdquo;.
            Hanya nama fiturnya, bukan isian, lokasi, atau parameter halaman.
          </li>
        </ul>
        <p>
          Kami hanya meminta izin <em>openid</em>, <em>email</em>, dan <em>profile</em>. Kami tidak mengakses Gmail, Drive,
          kontak, kalender, atau data Google lain, dan tidak pernah menerima kata sandi Anda.
        </p>
      </Section>

      <Section title="Untuk apa data dipakai">
        <ul>
          <li>Menampilkan nama dan foto Anda di menu akun.</li>
          <li>
            Statistik internal pengelola: jumlah pengguna, pengguna baru, pengguna aktif harian, mingguan, dan bulanan, serta
            fitur yang paling banyak dipakai.
          </li>
        </ul>
        <p>
          Data tidak dijual, tidak dipakai untuk iklan, dan tidak dibagikan ke pihak ketiga, kecuali penyedia infrastruktur
          yang menjalankan situs ini (hosting Vercel dan basis data Neon) atau bila diwajibkan hukum.
        </p>
      </Section>

      <Section title="Cookie & penyimpanan lokal">
        <ul>
          <li>
            <code>falak_session</code>: cookie sesi terenkripsi agar Anda tetap masuk, berlaku hingga 30 hari atau sampai
            Anda keluar.
          </li>
          <li>Cookie sementara selama proses masuk dengan Google, untuk mencegah pemalsuan permintaan (dihapus dalam 10 menit).</li>
          <li>
            Pengaturan lokasi, kriteria, dan tampilan disimpan di <em>localStorage</em> peramban Anda dan tidak dikirim ke
            server kami.
          </li>
        </ul>
      </Section>

      <Section title="Layanan pihak ketiga di peramban">
        <p>
          Beberapa fitur memuat data langsung dari layanan lain melalui peramban Anda, sehingga layanan tersebut menerima
          alamat IP Anda dan wilayah yang sedang dilihat atau dicari, tetapi tidak menerima data akun Anda:
        </p>
        <ul>
          <li>Peta kiblat dan peta Jarak Safar: ubin peta dari OpenStreetMap dan citra satelit dari Esri; nama tempat titik yang diklik dari Photon (komoot).</li>
          <li>Pencarian tempat di Pengaturan: Photon (komoot, berbasis OpenStreetMap) dan ketinggian tempat dari Open-Meteo.</li>
        </ul>
      </Section>

      <Section id="aplikasi" title="Aplikasi PERSIS Times (Android & iOS)">
        <p>
          Aplikasi seluler PERSIS Times dari Dewan Hisab dan Rukyat PP Persatuan Islam tidak memerlukan akun, tidak
          menampilkan iklan, dan tidak melacak Anda lintas aplikasi atau situs milik pihak lain.
        </p>
        <ul>
          <li>
            <strong>Lokasi:</strong> izin lokasi (GPS) dipakai untuk menghitung jadwal shalat, arah kiblat, dan ketinggian
            tempat. Koordinat diproses di perangkat; lokasi terakhir dan pengaturan disimpan di perangkat, bukan di server
            kami. Bila izin ditolak, aplikasi memakai lokasi bawaan (Kantor PP PERSIS, Bandung) atau kota yang Anda pilih.
          </li>
          <li>
            <strong>Notifikasi:</strong> pengingat waktu shalat dijadwalkan sebagai notifikasi lokal di perangkat, tanpa
            mengirim data ke server.
          </li>
          <li>
            <strong>Layanan pihak ketiga:</strong> untuk menampilkan peta, nama tempat, zona waktu, dan ketinggian, koordinat
            dikirim seperlunya ke Google Maps &amp; Places, TimezoneDB, OpenStreetMap Nominatim, citra satelit Esri, dan
            layanan ketinggian PERSIS (elevasi.persis.or.id, koordinat dibulatkan dan tidak dikaitkan dengan identitas Anda).
          </li>
          <li>
            <strong>Diagnostik &amp; statistik:</strong> SDK Google Maps dapat mengirim data diagnostik (kerusakan dan kinerja)
            serta interaksi penggunaan ke Google. Versi Android juga memakai Firebase Analytics untuk statistik anonim, seperti
            layar yang dibuka, jenis perangkat, dan negara. Data ini tidak memuat nama, email, atau koordinat GPS dan tidak
            dikaitkan dengan identitas Anda.
          </li>
          <li>
            <strong>Menghapus data:</strong> cabut izin lokasi atau notifikasi kapan saja lewat pengaturan perangkat. Menghapus
            aplikasi akan menghapus semua data yang tersimpan di perangkat.
          </li>
        </ul>
      </Section>

      <Section title="Hak Anda & penghapusan data">
        <p>
          Anda dapat keluar kapan saja lewat menu akun. Untuk menghapus seluruh data akun Anda dari basis data PERSIS Times,
          kirim email ke <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a> dari alamat yang sama dengan
          akun Google Anda. Permintaan diproses paling lambat 14 hari. Anda juga dapat mencabut akses PERSIS Times di{" "}
          <a className="underline" href="https://myaccount.google.com/connections">
            pengaturan akun Google
          </a>
          .
        </p>
      </Section>

      <Section id="syarat" title="Syarat Layanan">
        <ul>
          <li>PERSIS Times disediakan gratis apa adanya, sebagai alat bantu perhitungan ilmu falak.</li>
          <li>
            Hasil hitungan bersifat perkiraan astronomis. Penetapan awal bulan Hijriah, waktu ibadah, dan keputusan
            keagamaan lain tetap mengikuti otoritas yang berwenang.
          </li>
          <li>Pengelola tidak bertanggung jawab atas kerugian akibat penggunaan hasil hitungan.</li>
          <li>Dilarang menyalahgunakan layanan, misalnya membebani server secara berlebihan atau mencoba mengakses akun orang lain.</li>
          <li>Kebijakan ini dapat diperbarui sewaktu-waktu. Tanggal pembaruan tercantum di bagian atas halaman.</li>
        </ul>
      </Section>

      <Section title="Kontak">
        <p>
          Pertanyaan tentang privasi atau layanan ini: <a className="underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      </Section>
    </div>
  );
}
