<?php

namespace App\Http\Requests\BMN;

use App\Support\Bmn\BmnAkses;

/** Dasar request yang hanya boleh dikirim Admin BMN. */
abstract class BmnAdminRequest extends BmnFormRequest
{
    protected function periksaIzin(BmnAkses $akses): void
    {
        $akses->wajibAdminBmn();
    }
}
