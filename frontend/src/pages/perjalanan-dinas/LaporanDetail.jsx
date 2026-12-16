import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, X, FileText, Pencil } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import PdfIcon from '../../components/ui/PdfIcon';
import { formatDateRange, formatCurrencyID } from '../../lib/dateUtils';
import { showAlert } from '../../lib/sweetalert';
import { getLaporanDetail, getSuratTugasDetail, generateLaporanPdf, downloadLaporanFile } from '../../services/perjalananDinasService';
import { RichTextContent } from '../../components/ui/RichTextEditor';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { ADMIN_ROLES, SUPERADMIN_ROLES } from '../../constants/roles';

/**
 * Merender konten rich text menjadi elemen React yang terformat.
 */
const renderRichSummary = value => <RichTextContent content={value} />;

/**
 * Mengubah data mentah daftar pejabat menjadi array string nama.
 */
const getPejabatList = raw => {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
      else if (parsed) list = [parsed];
    } catch {
      list = raw.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    }
  }
  return list.map(item => {
    if (typeof item === 'string') return item.trim();
    if (item && typeof item === 'object') {
      return (item.nama_gelar || item.nama || item.nama_pejabat || item.label || '').trim();
    }
    return String(item || '').trim();
  }).filter(Boolean);
};

/**
 * Mengubah data mentah rincian biaya menjadi array terstruktur untuk tampilan.
 */
const getRincianBiaya = (raw, pelaksanas = []) => {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  } else {
    list = [];
  }

  return list.map((item, index) => {
    const jenis = item.jenis_biaya || item.jenis || item.type || '';

    const pelaksanaIdFromRaw =
      item.pelaksana_id ?? item.pelaksanaId ?? null;

    let pelaksanaLabel =
      item.pelaksanaLabel || item.pelaksana_nama || '-';

    if (pelaksanaIdFromRaw != null && Array.isArray(pelaksanas)) {
      const found = pelaksanas.find(
        p => String(p.id) === String(pelaksanaIdFromRaw)
      );
      if (found) {
        const isPegawai = found.tipe_pelaksana === 'Organik' || !!found.pegawai;
        const sumber = isPegawai ? (found.pegawai || {}) : (found.mitra || {});
        pelaksanaLabel =
          sumber.nama_gelar ||
          sumber.nama ||
          pelaksanaLabel ||
          '-';
      }
    }

    if ((!pelaksanaLabel || pelaksanaLabel === '-') && item.pelaksana && typeof item.pelaksana === 'object') {
      const isPegawai = item.pelaksana.tipe_pelaksana === 'Organik' || !!item.pelaksana.pegawai;
      const sumber = isPegawai ? (item.pelaksana.pegawai || {}) : (item.pelaksana.mitra || {});
      pelaksanaLabel =
        sumber.nama_gelar ||
        sumber.nama ||
        pelaksanaLabel ||
        '-';
    }

    const totalRaw = item.biaya ?? item.total ?? item.total_biaya ?? 0;
    const jumlahRaw =
      item.jumlah ??
      item.quantity ??
      item.jumlah_hari ??
      item.jumlah_kali ??
      item.jumlah_hari_kali ??
      null;
    const satuanRaw =
      item.satuan ??
      item.unit ??
      item.unit_amount ??
      item.jumlah_satuan ??
      null;
    const keterangan =
      item.keterangan ??
      item.detail ??
      '';

    let existingFiles = [];
    const buktiRaw =
      item.bukti_file ??
      item.buktiFiles ??
      item.bukti_files ??
      item.bukti ??
      item.files ??
      null;

    if (buktiRaw) {
      if (typeof buktiRaw === 'string') {
        try {
          const parsed = JSON.parse(buktiRaw);
          if (Array.isArray(parsed)) {
            existingFiles = parsed;
          }
        } catch {
          existingFiles = [];
        }
      } else if (Array.isArray(buktiRaw)) {
        existingFiles = buktiRaw;
      }
    }

    return {
      id: item.id || index,
      pelaksanaLabel,
      jenis,
      jumlah: jumlahRaw != null ? Number(jumlahRaw) : null,
      satuan: satuanRaw != null ? Number(satuanRaw) : null,
      total: Number(totalRaw || 0),
      keterangan,
      existingFiles,
      status: item.status
    };
  });
};

const getLamaHariLabel = suratTugas => {
  if (!suratTugas || !suratTugas.tgl_berangkat) return '-';
  const start = new Date(suratTugas.tgl_berangkat);
  const end = suratTugas.tgl_pulang ? new Date(suratTugas.tgl_pulang) : start;
  const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const diffDays = Math.floor((endTime - startTime) / (1000 * 60 * 60 * 24)) + 1;
  if (!Number.isFinite(diffDays) || diffDays <= 0) return '-';
  return `${formatDateRange(suratTugas.tgl_berangkat, suratTugas.tgl_pulang)} (${diffDays} hari)`;
};

/**
 * Halaman untuk menampilkan detail lengkap Laporan Perjalanan Dinas.
 */
const LaporanDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [laporan, setLaporan] = useState(null);
  const [suratTugas, setSuratTugas] = useState(null);
  const [pejabatList, setPejabatList] = useState([]);
  const [rincianBiaya, setRincianBiaya] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      setLoading(true);
      try {
        const data = await getLaporanDetail(slug);
        setLaporan(data);

        const pejabat = getPejabatList(
          data.daftar_pejabat ?? data.pejabat ?? data.pejabat_list
        );
        setPejabatList(pejabat);

        const rincian = getRincianBiaya(
          data.rincian_biaya ?? data.rincianBiaya ?? data.biaya ?? data.rincian_biayas,
          data.pelaksanas || []
        );
        setRincianBiaya(rincian);

        const photosRaw = data.fotos || data.photos || [];
        let mappedPhotos = [];
        if (Array.isArray(photosRaw) && photosRaw.length > 0) {
          const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
          mappedPhotos = photosRaw.map((p, index) => {
            const idFoto = p.id || p.laporan_foto_id || p.foto_id || null;
            const apiPath = idFoto ? `/perjalanan-dinas/laporan-foto/${idFoto}/view` : '';
            const preview = apiPath
              ? baseUrl
                ? `${baseUrl.replace(/\/+$/, '')}${apiPath}`
                : `/api${apiPath}`
              : '';
            return {
              id: idFoto || index,
              preview,
              caption: p.caption || p.keterangan || ''
            };
          });
        }
        setPhotos(mappedPhotos);

        let stData = null;
        if (data.surat_tugas_id) {
          try {
            const stRes = await getSuratTugasDetail(data.surat_tugas_id);
            stData = stRes.data || stRes;
          } catch (e) {
            console.error('Failed to fetch surat tugas detail for laporan:', e);
          }
        }
        if (!stData && data.surat_tugas) {
          stData = data.surat_tugas;
        }
        setSuratTugas(stData);
      } catch (error) {
        console.error('Failed to fetch laporan detail:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [slug]);

  const handlePreviewLaporan = () => {
    if (!laporan) return;
    const hasFileLaporan = !!(laporan.file_path || laporan.file_laporan);
    const statusLower = (laporan.status_laporan || laporan.status || '').toString().trim().toLowerCase();
    const isDraft = statusLower === 'draft' || statusLower === 'create';

    const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
    const token = localStorage.getItem('token') || '';

    if (hasFileLaporan) {
      const url = `${apiBase}/perjalanan-dinas/laporan/${slug}/download?token=${encodeURIComponent(token)}`;
      window.open(url, '_blank');
    } else if (!isDraft) {
      const url = `${apiBase}/generations/laporan/${slug}/generate-pdf?token=${encodeURIComponent(token)}`;
      window.open(url, '_blank');
    } else {
      showAlert.error('Laporan masih draft, tidak bisa preview');
    }
  };

  if (loading || !laporan) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat detail laporan..." />
      </Layout>
    );
  }

  const statusLower = (laporan?.status_laporan || laporan?.status || '').toString().trim().toLowerCase();
  const isDraft = statusLower === 'draft' || statusLower === 'create';
  const isRejected = statusLower === 'reject';
  const detailPelaksanas = laporan?.pelaksanas || suratTugas?.pelaksanas || [];
  const userNip = user?.nip_baru || user?.pegawai?.nip_baru || null;
  const isPelaksana = detailPelaksanas.some(p => 
      (p.nip_nik === userNip || p.pegawai_nip_baru === userNip) && 
      (p.tipe_pelaksana === 'Organik' || p.type === 'pegawai')
  );
  const isAdminOrSuperadmin = checkRole(user, ADMIN_ROLES);
  const canEdit = (isDraft && (isPelaksana || isAdminOrSuperadmin)) || 
                  (isRejected && (isPelaksana || isAdminOrSuperadmin)) || 
                  checkRole(user, SUPERADMIN_ROLES);

  const totalBiaya = rincianBiaya.reduce(
    (sum, item) => sum + (item.total || 0),
    0
  );

  const sumberAnggaranLabel = (() => {
    if (!suratTugas) return '-';
    const sumber = suratTugas.sumber_anggaran || '';
    const kode = suratTugas.kode_anggaran || suratTugas.kode_anggaran_pok || '';
    if (!sumber && !kode) return '-';
    if (!kode) return sumber;
    if (!sumber) return kode;
    return `${sumber} - ${kode}`;
  })();

  const pelaksanaLabel = (() => {
    const buildLabel = source => {
      const raw = Array.isArray(source?.pelaksanas) && source.pelaksanas.length > 0
        ? source.pelaksanas
        : Array.isArray(source?.pelaksana)
        ? source.pelaksana
        : [];

      const items = raw
        .map(p => {
          const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
          const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});

          const directName =
            p.nama ||
            p.nama_gelar ||
            p.name ||
            '';
          const relatedName =
            sumber.nama_gelar ||
            sumber.nama ||
            '';
          const baseName = (directName || relatedName || '').trim();
          if (!baseName) return null;

          const isKetua = !!(p.is_ketua_tim || p.is_ketua);

          return {
            name: baseName,
            isKetua
          };
        })
        .filter(Boolean);

      if (items.length === 0) return '';

      const leaders = items.filter(i => i.isKetua);
      const members = items.filter(i => !i.isKetua);
      const ordered = [...leaders, ...members];

      const formatted = ordered.map(item => item.name);

      return formatted.join(', ');
    };

    const fromSuratTugas = suratTugas ? buildLabel(suratTugas) : '';
    if (fromSuratTugas) {
      return fromSuratTugas;
    }

    const fromLaporan = buildLabel(laporan || {});
    if (fromLaporan) {
      return fromLaporan;
    }

    if (Array.isArray(laporan?.pembuat_laporan_nama) && laporan.pembuat_laporan_nama.length > 0) {
      return laporan.pembuat_laporan_nama.join(', ');
    }

    return '-';
  })();

  const ketuaLabel = (() => {
    const rawKetuaTim = laporan.ketua_tim;
    let nama = laporan.ketua_tim_nama || laporan.ketua_nama || '';
    let tim = laporan.ketua_tim_label || '';

    if (!nama && rawKetuaTim && typeof rawKetuaTim === 'object') {
      nama = rawKetuaTim.nama_gelar || rawKetuaTim.nama || '';
    }

    if (!tim && rawKetuaTim && typeof rawKetuaTim === 'string') {
      tim = rawKetuaTim;
    }

    if (!nama && !tim) return '-';

    return (
      <>
        <div>{nama || '-'}</div>
        {tim && (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {tim}
          </div>
        )}
      </>
    );
  })();

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<FileText size={22} />}
          title="Detail Laporan Perjalanan"
          subtitle="Uraian hasil kegiatan perjalanan dinas dan rekapitulasi rincian biaya."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Perjalanan Dinas', to: '#' },
            { label: 'Laporan', to: '/perjalanan-dinas/laporan' },
            { label: 'Detail', to: '#' }
          ]}
        />

        {/* Top Action Toolbar */}
        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/perjalanan-dinas/laporan')}
            className="flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            Kembali ke Daftar
          </Button>
          <div className="flex items-center gap-2">
            {canEdit && (
              <Button
                variant="outline"
                onClick={() => navigate(`/perjalanan-dinas/laporan/edit/${slug}`)}
                className="flex items-center gap-2"
              >
                <Pencil size={16} />
                Edit Laporan
              </Button>
            )}
          </div>
        </div>

        {(laporan.status_laporan || '').toString().toLowerCase() === 'reject' && laporan.status_catatan && (
          <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4">
            <div className="flex items-start gap-3">
              <X size={20} className="text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-red-800 dark:text-red-300">
                  Catatan Pengembalian
                </p>
                <p className="text-sm text-red-700 dark:text-red-400 mt-1">
                  {laporan.status_catatan}
                </p>
              </div>
            </div>
          </div>
        )}

        <Card className="p-6">
          <div className="space-y-6 text-sm">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Data Umum</h2>
              <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                <table className="w-full">
                  <tbody>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                        Nomor Surat Tugas
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {suratTugas?.no_surat || suratTugas?.nomor_surat || laporan.nomor_surat_tugas || '-'}
                      </td>
                    </tr>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                        Tujuan
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {suratTugas
                          ? suratTugas.tujuan_kegiatan || suratTugas.maksud || '-'
                          : laporan.tujuan_kegiatan || '-'}
                      </td>
                    </tr>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                        Lokasi
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {suratTugas
                          ? suratTugas.lokasi_tujuan || suratTugas.tujuan || '-'
                          : laporan.lokasi_tujuan || '-'}
                      </td>
                    </tr>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                        Waktu (lama hari)
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {getLamaHariLabel(suratTugas)}
                      </td>
                    </tr>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                        Sumber Anggaran
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {sumberAnggaranLabel}
                      </td>
                    </tr>
                    <tr className="border-b border-gray-100 dark:border-gray-800">
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800 align-top">
                        Status Pelaksana
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {Array.isArray(laporan?.pelaksanas) && laporan.pelaksanas.length > 0 ? (
                          <div className="space-y-1.5">
                            {laporan.pelaksanas.map((p, idx) => {
                              const isHadir = Number(p.status_kehadiran) === 1;
                              const alasan = p.alasan_tidak_berangkat || (typeof p.keterangan === 'object' && p.keterangan?.alasan_tidak_berangkat) || (typeof p.keterangan === 'string' ? p.keterangan : '');
                              return (
                                <div key={p.id || idx} className="flex flex-wrap items-center gap-2 text-sm">
                                  <span className="font-medium">{p.nama}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${isHadir ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'}`}>
                                    {isHadir ? 'Berangkat' : 'Tidak Berangkat'}
                                  </span>
                                  {!isHadir && alasan && (
                                    <span className="text-xs text-red-600 dark:text-red-400 italic">
                                      (Alasan: {alasan})
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          pelaksanaLabel || '-'
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="w-50 px-4 py-2 text-sm font-semibold text-gray-500 bg-gray-50 dark:text-gray-400 dark:bg-gray-800">
                        Ketua Tim
                      </td>
                      <td className="px-4 py-2 text-gray-900 dark:text-white">
                        {ketuaLabel}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Uraian Hasil Kegiatan
              </h3>
              <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                <div className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                  <RichTextContent content={laporan.agenda} />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Daftar Pejabat yang Dikunjungi
              </h3>
              <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                {pejabatList.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500">
                    Belum ada pejabat yang diisi.
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
                      <tr>
                        <th className="w-12 px-4 py-2 text-left font-semibold">No</th>
                        <th className="px-4 py-2 text-left font-semibold">Nama Pejabat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {pejabatList.map((item, index) => (
                        <tr key={`${item}-${index}`}>
                          <td className="px-4 py-2 text-sm text-gray-500">
                            {`${index + 1}.`}
                          </td>
                          <td className="px-4 py-2 text-gray-900 dark:text-white">
                            {item}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Dokumentasi Foto
              </h3>
              {photos.filter(p => p.preview).length === 0 ? (
                <div className="px-4 py-3 text-sm text-gray-500 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg">
                  Belum ada dokumentasi foto.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {photos
                    .filter(p => p.preview)
                    .map((item, index) => (
                      <div
                        key={item.id || index}
                        className="flex flex-col overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
                      >
                        <div className="w-full bg-gray-50 dark:bg-gray-800">
                          <img
                            src={item.preview}
                            alt={item.caption || `Dokumentasi ${index + 1}`}
                            className="w-full h-56 object-cover"
                          />
                        </div>
                        <div className="px-4 py-3 border-t border-gray-100 dark:border-gray-800">
                          <p className="text-gray-900 dark:text-white text-center">
                            {item.caption || '-'}
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Rincian Biaya</h3>
              <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
                {rincianBiaya.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-gray-500">
                    Belum ada rincian biaya.
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-800 text-sm text-gray-600 dark:text-gray-300">
                      <tr>
                        <th className="w-12 px-3 py-2 text-left font-semibold">No</th>
                        <th className="px-3 py-2 text-left font-semibold">Pelaksana</th>
                        <th className="px-3 py-2 text-left font-semibold">Jenis Biaya</th>
                        <th className="px-3 py-2 text-right font-semibold">Jumlah</th>
                        <th className="px-3 py-2 text-right font-semibold">Satuan</th>
                        <th className="px-3 py-2 text-left font-semibold">Keterangan</th>
                        <th className="px-3 py-2 text-right font-semibold">Biaya</th>
                        <th className="px-3 py-2 text-left font-semibold">Bukti</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {rincianBiaya.map((item, index) => {
                        const jenisLabel = item.jenis || '-';
                        const keterangan = item.keterangan || '-';
                        const existingFiles = Array.isArray(item.existingFiles) ? item.existingFiles : [];
                        const hasExisting = existingFiles.length > 0;

                        let firstUrl = '';
                        if (hasExisting) {
                          const first = existingFiles[0];
                          if (typeof first === 'string') {
                            firstUrl = first;
                          } else if (first && typeof first === 'object') {
                            firstUrl = first.url || first.link || first.path || '';
                          }
                        }

                        return (
                          <tr key={item.id || index}>
                            <td className="px-3 py-2 align-top text-gray-500">
                              {`${index + 1}.`}
                            </td>
                            <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                              {item.pelaksanaLabel}
                            </td>
                            <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                              {jenisLabel}
                            </td>
                            <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                              {item.jumlah != null && item.jumlah !== 0 ? item.jumlah : '-'}
                            </td>
                            <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                              {item.satuan != null && item.satuan !== 0
                                ? formatCurrencyID(item.satuan, true)
                                : '-'}
                            </td>
                            <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                              {keterangan}
                            </td>
                            <td className="px-3 py-2 align-top text-right text-gray-900 dark:text-white">
                              {formatCurrencyID(item.total || 0, true)}
                            </td>
                            <td className="px-3 py-2 align-top text-gray-900 dark:text-white">
                              {hasExisting && firstUrl ? (
                                <a
                                  href={firstUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-red-600 hover:text-red-700"
                                  title="Lihat Bukti (PDF)"
                                >
                                  <PdfIcon width={16} height={16} />
                                  {existingFiles.length > 1 && (
                                    <span className="text-xs">{`+${existingFiles.length - 1}`}</span>
                                  )}
                                </a>
                              ) : (
                                <span className="text-gray-400 dark:text-gray-500">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-50 dark:bg-gray-800">
                        <td />
                        <td />
                        <td />
                        <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-white" colSpan={3}>
                          Total Biaya
                        </td>
                        <td className="px-3 py-2 align-top text-right font-semibold text-gray-900 dark:text-white">
                          {formatCurrencyID(totalBiaya || 0, true)}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-between items-center">
            <Button
              variant="outline"
              onClick={() => navigate('/perjalanan-dinas/laporan')}
            >
              Kembali
            </Button>
            <div className="flex items-center gap-2">
              {canEdit && (
                <Button
                  variant="outline"
                  onClick={() => navigate(`/perjalanan-dinas/laporan/edit/${slug}`)}
                  className="flex items-center gap-2"
                >
                  <Pencil size={18} />
                  Edit Laporan
                </Button>
              )}
              <Button
                variant="outline"
                disabled={previewLoading}
                onClick={handlePreviewLaporan}
                className="flex items-center gap-2"
              >
                <Printer size={18} />
                {previewLoading ? 'Loading...' : 'Preview Laporan'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
};

export default LaporanDetail;
