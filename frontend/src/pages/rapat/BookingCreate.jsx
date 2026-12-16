import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { showAlert } from '../../lib/sweetalert';
import { formatErrorMessage } from '../../utils/errorHandler';
import { createRapatBooking } from '../../services/rapatService';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { SUPERADMIN_ROLES } from '../../constants/roles';
import BookingFormSinglePage from './booking/BookingFormSinglePage';

const validateBookingForm = (formData) => {
  if (!formData.satuan_kerja_kode) return 'Satuan Kerja wajib dipilih.';
  if (!String(formData.nama_kegiatan || '').trim()) return 'Nama Kegiatan wajib diisi.';
  if (!formData.tanggal) return 'Tanggal Mulai wajib diisi.';
  if (!formData.waktu_mulai || !formData.waktu_selesai) return 'Waktu Mulai dan Waktu Selesai wajib diisi.';
  if (!formData.penanggung_jawab_nip_baru) return 'Penanggung Jawab Rapat wajib dipilih.';
  return null;
};

/**
 * Halaman Tambah Booking Rapat (formulir satu halaman).
 */
const RapatBookingCreate = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    satuan_kerja_kode: '',
    jenis_rapat: 'online',
    nama_kegiatan: '',
    tanggal: '',
    tanggal_selesai: '',
    waktu_mulai: '',
    waktu_selesai: '',
    rapat_room_id: null,
    rapat_room_ids: [],
    zoom_account_id: null,
    penanggung_jawab_nip_baru: '',
    pemimpin_rapat_nip_baru: '',
    notulis_nip_baru: '',
    peserta: [],
    jumlah_peserta: '',
    snack_corner: false,
    snack_box: false,
    kopi_teh: false,
    jumlah_konsumsi: '',
    catatan: '',
  });

  useEffect(() => {
    const isSuperAdmin = checkRole(user, SUPERADMIN_ROLES);
    const userSatkerId = user?.satuan_kerja_kode || user?.pegawai?.satuan_kerja_kode || '';
    if (!isSuperAdmin && userSatkerId) {
      setFormData((prev) => ({ ...prev, satuan_kerja_kode: userSatkerId }));
    }
  }, [user]);

  const handleSubmit = async () => {
    const validationErr = validateBookingForm(formData);
    if (validationErr) {
      showAlert.warning(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      const peserta = Array.isArray(formData.peserta) ? formData.peserta : [];
      const roomIds = Array.isArray(formData.rapat_room_ids)
        ? formData.rapat_room_ids.map(Number).filter(Boolean).slice(0, 2)
        : formData.rapat_room_id
        ? [Number(formData.rapat_room_id)]
        : [];
      const payload = {
        ...formData,
        rapat_room_ids: formData.jenis_rapat === 'online' ? [] : roomIds,
        rapat_room_id: formData.jenis_rapat === 'online' ? null : (roomIds[0] ?? null),
        peserta,
        jumlah_peserta: peserta.length,
      };
      if (!payload.jumlah_konsumsi && (payload.snack_corner || payload.snack_box || payload.kopi_teh)) {
        payload.jumlah_konsumsi = peserta.length;
      }
      await createRapatBooking(payload);
      showAlert.success('Booking rapat berhasil dibuat.');
      navigate('/rapat/booking');
    } catch (error) {
      console.error('Gagal membuat booking rapat:', error);
      showAlert.error(formatErrorMessage(error, 'Gagal membuat booking rapat.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <PageLoading visible={submitting} message="Menyimpan booking rapat..." />
      <div className="space-y-6">
        <PageHeader
          icon={<CalendarPlus size={22} />}
          title="Tambah Booking Rapat"
          subtitle="Lengkapi jadwal, petugas, peserta, dan kebutuhan rapat dalam satu halaman."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '/rapat/booking' },
            { label: 'Tambah Booking', to: '#' },
          ]}
        />

        <BookingFormSinglePage
          formData={formData}
          setFormData={setFormData}
          bookingPeserta={[]}
          submitting={submitting}
          submitLabel="Simpan Booking Rapat"
          onCancel={() => navigate('/rapat/booking')}
          onSubmit={handleSubmit}
        />
      </div>
    </Layout>
  );
};

export default RapatBookingCreate;
