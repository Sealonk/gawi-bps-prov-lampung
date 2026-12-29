<?php

namespace App\Http\Requests\BMN;

use Closure;
use Illuminate\Http\UploadedFile;

/**
 * Unggah foto atau dokumen. Batasnya mengikuti layanan uploader, jadi berkas yang terlalu besar
 * ditolak di sini dengan pesan yang jelas, bukan gagal di layanan uploader.
 */
class UnggahBerkasRequest extends BmnFormRequest
{
    private const PESAN_FORMAT = 'File harus berformat PDF, JPG, atau PNG.';

    public function rules(): array
    {
        return [
            'file' => [
                'bail', 'required', 'file', 'mimetypes:application/pdf,image/jpeg,image/png', 'extensions:pdf,jpg,jpeg,png',
                function (string $attribute, UploadedFile $file, Closure $gagal) {
                    $pdf = $file->getMimeType() === 'application/pdf';
                    $maks = (int) config($pdf ? 'bmn.maks_pdf_kb' : 'bmn.maks_gambar_kb');
                    if ($file->getSize() > $maks * 1024) {
                        $gagal($pdf
                            ? 'Ukuran PDF maksimal '.self::teksUkuran($maks).'. Kompres file lalu unggah lagi.'
                            : 'Ukuran foto maksimal '.self::teksUkuran($maks).'. Perkecil foto lalu unggah lagi.');
                    }
                },
            ],
        ];
    }

    public function messages(): array
    {
        return [
            ...parent::messages(),
            'file.required' => 'Pilih file yang akan diunggah.',
            'file.file' => 'File gagal diunggah. Coba lagi dengan file yang lebih kecil.',
            // Terjadi bila file melebihi upload_max_filesize di php.ini
            'file.uploaded' => 'File terlalu besar atau gagal diunggah. PDF maksimal '.self::teksUkuran((int) config('bmn.maks_pdf_kb')).' dan foto maksimal '.self::teksUkuran((int) config('bmn.maks_gambar_kb')).'.',
            'file.mimetypes' => self::PESAN_FORMAT,
            'file.extensions' => self::PESAN_FORMAT,
        ];
    }

    private static function teksUkuran(int $kb): string
    {
        return $kb >= 1024 ? rtrim(rtrim(number_format($kb / 1024, 1, ',', ''), '0'), ',').' MB' : "{$kb} KB";
    }
}
