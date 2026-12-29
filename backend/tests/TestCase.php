<?php

namespace Tests;

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Menghentikan test sebelum RefreshDatabase berjalan bila koneksi mengarah ke database utama.
     */
    public function createApplication(): Application
    {
        $app = parent::createApplication();
        $config = $app->make('config');
        $koneksi = $config->get('database.default');
        $database = (string) $config->get("database.connections.{$koneksi}.database");

        if ($database !== ':memory:' && ! str_contains($database, '_test')) {
            throw new RuntimeException(
                "Test dihentikan: database \"{$database}\" bukan database testing. "
                .'Nama database testing wajib memuat "_test" (lihat phpunit.xml).'
            );
        }

        return $app;
    }
}
