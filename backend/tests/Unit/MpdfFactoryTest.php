<?php

namespace Tests\Unit;

use App\Support\MpdfFactory;
use Mpdf\Output\Destination;
use Tests\TestCase;

class MpdfFactoryTest extends TestCase
{
    public function test_mpdf_factory_registers_and_embeds_local_arial_font(): void
    {
        $mpdf = MpdfFactory::make();
        $this->assertSame('arial', $mpdf->default_font);
        $this->assertArrayHasKey('arial', $mpdf->fontdata);

        $mpdf->WriteHTML('<p style="font-family: Arial, sans-serif;">Laporan Perjalanan Dinas <b>Bold</b> <i>Italic</i></p>');
        $pdfBytes = $mpdf->Output('', Destination::STRING_RETURN);

        $this->assertNotEmpty($pdfBytes);
        $this->assertStringContainsString('Arial', $pdfBytes);
    }
}
