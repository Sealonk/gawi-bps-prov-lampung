import React from 'react';
import PropTypes from 'prop-types';
import { Search, FileSpreadsheet, X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import { formatCurrencyID, formatDateRange } from '../../../../lib/dateUtils';
import { showAlert } from '../../../../lib/sweetalert';
import { bulanNamaLengkap } from '../hooks/useRekapPegawai';

/**
 * Modal Detail Nominal Perjalanan Dinas per Pegawai
 */
const RekapPegawaiDetailModal = ({
  open,
  onClose,
  loading,
  context,
  items,
  summary,
  search,
  setSearch
}) => {
  const handleExportDetail = async () => {
    try {
      if (!items || items.length === 0) {
        showAlert.error('Tidak ada data detail untuk diexport');
        return;
      }

      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Detail Rekap Pegawai');

      const headerRow = [
        'No',
        'Kode Akun',
        'Nama Sub Output',
        'Tujuan, Lokasi, Waktu',
        'Informasi Biaya',
        'Biaya'
      ];
      worksheet.addRow(headerRow);

      const headerRowObj = worksheet.getRow(1);
      headerRowObj.font = { bold: true };
      headerRowObj.eachCell((cell) => {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFE0E0E0' }
        };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'thin' },
          right: { style: 'thin' }
        };
      });

      const suratList = Array.isArray(summary.surat_tugas) ? summary.surat_tugas : [];
      const rincianList = Array.isArray(summary.rincian_biaya) ? summary.rincian_biaya : [];

      const informasiBiayaLines = rincianList.length
        ? rincianList.map((rb) => {
            const jenisBiayaRaw = rb.jenis_biaya || '-';
            const jenisBiayaLabel = jenisBiayaRaw.replace(/Uang Harian Selama/gi, 'Uang Harian');
            return `${jenisBiayaLabel} (${formatCurrencyID(rb.biaya || 0, true)})`;
          })
        : [];
      const informasiBiayaText = informasiBiayaLines.join('\n');

      items.forEach((row, index) => {
        const surat = suratList[index] || {};
        const tujuan = surat.tujuan_kegiatan || '';
        const lokasi = surat.lokasi_tujuan || '';
        const waktu =
          surat.tgl_berangkat || surat.tgl_pulang
            ? formatDateRange(surat.tgl_berangkat, surat.tgl_pulang)
            : '';

        let tujuanLokasi = '';
        if (tujuan && lokasi) {
          tujuanLokasi = `${tujuan} ke ${lokasi}`;
        } else if (tujuan) {
          tujuanLokasi = tujuan;
        } else if (lokasi) {
          tujuanLokasi = lokasi;
        }

        let tujuanLokasiWaktu = '';
        if (tujuanLokasi && waktu) {
          tujuanLokasiWaktu = `${tujuanLokasi} pada ${waktu}`;
        } else if (tujuanLokasi) {
          tujuanLokasiWaktu = tujuanLokasi;
        } else if (waktu) {
          tujuanLokasiWaktu = waktu;
        }

        const rowData = [
          row.no || index + 1,
          row.kode_akun || '',
          surat.nama_sub_output || '',
          tujuanLokasiWaktu || '',
          informasiBiayaText || '',
          formatCurrencyID(row.biaya || 0, true)
        ];

        const addedRow = worksheet.addRow(rowData);
        const infoBiayaCell = addedRow.getCell(5);
        if (informasiBiayaLines.length > 1) {
          infoBiayaCell.alignment = { wrapText: true, vertical: 'top' };
        }
      });

      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          row.eachCell((cell) => {
            cell.border = {
              top: { style: 'thin' },
              left: { style: 'thin' },
              bottom: { style: 'thin' },
              right: { style: 'thin' }
            };
          });
        }
      });

      worksheet.columns.forEach((column, idx) => {
        if (idx === 0) column.width = 6;
        else if (idx === 1) column.width = 26;
        else if (idx === 2) column.width = 40;
        else if (idx === 3) column.width = 40;
        else if (idx === 4) column.width = 40;
        else if (idx === 5) column.width = 18;
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      const rawName = context?.pegawai_nama || 'Pegawai';
      const safeName = rawName.replace(/[\\/:*?"<>|]/g, ' ').trim();
      const monthLabel = context?.bulan ? bulanNamaLengkap[Number(context.bulan)] || context.bulan : '';
      const yearLabel = context?.tahun || '';
      const fileName = `Perjadin_Detail_${safeName} (${monthLabel} ${yearLabel}).xlsx`;

      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();

      showAlert.success('Data detail berhasil diexport');
    } catch (error) {
      console.error('Export detail rekap pegawai failed:', error);
      showAlert.error('Gagal melakukan export data detail');
    }
  };

  const monthLabel = context?.bulan ? bulanNamaLengkap[Number(context.bulan)] || context.bulan : '';

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={`Detail Biaya - ${context?.pegawai_nama || 'Pegawai'}`}
      size="2xl"
      className="animate-modal-slide-up"
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gray-50 dark:bg-gray-800/60 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
          <div>
            <div className="text-sm font-semibold text-gray-900 dark:text-white">
              Periode: {monthLabel} {context?.tahun || ''}
            </div>
            {context?.pegawai_nip && (
              <div className="text-xs text-gray-500 dark:text-gray-400">
                NIP. {context.pegawai_nip}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="text"
                placeholder="Cari akun/output..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-8 pl-8 pr-3 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary text-gray-900 dark:text-white"
              />
            </div>
            <Button
              size="sm"
              variant="outline"
              leftIcon={<FileSpreadsheet size={14} className="text-green-600" />}
              onClick={handleExportDetail}
            >
              Export
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700 max-h-96">
          <table className="w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-3 py-2 w-10 text-center">No</th>
                <th className="px-3 py-2">Kode Akun</th>
                <th className="px-3 py-2">Sub Output / Kegiatan</th>
                <th className="px-3 py-2 text-right">Biaya</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                    Memuat data...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                    Tidak ada rincian data
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => (
                  <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-3 py-2 text-center text-gray-500">{idx + 1}</td>
                    <td className="px-3 py-2 font-mono">{row.kode_akun || '-'}</td>
                    <td className="px-3 py-2 text-gray-900 dark:text-white">
                      {row.nama_sub_output || row.tujuan || '-'}
                    </td>
                    <td className="px-3 py-2 text-right font-medium text-gray-900 dark:text-white">
                      {formatCurrencyID(row.biaya || 0, true)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {items.length > 0 && (
              <tfoot className="bg-gray-50 dark:bg-gray-800 sticky bottom-0 border-t border-gray-200 dark:border-gray-700 font-bold">
                <tr>
                  <td colSpan={3} className="px-3 py-2 text-right">
                    Total
                  </td>
                  <td className="px-3 py-2 text-right text-primary">
                    {formatCurrencyID(summary.total_biaya || 0, true)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="outline" size="sm" leftIcon={<X size={14} />} onClick={onClose}>
            Tutup
          </Button>
        </div>
      </div>
    </Modal>
  );
};

RekapPegawaiDetailModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  loading: PropTypes.bool.isRequired,
  context: PropTypes.object,
  items: PropTypes.array.isRequired,
  summary: PropTypes.object.isRequired,
  search: PropTypes.string.isRequired,
  setSearch: PropTypes.func.isRequired
};

export default RekapPegawaiDetailModal;
