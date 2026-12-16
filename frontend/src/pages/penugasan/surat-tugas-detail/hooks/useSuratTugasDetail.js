import { useState, useEffect, useMemo } from 'react';
import { showAlert } from '../../../../lib/sweetalert';
import {
  getSuratTugasDetail,
  downloadSuratTugasPdf,
  generateSuratTugasPdf
} from '../../../../services/perjalananDinasService';
import { getSatuanKerja } from '../../../../services/satuanKerjaService';

const INITIAL_DETAIL_DATA = {
  id: '',
  satuan_kerja_kode: '',
  no_surat: '',
  judul: '',
  tanggal_surat: '',
  maksud: '',
  tujuan_kegiatan: '',
  tujuan: '',
  lokasi_tujuan: '',
  tgl_berangkat: '',
  tgl_pulang: '',
  file_surat_tugas: null,
  sumber_anggaran: '',
  program: '',
  kegiatan: '',
  komponen: '',
  kode_anggaran: '',
  public_token: '',
  status: false
};

const mapPelaksanaDetail = (rawPelaksana) =>
  rawPelaksana.map((p) => {
    const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
    const sumber = isPegawai ? (p.pegawai || {}) : (p.mitra || {});
    const name = sumber.nama || sumber.nama_gelar || p.name || 'Unknown';
    const nipNik =
      p.nip_nik ||
      (isPegawai
        ? sumber.nip_baru || sumber.nip || '-'
        : sumber.nik_nip || sumber.nik || sumber.no_identitas || '-');
    const golonganPangkat =
      p.pangkat_golongan ||
      (sumber.golongan && sumber.pangkat
        ? `${sumber.golongan} / ${sumber.pangkat}`
        : sumber.golongan || sumber.pangkat || '-');

    return {
      id: p.id,
      name,
      nipNik,
      golonganPangkat,
      jabatan: p.jabatan || sumber.jabatan || '-',
      type: p.tipe_pelaksana || (isPegawai ? 'Organik' : 'Mitra'),
      is_ketua_tim: !!p.is_ketua_tim,
      status_kehadiran: p.status_kehadiran ?? 0
    };
  });

/**
 * Custom Hook untuk memuat detail Surat Tugas, daftar pelaksana, serta aksi cetak/unduh PDF.
 */
export const useSuratTugasDetail = (slug) => {
  const [fetching, setFetching] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [formData, setFormData] = useState(INITIAL_DETAIL_DATA);
  const [satuanKerjaOptions, setSatuanKerjaOptions] = useState([]);
  const [pelaksanaList, setPelaksanaList] = useState([]);

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const satkerRes = await getSatuanKerja({ limit: 100 });
        setSatuanKerjaOptions(satkerRes.data?.data || satkerRes.data || []);
      } catch (error) {
        console.error('Gagal memuat daftar satuan kerja:', error);
      }
    };
    fetchOptions();
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      if (!slug) return;
      setFetching(true);
      try {
        const response = await getSuratTugasDetail(slug);
        const data = response.data || response;

        setFormData({
          id: data.id || '',
          satuan_kerja_kode: data.satuan_kerja_kode || '',
          no_surat: data.no_surat || '',
          judul: data.judul || '',
          tanggal_surat: data.tgl_surat || data.tanggal_surat || '',
          maksud: data.maksud || '',
          tujuan_kegiatan: data.tujuan_kegiatan || '',
          tujuan: data.tujuan || '',
          lokasi_tujuan: data.lokasi_tujuan || '',
          tgl_berangkat: data.tgl_berangkat ? data.tgl_berangkat.split('T')[0] : '',
          tgl_pulang: data.tgl_pulang ? data.tgl_pulang.split('T')[0] : '',
          file_surat_tugas: data.file_surat_tugas || null,
          sumber_anggaran: data.sumber_anggaran || '',
          program: data.program || '',
          kegiatan: data.kegiatan || '',
          komponen: data.komponen || '',
          kode_anggaran: data.kode_anggaran || '',
          public_token: data.public_token || '',
          status: data.status !== undefined ? data.status : false
        });

        const rawPelaksana =
          Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0
            ? data.pelaksanas
            : Array.isArray(data.pelaksana)
            ? data.pelaksana
            : [];

        setPelaksanaList(rawPelaksana.length > 0 ? mapPelaksanaDetail(rawPelaksana) : []);
      } catch (error) {
        console.error('Gagal mengambil data surat tugas:', error);
        showAlert.error('Gagal mengambil data surat tugas');
      } finally {
        setFetching(false);
      }
    };

    fetchData();
  }, [slug]);

  const satuanKerjaName = useMemo(() => {
    const selected = satuanKerjaOptions.find(
      (opt) => String(opt.kode) === String(formData.satuan_kerja_kode)
    );
    return selected?.nama || '-';
  }, [satuanKerjaOptions, formData.satuan_kerja_kode]);

  const handleDownloadPdf = async () => {
    try {
      const response = await downloadSuratTugasPdf(slug || formData.id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeNoSurat = (formData.no_surat || '').toString().replace(/[/\\:]/g, '-');
      link.href = url;
      link.setAttribute(
        'download',
        safeNoSurat ? `Surat Tugas_${safeNoSurat}.pdf` : `Surat Tugas_${slug || formData.id}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Gagal mengunduh file surat tugas:', error);
      showAlert.error('Gagal mengunduh file surat tugas');
    }
  };

  const handlePreviewSuratTugas = async () => {
    try {
      setPreviewLoading(true);
      const response = await generateSuratTugasPdf(slug || formData.id);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (error) {
      console.error('Gagal mempreview surat tugas:', error);
      showAlert.error('Gagal mempreview surat tugas');
    } finally {
      setPreviewLoading(false);
    }
  };

  return {
    fetching,
    previewLoading,
    formData,
    pelaksanaList,
    satuanKerjaName,
    handleDownloadPdf,
    handlePreviewSuratTugas
  };
};

export default useSuratTugasDetail;
