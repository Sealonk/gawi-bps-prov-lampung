import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { showAlert } from '../../../../lib/sweetalert';
import {
  getLaporanDetail,
  getSuratTugasDetail,
  generateLaporanPdf,
  downloadLaporanFile
} from '../../../../services/perjalananDinasService';

/**
 * Mengubah data mentah daftar pejabat menjadi array string nama.
 */
export const getPejabatList = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return raw
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean);
    }
  }
  return [];
};

/**
 * Mengubah data mentah rincian biaya menjadi array terstruktur untuk tampilan.
 */
export const getRincianBiaya = (raw, pelaksanas = []) => {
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
    const pelaksanaIdFromRaw = item.pelaksana_id ?? item.pelaksanaId ?? null;
    let pelaksanaLabel = item.pelaksanaLabel || item.pelaksana_nama || '-';

    if (pelaksanaIdFromRaw != null && Array.isArray(pelaksanas)) {
      const found = pelaksanas.find(
        (p) => String(p.id) === String(pelaksanaIdFromRaw)
      );
      if (found) {
        const isPegawai = found.tipe_pelaksana === 'Organik' || !!found.pegawai;
        const sumber = isPegawai ? found.pegawai || {} : found.mitra || {};
        pelaksanaLabel =
          sumber.nama_gelar || sumber.nama || pelaksanaLabel || '-';
      }
    }

    if (
      (!pelaksanaLabel || pelaksanaLabel === '-') &&
      item.pelaksana &&
      typeof item.pelaksana === 'object'
    ) {
      const isPegawai =
        item.pelaksana.tipe_pelaksana === 'Organik' || !!item.pelaksana.pegawai;
      const sumber = isPegawai
        ? item.pelaksana.pegawai || {}
        : item.pelaksana.mitra || {};
      pelaksanaLabel =
        sumber.nama_gelar || sumber.nama || pelaksanaLabel || '-';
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
    const keterangan = item.keterangan ?? item.detail ?? '';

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

/**
 * Custom Hook untuk mengelola state dan data detail laporan perjalanan dinas
 */
export const useLaporanDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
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

  const handlePreviewLaporan = async () => {
    if (!laporan) return;
    const hasFileLaporan = !!(laporan.file_path || laporan.file_laporan);
    const statusLower = (laporan.status_laporan || laporan.status || '').toString().trim().toLowerCase();
    const isDraft = statusLower === 'draft' || statusLower === 'create';

    try {
      setPreviewLoading(true);
      if (hasFileLaporan) {
        showAlert.loading('Sedang memuat file laporan...');
        const response = await downloadLaporanFile(slug);
        showAlert.close();
        const blob = new Blob([response.data], { type: response.data.type || 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener,noreferrer');
      } else if (!isDraft) {
        showAlert.loading('Sedang generate PDF...');
        const response = await generateLaporanPdf(slug);
        showAlert.close();
        const blob = new Blob([response.data], { type: response.data.type || 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener,noreferrer');
        window.setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 60_000);
      } else {
        showAlert.error('Laporan masih draft, tidak bisa preview');
      }
    } catch (error) {
      showAlert.close();
      console.error('Preview laporan PDF failed:', error);
      const message = error?.response?.data?.message || error?.message || 'Gagal memuat file laporan';
      showAlert.error({ title: 'Gagal Preview', description: message });
    } finally {
      setPreviewLoading(false);
    }
  };

  return {
    slug,
    navigate,
    loading,
    laporan,
    suratTugas,
    pejabatList,
    rincianBiaya,
    photos,
    previewLoading,
    handlePreviewLaporan
  };
};

export default useLaporanDetail;
