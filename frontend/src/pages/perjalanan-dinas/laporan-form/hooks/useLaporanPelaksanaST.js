import { useMemo } from 'react';
import { getSuratTugasDetail } from '../../../../services/perjalananDinasService';
import { formatDateRange } from '../../../../lib/dateUtils';

/**
 * Sub-hook useLaporanPelaksanaST
 * Mengelola seleksi Surat Tugas, penguraian pelaksana, ketua tim, dan helper terkait ST
 */
export const useLaporanPelaksanaST = ({
  suratTugasOptions,
  selectedST,
  setSelectedST,
  setFormData,
  setPelaksanaOptions,
  setSelectedPelaksanaId,
  setBiayaItems,
  setPelaksanaChecklist,
  ketuaTimOptions,
}) => {
  const getAkunFromSelectedST = () => {
    const kode = selectedST?.kode_anggaran || selectedST?.kode_anggaran_pok || '';
    const parts = String(kode || '').split('.');
    return parts.length ? String(parts[parts.length - 1] || '').trim() : '';
  };

  const getLamaHariLabel = () => {
    if (!selectedST || !selectedST.tgl_berangkat) return '-';
    const start = new Date(selectedST.tgl_berangkat);
    const end = selectedST.tgl_pulang ? new Date(selectedST.tgl_pulang) : start;
    const startTime = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
    const endTime = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
    const diffDays = Math.floor((endTime - startTime) / (1000 * 60 * 60 * 24)) + 1;
    if (!Number.isFinite(diffDays) || diffDays <= 0) return '-';
    return `${formatDateRange(selectedST.tgl_berangkat, selectedST.tgl_pulang)} (${diffDays} hari)`;
  };

  const getSuratTugasNo = (item) => {
    if (!item) return '-';
    return item.nomor_surat || item.no_surat || '-';
  };

  const ketuaOptions = useMemo(() => {
    if (!Array.isArray(ketuaTimOptions)) return [];
    return ketuaTimOptions
      .map((item) => {
        const ketuaPegawaiId =
          item?.ketua_nip_baru ??
          item?.ketua_tim_nip_baru ??
          item?.pegawai_id ??
          item?.ketua_id ??
          item?.pegawai_nip_baru ??
          '';
        return {
          id: ketuaPegawaiId ? String(ketuaPegawaiId) : '',
          nama: item?.ketua_nama || item?.nama_ketua || item?.ketua || '-',
          timNama: item?.tim_nama || item?.nama_tim || item?.tim?.nama || '',
          timId: item?.tim_id || item?.tim?.id || item?.id || '',
          kode: item?.tim_kode || item?.kode_tim || item?.tim?.kode || item?.kode || '',
        };
      })
      .filter((item) => item && item.id)
      .sort((a, b) => {
        const ka = (a.kode ?? '').toString().trim();
        const kb = (b.kode ?? '').toString().trim();
        if (!ka && !kb) return 0;
        if (!ka) return 1;
        if (!kb) return -1;
        return ka.localeCompare(kb, 'id', { numeric: true, sensitivity: 'base' });
      });
  }, [ketuaTimOptions]);

  const handleSTChange = async (e) => {
    const id = e.target.value;
    const st = suratTugasOptions.find((s) => s.id == id);
    setSelectedST(st || null);
    setFormData((prev) => ({ ...prev, surat_tugas_id: id, ketua_tim_nip_baru: '' }));

    if (!id) {
      setPelaksanaOptions([]);
      setSelectedPelaksanaId('');
      setBiayaItems([]);
      setPelaksanaChecklist([]);
      return;
    }

    try {
      const detailRes = await getSuratTugasDetail(id);
      const data = detailRes.data || detailRes;
      let pelaksanaRaw = [];
      if (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0) {
        pelaksanaRaw = data.pelaksanas;
      } else if (Array.isArray(data.pelaksana) && data.pelaksana.length > 0) {
        pelaksanaRaw = data.pelaksana;
      }

      let autoKetuaTimId = '';
      const mappedPelaksana = pelaksanaRaw.map((p) => {
        if (p.is_ketua_tim) {
          autoKetuaTimId = String(p.nip_nik ?? p.pegawai_nip_baru ?? p.pegawai?.nip_baru ?? p.id ?? '');
        }
        if (p.nama && p.tipe && !p.pegawai && !p.mitra) {
          return { id: String(p.id), label: p.nama, refId: p.id };
        }
        const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
        const sumber = isPegawai ? p.pegawai || {} : p.mitra || {};
        const name = sumber.nama || sumber.nama_gelar || p.name || 'Unknown';
        const primaryId = p.id != null ? p.id : (p.nip_nik || name);
        return { id: String(primaryId), label: name, refId: p.id || p.nip_nik || null };
      });

      if (autoKetuaTimId) {
        setFormData((prev) => ({ ...prev, ketua_tim_nip_baru: autoKetuaTimId }));
      }

      setPelaksanaOptions(mappedPelaksana);
      setSelectedPelaksanaId(mappedPelaksana[0]?.id || '');
      setBiayaItems([]);

      const checklist = pelaksanaRaw.map((p) => {
        const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
        const sumber = isPegawai ? p.pegawai || {} : p.mitra || {};
        const directName = p.nama || p.nama_gelar || p.name || '';
        const relatedName = sumber.nama || sumber.nama_gelar || '';
        const name = directName || relatedName || 'Unknown';
        const tipe = p.tipe_pelaksana || (p.pegawai ? 'Organik' : p.mitra ? 'Mitra' : '-');
        const alasan =
          p.alasan_tidak_berangkat ||
          p.keterangan?.alasan_tidak_berangkat ||
          p.keterangan?.alasan ||
          (typeof p.keterangan === 'string' ? p.keterangan : '');
        return {
          id: p.id,
          nama: name,
          tipe,
          is_ketua_tim: !!p.is_ketua_tim,
          status_kehadiran:
            p.status_kehadiran !== undefined && p.status_kehadiran !== null ? (p.status_kehadiran ? 1 : 0) : 0,
          alasan: alasan || '',
        };
      });
      setPelaksanaChecklist(checklist);
    } catch (error) {
      console.error('Failed to fetch pelaksana for surat tugas:', error);
      setPelaksanaOptions([]);
      setSelectedPelaksanaId('');
      setBiayaItems([]);
    }
  };

  return {
    ketuaOptions,
    getAkunFromSelectedST,
    getLamaHariLabel,
    getSuratTugasNo,
    handleSTChange,
  };
};

export default useLaporanPelaksanaST;
