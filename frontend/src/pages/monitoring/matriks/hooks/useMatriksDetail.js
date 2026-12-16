import { useState } from 'react';
import { getMonitoringDetailList } from '../../../../services/perjalananDinasService';

const formatDetailRow = (st, idx) => {
  const tujuan = st.tujuan || st.tujuan_kegiatan || st.lokasi_tujuan || st.lokasi || '-';
  const lokasi = st.lokasi || st.lokasi_tujuan || '-';

  let waktu = st.waktu || '';
  if (!waktu) {
    const startDate = st.tgl_berangkat || st.tgl_mulai ? String(st.tgl_berangkat || st.tgl_mulai).split('T')[0] : '';
    const endDate = st.tgl_pulang || st.tgl_selesai ? String(st.tgl_pulang || st.tgl_selesai).split('T')[0] : '';
    waktu = startDate && endDate ? `${startDate} s.d ${endDate}` : startDate || endDate;
  }

  const pelaksana =
    st.pelaksana ||
    st.pelaksana_nama ||
    st.pelaksanas_label ||
    (Array.isArray(st.pelaksanas)
      ? st.pelaksanas.map((p) => p.nama_gelar || p.nama || p.nip_baru || p).join(', ')
      : '-');

  return {
    id: st.id || idx,
    no_surat: st.nomor_surat || st.no_surat || '-',
    tujuan,
    lokasi,
    waktu: waktu || '-',
    pelaksana
  };
};

/**
 * Custom Sub-Hook untuk mengelola modal rincian surat tugas saat sel matriks diklik.
 */
export const useMatriksDetail = ({ activeTab, filters, totals, months }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [detailData, setDetailData] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null);

  const handleCellClick = async (item, monthIndex, isFooter = false, isTotalAllMonths = false) => {
    const count = isFooter
      ? isTotalAllMonths
        ? totals.all || 0
        : totals[monthIndex + 1] || 0
      : item?.monthly?.[monthIndex + 1] || 0;

    if (!count) return;

    const selectedYear = parseInt(filters.tahun, 10);
    const hasMonth = !isTotalAllMonths && typeof monthIndex === 'number';

    setSelectedCell({
      name: isFooter
        ? activeTab === 'pegawai'
          ? 'Semua Pegawai (Total)'
          : 'Semua Satuan Kerja (Total)'
        : item?.name,
      month: hasMonth ? months[monthIndex] : 'Semua Bulan',
      year: selectedYear
    });
    setIsModalOpen(true);
    setDetailLoading(true);

    try {
      const params = {
        year: selectedYear,
        type: activeTab,
        pembebanan: filters.pembebanan
      };
      if (hasMonth) params.month = monthIndex + 1;
      if (!isFooter && item?.id) params.id = item.id;

      const response = await getMonitoringDetailList(params);
      const raw = response?.data || [];
      setDetailData((Array.isArray(raw) ? raw : []).map(formatDetailRow));
    } catch (error) {
      console.error('Gagal memuat rincian surat tugas matriks:', error);
      setDetailData([]);
    } finally {
      setDetailLoading(false);
    }
  };

  return {
    isModalOpen,
    setIsModalOpen,
    detailData,
    detailLoading,
    selectedCell,
    handleCellClick
  };
};

export default useMatriksDetail;
