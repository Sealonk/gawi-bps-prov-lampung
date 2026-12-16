import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import { showAlert } from '../../lib/sweetalert';
import { formatErrorMessage } from '../../utils/errorHandler';
import { getRapatBooking, updateRapatBooking } from '../../services/rapatService';
import { getBookingRoomIds } from '../../utils/rapatRoomHelper';
import BookingFormSinglePage from './booking/BookingFormSinglePage';

const toLocalDateInput = (value) => {
  if (!value) return '';
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str.split('T')[0] || '';
  const yyyy = parsed.getFullYear();
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const dd = String(parsed.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const validateBookingForm = (formData) => {
  if (!formData.satuan_kerja_kode) return 'Satuan Kerja wajib dipilih.';
  if (!String(formData.nama_kegiatan || '').trim()) return 'Nama Kegiatan wajib diisi.';
  if (!formData.tanggal) return 'Tanggal Mulai wajib diisi.';
  if (!formData.waktu_mulai || !formData.waktu_selesai) return 'Waktu Mulai dan Waktu Selesai wajib diisi.';
  if (!formData.penanggung_jawab_nip_baru) return 'Penanggung Jawab Rapat wajib dipilih.';
  return null;
};

/**
 * Halaman Edit Booking Rapat (formulir satu halaman).
 */
const RapatBookingEdit = () => {
  const navigate = useNavigate();
  const { slug } = useParams();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [bookingId, setBookingId] = useState(null);
  const rawPesertaRef = useRef([]);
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
    const fetchBooking = async () => {
      try {
        const res = await getRapatBooking(slug);
        const data = res.data;
        setBookingId(data.id);
        const rawPeserta = Array.isArray(data.peserta) ? data.peserta : [];
        rawPesertaRef.current = rawPeserta;
        const pesertaClean = rawPeserta.map((p) => ({
          kategori: p.kategori || (String(p.nip_baru || '').length >= 14 ? 'bps' : 'non_bps'),
          nip_baru: p.nip_baru || '',
          nama: p.nama || '',
          jabatan: p.jabatan || '',
          satker: p.satker || '',
        }));
        setFormData({
          satuan_kerja_kode: data.satuan_kerja_kode || '',
          jenis_rapat: data.jenis_rapat || 'online',
          nama_kegiatan: data.nama_kegiatan || '',
          tanggal: toLocalDateInput(data.tanggal),
          tanggal_selesai: toLocalDateInput(data.tanggal_selesai || data.tanggal),
          waktu_mulai: data.waktu_mulai || '',
          waktu_selesai: data.waktu_selesai || '',
          rapat_room_id: data.rapat_room_id || null,
          rapat_room_ids: getBookingRoomIds(data).map(Number),
          zoom_account_id: data.zoom_account_id || null,
          penanggung_jawab_nip_baru: data.penanggung_jawab_nip_baru || '',
          pemimpin_rapat_nip_baru: data.pemimpin_rapat_nip_baru || '',
          notulis_nip_baru: data.notulis_nip_baru || '',
          peserta: pesertaClean,
          jumlah_peserta:
            data.jumlah_peserta != null && data.jumlah_peserta !== ''
              ? String(data.jumlah_peserta)
              : String(pesertaClean.length),
          snack_corner: data.snack_corner || false,
          snack_box: data.snack_box || false,
          kopi_teh: data.kopi_teh || false,
          jumlah_konsumsi:
            data.jumlah_konsumsi != null && data.jumlah_konsumsi !== '' ? String(data.jumlah_konsumsi) : '',
          catatan: data.catatan || '',
        });
      } catch (error) {
        console.error('Gagal memuat data booking:', error);
        showAlert.error(formatErrorMessage(error, 'Gagal memuat data booking rapat.'));
        navigate('/rapat/booking');
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [slug, navigate]);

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
      await updateRapatBooking(bookingId || slug, payload);
      showAlert.success('Booking rapat berhasil diperbarui.');
      navigate('/rapat/booking');
    } catch (error) {
      console.error('Gagal memperbarui booking rapat:', error);
      showAlert.error(formatErrorMessage(error, 'Gagal memperbarui booking rapat.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat data booking rapat..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <PageLoading visible={submitting} message="Menyimpan perubahan..." />
      <div className="space-y-6">
        <PageHeader
          icon={<CalendarClock size={22} />}
          title="Edit Booking Rapat"
          subtitle="Perbarui jadwal, petugas, peserta, dan kebutuhan rapat dalam satu halaman."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Rapat', to: '/rapat/booking' },
            { label: 'Edit Booking', to: '#' },
          ]}
        />

        <BookingFormSinglePage
          formData={formData}
          setFormData={setFormData}
          bookingPeserta={rawPesertaRef.current}
          submitting={submitting}
          submitLabel="Simpan Perubahan"
          onCancel={() => navigate('/rapat/booking')}
          onSubmit={handleSubmit}
        />
      </div>
    </Layout>
  );
};

export default RapatBookingEdit;
