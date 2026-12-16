<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Dokumen;

class DokumenDataSeeder extends Seeder
{
    public function run(): void
    {
        $jenisList = [
            'surat-masuk',
            'surat-keluar',
            'sertifikat',
            'penghargaan',
            'laporan',
            'nota-dinas',
            'memo',
            'sop',
            'koperasi',
            'dwp',
            'fp-bos',
        ];

        $statuses = ['draft', 'proses', 'approved', 'final', 'rejected'];
        
        $satkerList = [
            '1800' => 'BPS Provinsi Lampung',
            '1801' => 'BPS Kabupaten Lampung Selatan',
            '1802' => 'BPS Kabupaten Lampung Tengah',
            '1803' => 'BPS Kabupaten Lampung Utara',
            '1804' => 'BPS Kabupaten Way Kanan',
            '1805' => 'BPS Kabupaten Tanggamus',
            '1806' => 'BPS Kabupaten Lampung Barat',
            '1807' => 'BPS Kabupaten Tulang Bawang',
            '1808' => 'BPS Kabupaten Pringsewu',
            '1809' => 'BPS Kabupaten Mesuji',
            '1810' => 'BPS Kabupaten Tanggamus',
            '1811' => 'BPS Kabupaten Lampung Timur',
            '1812' => 'BPS Kabupaten Lampung Barat',
            '1813' => 'BPS Kabupaten Pesisir Barat',
            '1871' => 'BPS Kota Bandar Lampung',
            '1872' => 'BPS Kota Metro',
        ];
        
        $satkerKodes = array_keys($satkerList);

        $counter = 1;
        foreach ($jenisList as $jenis) {
            for ($bulan = 1; $bulan <= 12; $bulan++) {
                $docsPerMonth = rand(2, 4);
                for ($i = 0; $i < $docsPerMonth; $i++) {
                    $tahun = 2024;
                    $satker = $satkerKodes[array_rand($satkerKodes)];
                    $status = $statuses[array_rand($statuses)];
                    $nomorUrut = $counter;

                    $detail = $this->getDetail($jenis, $nomorUrut, $tahun, $i);

                    $nomor = null;
                    if (in_array($status, ['approved', 'final'])) {
                        $nomor = $this->getNomor($jenis, $nomorUrut, $tahun);
                    }

                    $judul = ucfirst(str_replace('-', ' ', $jenis)) . " {$bulan}/{$tahun} No. {$nomorUrut}";

                    Dokumen::create([
                        'nomor' => $nomor,
                        'nomor_urut' => $nomorUrut,
                        'sisip' => null,
                        'tanggal' => "{$tahun}-" . str_pad($bulan, 2, '0', STR_PAD_LEFT) . '-' . str_pad(rand(1, 28), 2, '0', STR_PAD_LEFT),
                        'judul' => $judul,
                        'jenis' => $jenis,
                        'satuan_kerja_kode' => $satker,
                        'tahun' => $tahun,
                        'detail' => $detail,
                        'kode_surat_id' => null,
                        'status' => $status,
                        'ettd' => rand(0, 1) === 1,
                        'file_word' => null,
                        'file_pdf' => $status === 'final' ? "dokumen/{$jenis}_{$counter}.pdf" : null,
                        'verified_by' => in_array($status, ['approved', 'final']) ? 'arsiparis@example.com' : null,
                        'verified_at' => in_array($status, ['approved', 'final']) ? now() : null,
                        'catatan_verifikasi' => in_array($status, ['approved', 'final']) ? 'Dokumen telah diverifikasi' : null,
                        'disposisi' => $jenis === 'surat-masuk' ? '1234567890' : null,
                        'created_by' => 'operator@example.com',
                    ]);

                    $counter++;
                }
            }
        }

        $this->command->info('Dokumen mock data seeded successfully.');
    }

    private function getDetail(string $jenis, int $nomorUrut, int $tahun, int $index): array
    {
        return match ($jenis) {
            'surat-masuk' => [
                'nomor_surat' => "SM-{$nomorUrut}/{$tahun}",
                'tujuan' => 'Diterima dari Instansi ' . ($index + 1),
                'hal' => 'Perihal Surat Masuk ' . ($index + 1),
                'catatan' => 'Catatan surat masuk',
            ],
            'surat-keluar' => [
                'tujuan' => 'Kepada Instansi ' . ($index + 1),
                'hal' => 'Perihal Surat Keluar ' . ($index + 1),
                'catatan' => 'Catatan surat keluar',
            ],
            'sertifikat' => [
                'nama_sertifikat' => 'Sertifikat Pelatihan ' . ($index + 1),
                'penerima' => 'Pegawai ' . ($index + 1),
                'catatan' => 'Catatan sertifikat',
            ],
            'penghargaan' => [
                'nama_penghargaan' => 'Penghargaan Prestasi Kerja ' . ($index + 1),
                'penerima' => 'Pegawai Berprestasi ' . ($index + 1),
                'catatan' => 'Catatan penghargaan',
            ],
            'laporan' => [
                'hal' => 'Laporan Kegiatan Periode ' . ($index + 1),
                'catatan' => 'Catatan laporan',
            ],
            'nota-dinas' => [
                'tujuan' => 'Kepala Bidang ' . ($index + 1),
                'hal' => 'Perihal Nota Dinas ' . ($index + 1),
                'catatan' => 'Catatan nota dinas',
            ],
            'memo' => [
                'tujuan' => 'Tim Kerja ' . ($index + 1),
                'hal' => 'Perihal Memo ' . ($index + 1),
                'catatan' => 'Catatan memo',
            ],
            'sop' => [
                'hal' => 'SOP Pelaksanaan Kegiatan ' . ($index + 1),
                'catatan' => 'Catatan SOP',
            ],
            'koperasi' => [
                'tujuan' => 'Anggota Koperasi ' . ($index + 1),
                'hal' => 'Perihal Koperasi ' . ($index + 1),
                'catatan' => 'Catatan koperasi',
            ],
            'dwp' => [
                'hal' => 'Kegiatan DWP Periode ' . ($index + 1),
                'catatan' => 'Catatan DWP',
            ],
            'fp-bos' => [
                'hal' => 'FP BOS Periode ' . ($index + 1),
                'catatan' => 'Catatan FP BOS',
            ],
            default => [],
        };
    }

    private function getNomor(string $jenis, int $nomorUrut, int $tahun): string
    {
        return match ($jenis) {
            'surat-masuk' => "{$nomorUrut}",
            'nota-dinas', 'memo' => "{$nomorUrut}/18000/KD.000/{$tahun}",
            'laporan', 'sop' => "Nomor {$nomorUrut} Tahun {$tahun}",
            default => "B-{$nomorUrut}/18000/KP.390/{$tahun}",
        };
    }
}
