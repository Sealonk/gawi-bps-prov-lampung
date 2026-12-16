<?php

namespace Tests\Feature;

use App\Models\Pegawai;
use App\Models\RapatApproval;
use App\Models\RapatBooking;
use App\Models\RapatRoom;
use App\Models\SatuanKerja;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class RapatBookingTest extends TestCase
{
    use RefreshDatabase;

    protected $user;

    protected function setUp(): void
    {
        parent::setUp();
        // Create user and authenticate
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    public function test_check_availability()
    {
        $satker = SatuanKerja::create([
            'kode' => '1234',
            'nama' => 'Satker Test',
            'status' => true,
        ]);

        $room = RapatRoom::create([
            'satuan_kerja_id' => $satker->id,
            'slug' => 'room-1',
            'nama_room' => 'Ruang Rapat 1',
            'kapasitas' => 10,
            'lokasi' => 'Lantai 1',
            'deskripsi' => 'AC, Projector',
            'status' => true,
        ]);

        // Create an existing booking 10:00 - 12:00
        RapatBooking::create([
            'satuan_kerja_id' => $satker->id,
            'jenis_rapat' => 'offline',
            'nama_kegiatan' => 'Rapat A',
            'tanggal' => '2025-01-01',
            'waktu_mulai' => '10:00',
            'waktu_selesai' => '12:00',
            'rapat_room_id' => $room->id,
            'penanggung_jawab' => 'Budi',
            'slug' => 'test-slug-1',
        ]);

        // 1. Check overlap (11:00 - 13:00) -> Should fail (available: false)
        $response = $this->getJson('/api/rapat/bookings/availability?'.http_build_query([
            'rapat_room_id' => $room->id,
            'tanggal' => '2025-01-01',
            'waktu_mulai' => '11:00',
            'waktu_selesai' => '13:00',
        ]));

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'available' => false,
                ],
            ]);

        // 2. Check no overlap (08:00 - 10:00) -> Should pass (available: true)
        // 10:00 is exactly when the other starts, so if end time is exclusive, it might pass.
        // Usually [start, end)
        // Query: start < existing_end && end > existing_start
        // 08:00 < 12:00 (true) && 10:00 > 10:00 (false) -> No overlap. Correct.
        $response = $this->getJson('/api/rapat/bookings/availability?'.http_build_query([
            'rapat_room_id' => $room->id,
            'tanggal' => '2025-01-01',
            'waktu_mulai' => '08:00',
            'waktu_selesai' => '10:00',
        ]));

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'available' => true,
                ],
            ]);

        // 3. Check rejected booking (should be ignored)
        $rejectedBooking = RapatBooking::create([
            'satuan_kerja_id' => $satker->id,
            'jenis_rapat' => 'offline',
            'nama_kegiatan' => 'Rapat Rejected',
            'tanggal' => '2025-01-02',
            'waktu_mulai' => '10:00',
            'waktu_selesai' => '12:00',
            'rapat_room_id' => $room->id,
            'penanggung_jawab' => 'Andi',
            'slug' => 'test-slug-2',
        ]);

        // Use raw DB insert or model create for approval if model exists
        // Assuming RapatApproval model is available
        // If not, use DB facade
        // But RapatApproval model was in migration, let's assume it exists.
        // If not found, I will use DB::table

        if (class_exists(RapatApproval::class)) {
            RapatApproval::create([
                'rapat_booking_id' => $rejectedBooking->id,
                'jenis_approval' => 'umum',
                'status' => 'reject',
                'catatan' => 'Rejected',
            ]);
        } else {
            \Illuminate\Support\Facades\DB::table('rapat_approvals')->insert([
                'rapat_booking_id' => $rejectedBooking->id,
                'jenis_approval' => 'umum',
                'status' => 'reject',
                'catatan' => 'Rejected',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // Check availability on rejected slot
        $response = $this->getJson('/api/rapat/bookings/availability?'.http_build_query([
            'rapat_room_id' => $room->id,
            'tanggal' => '2025-01-02',
            'waktu_mulai' => '10:00',
            'waktu_selesai' => '12:00',
        ]));

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
                'data' => [
                    'available' => true,
                ],
            ]);
    }

    public function test_schedule()
    {
        $satker = SatuanKerja::create([
            'kode' => '1234',
            'nama' => 'Satker Test',
            'status' => true,
        ]);

        $room = RapatRoom::create([
            'satuan_kerja_id' => $satker->id,
            'slug' => 'room-1',
            'nama_room' => 'Ruang Rapat 1',
            'kapasitas' => 10,
            'lokasi' => 'Lantai 1',
            'deskripsi' => 'AC, Projector',
            'status' => true,
        ]);

        RapatBooking::create([
            'satuan_kerja_id' => $satker->id,
            'jenis_rapat' => 'offline',
            'nama_kegiatan' => 'Rapat 1',
            'tanggal' => '2025-01-01',
            'waktu_mulai' => '10:00',
            'waktu_selesai' => '12:00',
            'rapat_room_id' => $room->id,
            'penanggung_jawab' => 'Budi',
            'slug' => 'test-slug-1',
        ]);

        RapatBooking::create([
            'satuan_kerja_id' => $satker->id,
            'jenis_rapat' => 'offline',
            'nama_kegiatan' => 'Rapat 2',
            'tanggal' => '2025-01-02',
            'waktu_mulai' => '14:00',
            'waktu_selesai' => '16:00',
            'rapat_room_id' => $room->id,
            'penanggung_jawab' => 'Andi',
            'slug' => 'test-slug-2',
        ]);

        $response = $this->getJson('/api/rapat/bookings/schedule?'.http_build_query([
            'start_date' => '2025-01-01',
            'end_date' => '2025-01-02',
            'rapat_room_id' => $room->id,
        ]));

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'success',
            ]);

        $data = $response->json('data');
        $this->assertCount(2, $data);
    }

    public function test_multi_room_booking_same_satker_max_two_rooms()
    {
        $satkerA = SatuanKerja::create([
            'kode' => '1800',
            'nama' => 'BPS Provinsi Lampung',
            'slug' => (string) Str::uuid(),
            'status' => true,
        ]);

        $satkerB = SatuanKerja::create([
            'kode' => '1871',
            'nama' => 'BPS Kota Bandar Lampung',
            'slug' => (string) Str::uuid(),
            'status' => true,
        ]);

        $pj = Pegawai::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => (string) Str::uuid(),
            'nama' => 'PJ Multi Room',
            'jenis_kelamin' => 'L',
            'email_bps' => 'pj.multi@bps.go.id',
            'nip_baru' => '199001012020011001',
            'status' => true,
        ]);

        $room1 = RapatRoom::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => (string) Str::uuid(),
            'nama_room' => 'Radin Imba Kusuma',
            'status' => true,
        ]);
        $room2 = RapatRoom::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => (string) Str::uuid(),
            'nama_room' => 'Strategy Room',
            'status' => true,
        ]);
        $room3 = RapatRoom::create([
            'satuan_kerja_kode' => $satkerA->kode,
            'slug' => (string) Str::uuid(),
            'nama_room' => 'Aula Utama',
            'status' => true,
        ]);
        $roomOtherSatker = RapatRoom::create([
            'satuan_kerja_kode' => $satkerB->kode,
            'slug' => (string) Str::uuid(),
            'nama_room' => 'Ruang Satker Lain',
            'status' => true,
        ]);

        $basePayload = [
            'satuan_kerja_kode' => $satkerA->kode,
            'jenis_rapat' => 'offline',
            'nama_kegiatan' => 'Rapat Koordinasi 2 Ruangan',
            'tanggal' => '2026-12-10',
            'tanggal_selesai' => '2026-12-10',
            'waktu_mulai' => '09:00',
            'waktu_selesai' => '11:00',
            'penanggung_jawab_nip_baru' => $pj->nip_baru,
        ];

        // 1. Pilih > 2 ruangan -> ditolak (422)
        $this->postJson('/api/rapat/bookings', array_merge($basePayload, [
            'rapat_room_ids' => [$room1->id, $room2->id, $room3->id],
        ]))->assertStatus(422);

        // 2. Pilih ruangan beda satuan kerja -> ditolak (422)
        $this->postJson('/api/rapat/bookings', array_merge($basePayload, [
            'rapat_room_ids' => [$room1->id, $roomOtherSatker->id],
        ]))->assertStatus(422);

        // 3. Pilih 2 ruangan dalam 1 satuan kerja -> berhasil (201)
        $res = $this->postJson('/api/rapat/bookings', array_merge($basePayload, [
            'rapat_room_ids' => [$room1->id, $room2->id],
        ]));
        $res->assertStatus(201)
            ->assertJsonPath('data.rapat_room_id', $room1->id)
            ->assertJsonCount(2, 'data.rapat_rooms');

        // 4. Cek ketersediaan pada ruangan kedua (room2) di jam bentrok -> available: false
        $avail = $this->getJson('/api/rapat/bookings/availability?'.http_build_query([
            'rapat_room_id' => $room2->id,
            'tanggal' => '2026-12-10',
            'waktu_mulai' => '10:00',
            'waktu_selesai' => '12:00',
        ]));
        $avail->assertStatus(200)
            ->assertJsonPath('data.available', false);
    }
}
