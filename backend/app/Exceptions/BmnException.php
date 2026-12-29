<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

/**
 * Pelanggaran aturan bisnis BMN. Pesannya aman ditampilkan ke pengguna
 * dan dikembalikan dalam format respons standar API GAWI.
 */
class BmnException extends Exception
{
    /**
     * @param  array<string, array<int, string>>  $errors  Kesalahan per field
     */
    public function __construct(string $message, private readonly array $errors = [], private readonly int $status = 422)
    {
        parent::__construct($message);
    }

    public static function tidakDitemukan(string $nama): self
    {
        return new self("{$nama} tidak ditemukan.", [], 404);
    }

    public static function ditolak(string $message = 'Anda tidak memiliki akses untuk aksi ini.'): self
    {
        return new self($message, [], 403);
    }

    /** Kesalahan pada satu field, sekaligus menjadi pesan utama. */
    public static function field(string $field, string $message): self
    {
        return new self($message, [$field => [$message]]);
    }

    /** Aturan bisnis bukan kegagalan sistem, jadi tidak ditulis ke log. */
    public function report(): bool
    {
        return true;
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => $this->getMessage(),
            'errors' => (object) $this->errors,
        ], $this->status);
    }
}
