<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class KeuanganNotifikasi extends Model
{
    use HasFactory;

    public const REKAP_TEMPLATE = "Halo Bapak/Ibu *{nama}*,\n\n"
        . "Berikut rekap pendapatan Anda pada periode *{periode}*:\n\n"
        . "*PENDAPATAN*\n{daftar_pendapatan}\n\n"
        . "*POTONGAN*\n{daftar_potongan}\n\n"
        . "💰 *Total Pendapatan:* {total_pendapatan}\n"
        . "➖ *Total Potongan:* {total_potongan}\n"
        . "✅ *Total Bersih:* {total_bersih}\n\n"
        . "{keterangan}\n\n"
        . "_Terima kasih atas kerja sama dan dedikasi Anda._\n"
        . "*Tim Keuangan BPS*";

    public const DEFAULT_TEMPLATE = "Halo Bapak/Ibu *{nama}*,\n\n"
        . "Kami informasikan bahwa pembayaran berikut telah diproses:\n"
        . "📋 *Perihal:* {perihal}\n"
        . "💰 *Nominal:* {nominal}\n"
        . "🏦 *Bank / Rekening:* {bank} ({rekening})\n"
        . "📅 *Tanggal Transfer:* {tanggal}\n\n"
        . "{keterangan}\n\n"
        . "_Terima kasih atas kerja sama dan dedikasi Anda._\n"
        . "*Tim Keuangan BPS*";

    protected $guarded = ['id'];

    protected $casts = [
        'nominal'          => 'decimal:2',
        'tanggal_transfer' => 'date',
        'dikirim_pada'     => 'datetime',
    ];

    protected $appends = ['clean_phone', 'wa_link'];

    public function satuanKerja()
    {
        return $this->belongsTo(SatuanKerja::class, 'satuan_kerja_kode', 'kode');
    }

    public function kategori()
    {
        return $this->belongsTo(KeuanganKategori::class, 'kategori_id');
    }

    public function blast()
    {
        return $this->belongsTo(KeuanganBlast::class, 'blast_id');
    }

    public function details()
    {
        return $this->hasMany(KeuanganNotifikasiDetail::class, 'keuangan_notifikasi_id');
    }

    public function getCleanPhoneAttribute(): string
    {
        $phone = preg_replace('/[^0-9]/', '', (string) $this->no_hp);
        if (str_starts_with($phone, '0')) {
            $phone = '62' . substr($phone, 1);
        } elseif (str_starts_with($phone, '8')) {
            $phone = '62' . $phone;
        }
        return $phone;
    }

    public function getWaLinkAttribute(): string
    {
        $phone = $this->clean_phone;
        $message = $this->pesan_notifikasi ?: $this->buildDefaultMessage();
        return 'https://api.whatsapp.com/send?phone=' . $phone . '&text=' . rawurlencode($message);
    }

    /**
     * Memformat teks pesan notifikasi menggunakan template dinamis.
     * Mendukung token tunggal (pembayaran) maupun token rincian multi-baris (rekap).
     */
    public function buildDefaultMessage(?string $template = null): string
    {
        $template = $this->resolveTemplate($template);

        $details = $this->relationLoaded('details') ? $this->details : $this->details()->with('kategori')->get();

        $daftarPendapatan = $details->filter(fn ($d) => ($d->kategori?->jenis ?? 'pendapatan') !== 'potongan');
        $daftarPotongan   = $details->filter(fn ($d) => ($d->kategori?->jenis ?? 'pendapatan') === 'potongan');

        $totalPendapatan = (float) $daftarPendapatan->sum('nominal');
        $totalPotongan   = (float) $daftarPotongan->sum('nominal');
        $totalBersih     = $totalPendapatan - $totalPotongan;

        $replacements = $this->baseReplacements();

        $replacements['{kategori}']         = $this->kategori?->nama ?? $this->perihal;
        $replacements['{periode}']          = $this->periode ? $this->formatPeriode($this->periode) : '-';
        $replacements['{daftar_pendapatan}'] = $this->renderDetailLines($daftarPendapatan);
        $replacements['{daftar_potongan}']   = $this->renderDetailLines($daftarPotongan);
        $replacements['{rincian}']           = $this->renderRincian($daftarPendapatan, $daftarPotongan);
        $replacements['{total_pendapatan}']  = $this->formatRupiah($totalPendapatan);
        $replacements['{total_potongan}']    = $this->formatRupiah($totalPotongan);
        $replacements['{total_bersih}']      = $this->formatRupiah($totalBersih);

        $rendered = str_replace(array_keys($replacements), array_values($replacements), $template);

        return trim(preg_replace("/\n{3,}/", "\n\n", $rendered));
    }

    /**
     * Render pesan untuk blast rekap bulanan dari kumpulan detail milik satu penerima.
     */
    public static function renderRekapMessage(
        string $nama,
        ?string $nip,
        string $periode,
        iterable $details,
        ?string $keterangan = null
    ): string {
        $daftarPendapatan = collect($details)->filter(fn ($d) => ($d->kategori?->jenis ?? 'pendapatan') !== 'potongan');
        $daftarPotongan   = collect($details)->filter(fn ($d) => ($d->kategori?->jenis ?? 'pendapatan') === 'potongan');

        $totalPendapatan = (float) $daftarPendapatan->sum('nominal');
        $totalPotongan   = (float) $daftarPotongan->sum('nominal');
        $totalBersih     = $totalPendapatan - $totalPotongan;

        $template = self::resolveRekapTemplate();

        $dummy = new self();
        $replacements = [
            '{nama}'              => $nama,
            '{nama_penerima}'     => $nama,
            '{nip}'               => $nip ?: '-',
            '{nip_nik}'           => $nip ?: '-',
            '{periode}'           => $dummy->formatPeriode($periode),
            '{daftar_pendapatan}' => $dummy->renderDetailLines($daftarPendapatan),
            '{daftar_potongan}'   => $dummy->renderDetailLines($daftarPotongan),
            '{rincian}'           => $dummy->renderRincian($daftarPendapatan, $daftarPotongan),
            '{total_pendapatan}'  => $dummy->formatRupiah($totalPendapatan),
            '{total_potongan}'    => $dummy->formatRupiah($totalPotongan),
            '{total_bersih}'      => $dummy->formatRupiah($totalBersih),
            '{keterangan}'        => $keterangan ? "ℹ️ *Keterangan:* {$keterangan}" : '',
        ];

        $rendered = str_replace(array_keys($replacements), array_values($replacements), $template);

        return trim(preg_replace("/\n{3,}/", "\n\n", $rendered));
    }

    public static function resolveRekapTemplate(): string
    {
        $kategori = KeuanganKategori::where('kode', 'REKAP')->first();

        if ($kategori && trim((string) $kategori->template) !== '') {
            return $kategori->template;
        }

        $configVal = Config::where('key', 'KEUANGAN_REKAP_TEMPLATE')->value('value');
        if (is_array($configVal) && isset($configVal['template'])) {
            return $configVal['template'];
        }
        if (is_string($configVal) && trim($configVal) !== '') {
            return $configVal;
        }

        return self::REKAP_TEMPLATE;
    }

    protected function resolveTemplate(?string $template = null): string
    {
        if (! empty($template)) {
            return $template;
        }

        if ($this->kategori && trim((string) $this->kategori->template) !== '') {
            return $this->kategori->template;
        }

        $configVal = Config::where('key', 'KEUANGAN_NOTIFIKASI_TEMPLATE')->value('value');
        if (is_array($configVal) && isset($configVal['template'])) {
            return $configVal['template'];
        }
        if (is_string($configVal) && trim($configVal) !== '') {
            return $configVal;
        }

        return self::DEFAULT_TEMPLATE;
    }

    protected function baseReplacements(): array
    {
        $nominalFormatted = $this->formatRupiah((float) $this->nominal);
        $tgl = $this->tanggal_transfer ? date('d/m/Y', strtotime($this->tanggal_transfer)) : date('d/m/Y');
        $bank = $this->nama_bank ?: '-';
        $rekening = $this->no_rekening ?: '-';
        $nip = $this->nip_nik ?: '-';
        $ket = $this->keterangan ? "ℹ️ *Keterangan:* {$this->keterangan}" : '';

        return [
            '{nama}'             => $this->nama_penerima,
            '{nama_penerima}'    => $this->nama_penerima,
            '{nip}'              => $nip,
            '{nip_nik}'          => $nip,
            '{perihal}'          => $this->perihal,
            '{nominal}'          => $nominalFormatted,
            '{bank}'             => $bank,
            '{nama_bank}'        => $bank,
            '{rekening}'         => $rekening,
            '{no_rekening}'      => $rekening,
            '{tanggal}'          => $tgl,
            '{tanggal_transfer}' => $tgl,
            '{keterangan}'       => $ket,
        ];
    }

    protected function renderDetailLines(iterable $details): string
    {
        $lines = [];

        foreach ($details as $detail) {
            $label = $detail->label ?: ($detail->kategori?->nama ?? 'Lainnya');
            $lines[] = '• ' . $label . ': ' . $this->formatRupiah((float) $detail->nominal);
        }

        return count($lines) > 0 ? implode("\n", $lines) : '-';
    }

    protected function renderRincian(iterable $pendapatan, iterable $potongan): string
    {
        $lines = [];

        foreach ($pendapatan as $detail) {
            $label = $detail->label ?: ($detail->kategori?->nama ?? 'Lainnya');
            $lines[] = '• ' . $label . ': ' . $this->formatRupiah((float) $detail->nominal);
        }

        foreach ($potongan as $detail) {
            $label = $detail->label ?: ($detail->kategori?->nama ?? 'Potongan');
            $lines[] = '• ' . $label . ': -' . $this->formatRupiah((float) $detail->nominal);
        }

        return count($lines) > 0 ? implode("\n", $lines) : '-';
    }

    protected function formatRupiah(float $value): string
    {
        return 'Rp ' . number_format($value, 0, ',', '.');
    }

    protected function formatPeriode(string $periode): string
    {
        // periode format YYYY-MM
        if (preg_match('/^(\d{4})-(\d{2})$/', $periode, $m)) {
            $bulan = [
                1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
                5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
                9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
            ];
            $idx = (int) $m[2];
            return ($bulan[$idx] ?? $m[2]) . ' ' . $m[1];
        }

        return $periode;
    }
}
