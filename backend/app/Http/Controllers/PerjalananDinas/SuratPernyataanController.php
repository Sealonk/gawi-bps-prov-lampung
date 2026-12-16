<?php

namespace App\Http\Controllers\PerjalananDinas;

use App\Http\Controllers\Controller;
use App\Models\Pegawai;
use App\Models\PerjadinPelaksana;
use App\Models\PerjadinSuratTugas;
use Carbon\Carbon;
use Illuminate\Http\Request;

class SuratPernyataanController extends Controller
{
    private function safeFilenamePart(string $value): string
    {
        $value = trim(preg_replace('/\s+/', ' ', $value));
        $value = preg_replace('/[\/\\\\:*?"<>|]+/', '', $value);
        $value = trim($value);
        return $value === '' ? 'Tanpa_Nama' : $value;
    }

    public function penginapan30(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'surat_tugas_id' => 'required|string',
            'pelaksana_id' => 'required|integer',
            'alasan' => 'required|string',
        ]);

        $surat = PerjadinSuratTugas::with(['satuanKerja', 'pelaksanas.pegawai.satuanKerja'])
            ->where('id', $validated['surat_tugas_id'])
            ->orWhere('slug', $validated['surat_tugas_id'])
            ->first();

        if (! $surat) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        // Check if current user is an Organik pelaksana of this surat tugas
        $userPegawai = $user->pegawai;
        if (! $userPegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak memiliki akses',
            ], 403);
        }

        $isPelaksana = $surat->pelaksanas()
            ->where('tipe_pelaksana', 'Organik')
            ->where('nip_nik', $userPegawai->nip_baru)
            ->exists();

        if (! $isPelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak memiliki akses',
            ], 403);
        }

        $pelaksana = PerjadinPelaksana::with(['pegawai.satuanKerja'])
            ->where('id', $validated['pelaksana_id'])
            ->where('surat_tugas_id', $surat->id)
            ->first();

        if (! $pelaksana || $pelaksana->tipe_pelaksana !== 'Organik' || ! $pelaksana->pegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pelaksana pegawai tidak ditemukan',
            ], 422);
        }

        $pegawai = $pelaksana->pegawai;

        $satker = $surat->satuanKerja ?: $pegawai->satuanKerja;
        $ibukota = $satker ? ($satker->ibukota ?? 'Bandar Lampung') : 'Bandar Lampung';

        $data = [
            'pegawai_nama' => $pegawai->nama ?? '-',
            'pegawai_nip_baru' => $pegawai->nip_baru ?? '-',
            'pegawai_golongan' => $pegawai->golongan ?? '-',
            'pegawai_jabatan' => $pegawai->jabatan ?? '-',
            'surat_no' => $surat->no_surat ?? '-',
            'surat_tanggal' => $surat->tgl_surat
                ? Carbon::parse($surat->tgl_surat)->locale('id')->translatedFormat('d F Y')
                : '-',
            'surat_tujuan' => $surat->tujuan_kegiatan ?? ($surat->judul ?? '-'),
            'alasan' => $validated['alasan'],
            'ibukota' => $ibukota,
            'tgl_laporan' => $surat->tgl_pulang
                ? Carbon::parse($surat->tgl_pulang)->locale('id')->translatedFormat('d F Y')
                : Carbon::now()->locale('id')->translatedFormat('d F Y'),
        ];

        $html = view('pdf.surat_pernyataan_tidak_menginap_hotel', [
            'data' => $data,
        ])->render();

        $mpdf = \App\Support\MpdfFactory::make([
            'format' => [215, 330],
            'margin_top' => 20,
            'margin_bottom' => 20,
            'margin_left' => 25,
            'margin_right' => 25,
        ]);
        $mpdf->WriteHTML($html);

        $nama = $this->safeFilenamePart((string) ($pegawai->nama ?? ''));
        $filename = 'Surat_pernyataan_tidak_menginap_di_hotel-'.$nama.'.pdf';
        $pdfBytes = $mpdf->Output('', \Mpdf\Output\Destination::STRING_RETURN);

        return response($pdfBytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    public function tanpaKendaraanDinas(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'surat_tugas_id' => 'required|string',
            'pelaksana_id' => 'required|integer',
        ]);

        $surat = PerjadinSuratTugas::with(['satuanKerja', 'pelaksanas.pegawai.satuanKerja'])
            ->where('id', $validated['surat_tugas_id'])
            ->orWhere('slug', $validated['surat_tugas_id'])
            ->first();

        if (! $surat) {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat Tugas not found',
            ], 404);
        }

        // Check if current user is an Organik pelaksana of this surat tugas
        $userPegawai = $user->pegawai;
        if (! $userPegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak memiliki akses',
            ], 403);
        }

        $isPelaksana = $surat->pelaksanas()
            ->where('tipe_pelaksana', 'Organik')
            ->where('nip_nik', $userPegawai->nip_baru)
            ->exists();

        if (! $isPelaksana) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tidak memiliki akses',
            ], 403);
        }

        $kodeAnggaran = (string) ($surat->kode_anggaran ?? '');
        $akun = $kodeAnggaran ? (string) collect(explode('.', $kodeAnggaran))->last() : '';
        if ($akun !== '524113') {
            return response()->json([
                'status' => 'error',
                'message' => 'Surat pernyataan ini hanya untuk akun 524113',
            ], 422);
        }

        $pelaksana = PerjadinPelaksana::with(['pegawai.satuanKerja'])
            ->where('id', $validated['pelaksana_id'])
            ->where('surat_tugas_id', $surat->id)
            ->first();

        if (! $pelaksana || $pelaksana->tipe_pelaksana !== 'Organik' || ! $pelaksana->pegawai) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pelaksana pegawai tidak ditemukan',
            ], 422);
        }

        $pegawai = $pelaksana->pegawai;

        $satker = $surat->satuanKerja ?: $pegawai->satuanKerja;
        $ibukota = $satker ? ($satker->ibukota ?? 'Bandar Lampung') : 'Bandar Lampung';

        $data = [
            'pegawai_nama' => $pegawai->nama ?? '-',
            'pegawai_nip_baru' => $pegawai->nip_baru ?? '-',
            'pegawai_pangkat' => $pegawai->pangkat ?? '-',
            'pegawai_golongan' => $pegawai->golongan ?? '-',
            'pegawai_jabatan' => $pegawai->jabatan ?? '-',
            'pegawai_satker' => $satker ? ($satker->nama ?? '-') : '-',
            'surat_no' => $surat->no_surat ?? '-',
            'surat_tanggal' => $surat->tgl_surat
                ? Carbon::parse($surat->tgl_surat)->locale('id')->translatedFormat('d F Y')
                : '-',
            'tgl_berangkat' => $surat->tgl_berangkat
                ? Carbon::parse($surat->tgl_berangkat)->locale('id')->translatedFormat('d F Y')
                : '-',
            'tgl_pulang' => $surat->tgl_pulang
                ? Carbon::parse($surat->tgl_pulang)->locale('id')->translatedFormat('d F Y')
                : '-',
            'ibukota' => $ibukota,
            'tgl_laporan' => $surat->tgl_pulang
                ? Carbon::parse($surat->tgl_pulang)->locale('id')->translatedFormat('d F Y')
                : Carbon::now()->locale('id')->translatedFormat('d F Y'),
        ];

        $html = view('pdf.surat_pernyataan_tidak_menggunakan_kendaraan_dinas', [
            'data' => $data,
        ])->render();

        $mpdf = \App\Support\MpdfFactory::make([
            'format' => [215, 330],
            'margin_top' => 20,
            'margin_bottom' => 20,
            'margin_left' => 25,
            'margin_right' => 25,
        ]);
        $mpdf->WriteHTML($html);

        $nama = $this->safeFilenamePart((string) ($pegawai->nama ?? ''));
        $filename = 'Surat_pernyataan_tidak_menggunakan_kendaraan_dinas-'.$nama.'.pdf';
        $pdfBytes = $mpdf->Output('', \Mpdf\Output\Destination::STRING_RETURN);

        return response($pdfBytes, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }
}

