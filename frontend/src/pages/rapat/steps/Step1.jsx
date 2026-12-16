import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { X, Building2 } from 'lucide-react';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import { getRapatBookings, getRapatRooms } from '../../../services/rapatService';
import { useSatkerLookup } from '../../../hooks/useMasterLookups';
import { useAuth } from '../../../contexts/AuthContext';
import { checkRole } from '../../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../../constants/roles';
import { getBookingRoomIds, getBookingRoomNames } from '../../../utils/rapatRoomHelper';
import Step1Ketersediaan from './Step1Ketersediaan';

/**
 * Step 1: Form Pengisian Informasi Umum Booking Rapat
 */
const Step1 = ({ formData, setFormData, nextStep, hideNavigation = false }) => {
  const { user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const { data: satuanKerjaOptions } = useSatkerLookup({ sortByKode: true });
  const [availabilityMonth, setAvailabilityMonth] = useState(() => String(new Date().getMonth() + 1));
  const [availabilityYear, setAvailabilityYear] = useState(() => String(new Date().getFullYear()));
  const [availabilityResourceId, setAvailabilityResourceId] = useState('');
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityItems, setAvailabilityItems] = useState([]);

  const userSatkerId = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
  const canChooseSatker = checkRole(user, SUPERADMIN_ROLES);
  const satkerId = formData.satuan_kerja_kode;
  const jenisRapat = formData.jenis_rapat;

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const roomsRes = await getRapatRooms();

        let roomItems = [];
        if (roomsRes && Array.isArray(roomsRes.data)) roomItems = roomsRes.data;
        else if (Array.isArray(roomsRes)) roomItems = roomsRes;
        else if (roomsRes && roomsRes.data && Array.isArray(roomsRes.data.data)) roomItems = roomsRes.data.data;
        setRooms(roomItems);

        if (!canChooseSatker && userSatkerId) {
          setFormData(prev => ({ ...prev, satuan_kerja_kode: userSatkerId }));
        }
      } catch (error) {
        console.error('Gagal memuat data awal langkah 1:', error);
      }
    };
    fetchInitialData();
  }, [canChooseSatker, userSatkerId, setFormData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === 'checkbox' ? checked : value;
    setFormData((prev) => {
      if (name === 'satuan_kerja_kode' && prev.satuan_kerja_kode !== nextValue) {
        return { ...prev, [name]: nextValue, rapat_room_id: null, rapat_room_ids: [] };
      }
      if (name === 'jenis_rapat' && nextValue === 'online') {
        return { ...prev, [name]: nextValue, rapat_room_id: null, rapat_room_ids: [] };
      }
      return { ...prev, [name]: nextValue };
    });
  };

  const selectedRoomIds = useMemo(() => {
    if (Array.isArray(formData.rapat_room_ids) && formData.rapat_room_ids.length > 0) {
      return formData.rapat_room_ids.map((id) => String(id));
    }
    if (formData.rapat_room_id) {
      return [String(formData.rapat_room_id)];
    }
    return [];
  }, [formData.rapat_room_ids, formData.rapat_room_id]);

  const satkerRooms = useMemo(() => {
    if (!satkerId) return [];
    return (rooms || []).filter(
      (r) => String(r.satuan_kerja_kode || r.satuan_kerja?.kode || r.kode_satker || '') === String(satkerId)
    );
  }, [satkerId, rooms]);

  const handleAddRoom = (roomId) => {
    if (!roomId) return;
    const idStr = String(roomId);
    if (selectedRoomIds.includes(idStr) || selectedRoomIds.length >= 2) return;
    const nextIds = [...selectedRoomIds, idStr].map(Number);
    setFormData((prev) => ({
      ...prev,
      rapat_room_ids: nextIds,
      rapat_room_id: nextIds[0] ?? null,
    }));
  };

  const handleRemoveRoom = (roomId) => {
    const idStr = String(roomId);
    const nextIds = selectedRoomIds.filter((id) => id !== idStr).map(Number);
    setFormData((prev) => ({
      ...prev,
      rapat_room_ids: nextIds,
      rapat_room_id: nextIds[0] ?? null,
    }));
  };

  const resourceOptions = useMemo(() => {
    return satkerRooms.map((r) => ({
      id: String(r.id),
      label: r.nama_room || `Ruangan ${r.id}`
    }));
  }, [satkerRooms]);

  const fetchAvailability = useCallback(async () => {
    if (!satkerId) return;
    setAvailabilityLoading(true);
    try {
      const res = await getRapatBookings({
        bulan: Number(availabilityMonth),
        tahun: Number(availabilityYear),
        satuan_kerja_kode: satkerId,
        limit: 1000
      });
      const raw = res?.data ?? res;
      const list = Array.isArray(raw) ? raw : (raw?.data || []);

      // Sesuaikan jadwal yang tampil berdasarkan kebutuhan resource:
      // - offline: tampilkan offline + hybrid (karena hybrid juga memakai ruangan fisik)
      // - online : tampilkan online + hybrid (karena hybrid juga memakai akun Zoom)
      // - hybrid : tampilkan offline + online + hybrid (membutuhkan ruangan & Zoom)
      const byJenis = list.filter((b) => {
        const jenis = String(b.jenis_rapat || '').toLowerCase();
        if (jenisRapat === 'offline') return jenis === 'offline' || jenis === 'hybrid';
        if (jenisRapat === 'online') return jenis === 'online' || jenis === 'hybrid';
        if (jenisRapat === 'hybrid') return jenis === 'offline' || jenis === 'online' || jenis === 'hybrid';
        return true;
      });

      const filtered = availabilityResourceId
        ? byJenis.filter((b) => getBookingRoomIds(b).includes(String(availabilityResourceId)))
        : byJenis;

      const normalized = filtered
        .map(b => ({
          id: b.id,
          tanggal: b.tanggal,
          tanggal_selesai: b.tanggal_selesai,
          waktu_mulai: b.waktu_mulai,
          waktu_selesai: b.waktu_selesai,
          jenis_rapat: b.jenis_rapat,
          ruangan: getBookingRoomNames(b),
          zoom: b.zoom_account?.nama_akun || '',
          nama_kegiatan: b.nama_kegiatan || ''
        }))
        .filter(b => b.tanggal && b.waktu_mulai && b.waktu_selesai)
        .sort((a, b) => {
          const keyA = `${a.tanggal} ${a.waktu_mulai}`;
          const keyB = `${b.tanggal} ${b.waktu_mulai}`;
          return keyA.localeCompare(keyB, 'id', { numeric: true });
        });

      setAvailabilityItems(normalized);
    } catch (error) {
      console.error('Failed to fetch availability:', error);
      setAvailabilityItems([]);
    } finally {
      setAvailabilityLoading(false);
    }
  }, [availabilityMonth, availabilityYear, availabilityResourceId, jenisRapat, satkerId]);

  useEffect(() => {
    if (!satkerId) return;
    if (!availabilityMonth || !availabilityYear) return;
    fetchAvailability();
  }, [availabilityMonth, availabilityYear, fetchAvailability, satkerId]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {/* 1. Satuan Kerja */}
        <div className="w-full">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Satuan Kerja</label>
          <Select
            name="satuan_kerja_kode"
            value={formData.satuan_kerja_kode}
            onChange={handleChange}
            disabled={!canChooseSatker}
            required
          >
            <option value="">Pilih Satuan Kerja</option>
            {satuanKerjaOptions.map(opt => (
              <option key={opt.id} value={opt.kode}>[{opt.kode}] {opt.nama}</option>
            ))}
          </Select>
        </div>

        {/* 2. Nama Kegiatan & Jenis Rapat */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-9 w-full">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nama Kegiatan</label>
            <Input type="text" name="nama_kegiatan" value={formData.nama_kegiatan} onChange={handleChange} required />
          </div>
          <div className="md:col-span-3 w-full">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Jenis Rapat</label>
            <Select name="jenis_rapat" value={formData.jenis_rapat} onChange={handleChange}>
              <option value="online">Online</option>
              <option value="offline">Offline</option>
              <option value="hybrid">Hybrid</option>
            </Select>
          </div>
        </div>

        {/* 3. Komponen Ketersediaan */}
        <Step1Ketersediaan
          satkerId={satkerId}
          availabilityMonth={availabilityMonth}
          setAvailabilityMonth={setAvailabilityMonth}
          availabilityYear={availabilityYear}
          setAvailabilityYear={setAvailabilityYear}
          availabilityResourceId={availabilityResourceId}
          setAvailabilityResourceId={setAvailabilityResourceId}
          availabilityLoading={availabilityLoading}
          availabilityItems={availabilityItems}
          resourceOptions={resourceOptions}
          onRefresh={fetchAvailability}
        />

        {/* 4. Tanggal & Waktu Pelaksanaan */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tanggal Mulai</label>
            <Input
              type="date"
              name="tanggal"
              value={formData.tanggal}
              onChange={(e) => {
                const newStartDate = e.target.value;
                setFormData(prev => ({
                  ...prev,
                  tanggal: newStartDate,
                  tanggal_selesai: (!prev.tanggal_selesai || prev.tanggal_selesai < newStartDate) ? newStartDate : prev.tanggal_selesai
                }));
              }}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tanggal Selesai</label>
            <Input
              type="date"
              name="tanggal_selesai"
              value={formData.tanggal_selesai || formData.tanggal || ''}
              min={formData.tanggal || undefined}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Waktu Mulai</label>
            <Input type="time" name="waktu_mulai" value={formData.waktu_mulai} onChange={handleChange} step="900" required />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Waktu Selesai</label>
            <Input type="time" name="waktu_selesai" value={formData.waktu_selesai} onChange={handleChange} step="900" required />
          </div>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 -mt-2">
          *Untuk rapat lebih dari 1 hari, waktu mulai dan selesai berlaku untuk setiap hari pelaksanaan.
        </p>

        {/* 5. Ruangan (Maksimal 2 Ruangan dalam 1 Satuan Kerja) */}
        <div className="grid grid-cols-1 gap-4">
          {(formData.jenis_rapat === 'offline' || formData.jenis_rapat === 'hybrid') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Ruangan <span className="text-xs font-normal text-gray-500">(Maks. 2 ruangan dalam 1 Satuan Kerja)</span>
                </label>
                <span className="text-xs font-semibold text-primary">
                  {selectedRoomIds.length}/2 dipilih
                </span>
              </div>

              {selectedRoomIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedRoomIds.map((roomId) => {
                    const roomObj = rooms.find((r) => String(r.id) === String(roomId));
                    const label = roomObj
                      ? `[${roomObj.satuan_kerja?.kode || roomObj.satuan_kerja_kode || '-'}] ${roomObj.nama_room}`
                      : `Ruangan #${roomId}`;
                    return (
                      <span
                        key={roomId}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/25"
                      >
                        <Building2 size={13} />
                        <span>{label}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRoom(roomId)}
                          className="ml-0.5 rounded-full p-0.5 hover:bg-primary/20 transition-colors cursor-pointer"
                          title="Hapus ruangan"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <Select
                value=""
                onChange={(e) => handleAddRoom(e.target.value)}
                disabled={!satkerId || selectedRoomIds.length >= 2}
              >
                <option value="">
                  {!satkerId
                    ? 'Pilih Satuan Kerja terlebih dahulu'
                    : selectedRoomIds.length >= 2
                    ? 'Maksimal 2 ruangan sudah dipilih'
                    : selectedRoomIds.length === 1
                    ? 'Tambah ruangan kedua (opsional)...'
                    : 'Pilih Ruangan'}
                </option>
                {satkerRooms
                  .filter((room) => !selectedRoomIds.includes(String(room.id)))
                  .map((room) => (
                    <option key={room.id} value={room.id}>
                      [{room.satuan_kerja?.kode || room.satuan_kerja_kode || '-'}] {room.nama_room}
                    </option>
                  ))}
              </Select>
            </div>
          )}
        </div>
      </div>
      {!hideNavigation && (
        <div className="flex justify-end pt-4">
          <Button onClick={nextStep} intent="submit">Berikutnya</Button>
        </div>
      )}
    </div>
  );
};

export default Step1;
