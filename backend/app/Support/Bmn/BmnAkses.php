<?php

namespace App\Support\Bmn;

use App\Exceptions\BmnException;
use App\Models\Pegawai;
use App\Models\User;
use App\Support\RoleGroups;
use App\Traits\HasSatkerScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

/**
 * Identitas, izin, dan cakupan satker pengguna di modul BMN.
 *
 * Berbeda dari modul lain, pengguna tanpa satker yang bukan superadmin ditolak,
 * supaya akun yang belum lengkap tidak melihat data semua satker.
 */
final class BmnAkses
{
    use HasSatkerScope;

    private function __construct(
        public readonly User $user,
        public readonly string $nama,
        public readonly ?string $nip,
        public readonly ?string $satker,
        public readonly bool $lintasSatker,
        public readonly ?string $satkerFilter,
        public readonly bool $adminBmn,
        public readonly bool $adminTi,
    ) {}

    public static function dari(Request $request): self
    {
        $user = $request->user();
        $scope = (new self($user, '', null, null, false, null, false, false))->resolveSatkerScope($request);

        if (! $scope['is_superadmin'] && empty($scope['user_satker'])) {
            throw BmnException::ditolak('Akun Anda belum terhubung ke satuan kerja. Hubungi admin untuk melengkapinya.');
        }

        $pegawai = $user->pegawai
            ?? ($user->pegawai_nip_baru ? Pegawai::select(['id', 'nama', 'nip_baru'])->firstWhere('nip_baru', $user->pegawai_nip_baru) : null);

        return new self(
            user: $user,
            nama: $pegawai?->nama ?: ($user->username ?: $user->email),
            nip: $pegawai?->nip_baru ?: null,
            satker: $scope['user_satker'] ?: null,
            lintasSatker: $scope['can_filter'],
            satkerFilter: $scope['effective_satker'],
            adminBmn: RoleGroups::hasGroup($user, 'bmn_admin'),
            adminTi: RoleGroups::hasGroup($user, 'bmn_ti'),
        );
    }

    public function wajibAdminBmn(): void
    {
        if (! $this->adminBmn) {
            throw BmnException::ditolak('Aksi ini hanya untuk Admin BMN.');
        }
    }

    public function wajibAdminTi(): void
    {
        if (! $this->adminTi) {
            throw BmnException::ditolak('Aksi ini hanya untuk Admin TI.');
        }
    }

    public function wajibPetugas(): void
    {
        if (! $this->adminBmn && ! $this->adminTi) {
            throw BmnException::ditolak('Aksi ini hanya untuk Admin TI atau Admin BMN.');
        }
    }

    /** Membatasi query ke satker pengguna, atau ke satker yang dipilih pengguna lintas satker. */
    public function batasiSatker(Builder $query, string $kolom = 'satuan_kerja_kode'): Builder
    {
        return $query->when($this->satkerFilter, fn (Builder $q, string $satker) => $q->where($kolom, $satker));
    }

    public function bolehSatker(?string $satker): bool
    {
        return $this->lintasSatker || ($satker !== null && $satker === $this->satker);
    }

    /** Data satker lain diperlakukan seperti tidak ada, sehingga keberadaannya tidak bocor. */
    public function pastikanSatker(?string $satker, string $nama): void
    {
        if (! $this->bolehSatker($satker)) {
            throw BmnException::tidakDitemukan($nama);
        }
    }

    /** Satker untuk data baru. Hanya pengguna lintas satker yang boleh memilih. */
    public function satkerTulis(?string $pilihan = null): string
    {
        return $this->lintasSatker
            ? ($pilihan ?: $this->satker ?: (string) config('bmn.satker_bawaan'))
            : (string) $this->satker;
    }
}
