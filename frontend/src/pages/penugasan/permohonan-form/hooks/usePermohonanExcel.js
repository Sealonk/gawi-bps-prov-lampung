import { showAlert } from '../../../../lib/sweetalert';
import { lookupPegawai } from '../../../../services/pegawaiService';
import { lookupMitra } from '../../../../services/mitraService';

/**
 * Hook/Helper untuk mengelola download template Excel dan import pelaksana
 */
export const usePermohonanExcel = ({
  satuanKerjaOptions,
  pelaksanaList,
  setPelaksanaList,
  setFormData,
  importPreview,
  setImportPreview,
  isImportPreviewOpen,
  setIsImportPreviewOpen
}) => {
  const handleDownloadTemplate = async () => {
    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Template Pelaksana');

      worksheet.columns = [
        { header: 'Kategori (Organik / Mitra)', key: 'kategori', width: 25 },
        { header: 'NIP/NIK (koma untuk multi orang)', key: 'nip', width: 45, style: { numFmt: '@' } },
        { header: 'Lokasi Tujuan (Kode Satker 1801-1872 atau Nama Kota)', key: 'lokasi_tujuan', width: 40, style: { numFmt: '@' } },
        { header: 'Tanggal Berangkat (YYYY-MM-DD)', key: 'tgl_berangkat', width: 25, style: { numFmt: 'yyyy-mm-dd' } },
        { header: 'Tanggal Pulang (YYYY-MM-DD)', key: 'tgl_pulang', width: 25, style: { numFmt: 'yyyy-mm-dd' } }
      ];

      worksheet.addRow({
        kategori: 'Organik',
        nip: '198501012010011001, 199002022014022002',
        lokasi_tujuan: '1801',
        tgl_berangkat: '2026-03-01',
        tgl_pulang: '2026-03-03'
      });
      worksheet.addRow({
        kategori: 'Mitra',
        nip: '1871010101900001',
        lokasi_tujuan: 'Kecamatan Natar',
        tgl_berangkat: '2026-03-05',
        tgl_pulang: '2026-03-06'
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'Template_Import_Pelaksana_Penugasan.xlsx';
      anchor.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate template:', err);
      showAlert.error('Gagal mengunduh template Excel');
    }
  };

  const handleImportExcel = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      showAlert.loading('Sedang membaca file Excel...');
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await file.arrayBuffer();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.getWorksheet(1);

      if (!worksheet || worksheet.rowCount <= 1) {
        throw new Error('File Excel kosong atau tidak valid');
      }

      const rawRows = [];
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          const kategori = row.getCell(1).text?.trim();
          const nipRaw = row.getCell(2).text?.trim().replace(/\s/g, '');
          const lokasi = row.getCell(3).text?.trim();
          let tglBerangkat = row.getCell(4).value;
          let tglPulang = row.getCell(5).value;

          if (tglBerangkat instanceof Date) tglBerangkat = tglBerangkat.toISOString().split('T')[0];
          if (tglPulang instanceof Date) tglPulang = tglPulang.toISOString().split('T')[0];

          rawRows.push({ rowNumber, kategori, nipRaw, lokasi, tglBerangkat, tglPulang });
        }
      });

      if (rawRows.length === 0) {
        throw new Error('Tidak ada data ditemukan di file Excel');
      }

      const satkerMap = new Map();
      satuanKerjaOptions.forEach((s) => {
        const code = String(s.kode || s.kode_satuan_kerja || '').trim();
        if (code) satkerMap.set(code, s);
      });

      const getArrayData = (res) => {
        if (!res) return [];
        if (Array.isArray(res)) return res;
        if (Array.isArray(res.data)) return res.data;
        if (res.data && Array.isArray(res.data.data)) return res.data.data;
        return [];
      };

      const previewRows = [];

      for (const raw of rawRows) {
        const rowErrors = [];
        const rowWarnings = [];

        if (!raw.kategori) {
          rowErrors.push('Kategori wajib diisi');
        } else if (!['organik', 'mitra'].includes(raw.kategori.toLowerCase())) {
          rowErrors.push(`Kategori '${raw.kategori}' tidak valid (harus Organik atau Mitra)`);
        }

        if (!raw.nipRaw) {
          rowErrors.push('NIP/NIK wajib diisi');
        }

        if (!raw.lokasi) {
          rowErrors.push('Lokasi tujuan wajib diisi');
        }

        if (!raw.tglBerangkat) {
          rowErrors.push('Tanggal berangkat wajib diisi');
        }

        if (!raw.tglPulang) {
          rowErrors.push('Tanggal pulang wajib diisi');
        }

        if (raw.tglBerangkat && raw.tglPulang && raw.tglBerangkat > raw.tglPulang) {
          rowWarnings.push('Tanggal berangkat melebihi tanggal pulang');
        }

        const kategoriLower = raw.kategori?.toLowerCase() || '';
        const isMitra = kategoriLower === 'mitra';
        const nips = raw.nipRaw ? raw.nipRaw.split(',').map((n) => n.trim()).filter(Boolean) : [];

        const resolvedNames = [];
        const resolvedIds = [];
        const resolvedTypes = [];

        for (const nip of nips) {
          try {
            let person = null;
            if (isMitra) {
              const res = await lookupMitra({ search: nip, active_only: 1, per_page: 5 });
              const items = getArrayData(res);
              person = items.find((m) => String(m.nik_nip || m.nik || '').trim() === nip);
            } else {
              const res = await lookupPegawai({ search: nip, active_only: 1, per_page: 5 });
              const items = getArrayData(res);
              person = items.find((p) => String(p.nip_baru || p.nip || '').trim() === nip);
            }

            if (person) {
              const personType = isMitra ? 'mitra' : 'pegawai';
              resolvedNames.push(person.nama || person.name || nip);
              resolvedIds.push(String(person.id));
              resolvedTypes.push(personType);
            } else {
              rowErrors.push(`NIP/NIK ${nip} tidak ditemukan atau tidak aktif`);
            }
          } catch (err) {
            rowErrors.push(`Gagal lookup NIP/NIK ${nip}`);
          }
        }

        const isSatkerCode = /^\d{4}$/.test(raw.lokasi) && satkerMap.has(raw.lokasi);
        const selectedSatker = isSatkerCode ? satkerMap.get(raw.lokasi) : null;

        previewRows.push({
          rowIndex: raw.rowNumber,
          kategori: raw.kategori || '-',
          nips,
          resolvedNames,
          resolvedIds,
          resolvedTypes,
          lokasi: raw.lokasi || '-',
          lokasiLabel: selectedSatker ? selectedSatker.nama || raw.lokasi : raw.lokasi,
          tglBerangkat: raw.tglBerangkat || '-',
          tglPulang: raw.tglPulang || '-',
          tujuan_satuan_kerja_kode: selectedSatker ? String(selectedSatker.kode) : null,
          tujuan_lainnya: selectedSatker ? null : raw.lokasi,
          errors: rowErrors,
          warnings: rowWarnings
        });
      }

      const validRows = previewRows.filter((r) => r.errors.length === 0);
      const errorRows = previewRows.filter((r) => r.errors.length > 0);

      const preview = {
        totalRows: previewRows.length,
        validCount: validRows.length,
        errorCount: errorRows.length,
        totalSuratTugas: validRows.length,
        rows: previewRows
      };

      showAlert.close();
      setImportPreview(preview);
      setIsImportPreviewOpen(true);
    } catch (error) {
      console.error('Import failed:', error);
      showAlert.error(error.message || 'Gagal membaca file Excel');
    } finally {
      e.target.value = null;
    }
  };

  const handleConfirmImport = () => {
    if (!importPreview) return;
    const validRows = importPreview.rows.filter((r) => r.errors.length === 0);
    if (validRows.length === 0) return;

    const newItems = validRows.map((row) => {
      const pegawaiIds = row.resolvedTypes.filter((t) => t === 'pegawai').map((_, i) => row.resolvedIds[i]);
      const mitraIds = row.resolvedTypes.filter((t) => t === 'mitra').map((_, i) => row.resolvedIds[i]);
      const totalPelaksana = pegawaiIds.length + mitraIds.length;

      return {
        type: pegawaiIds.length > 0 ? 'pegawai' : 'mitra',
        pegawai_ids: pegawaiIds,
        mitra_ids: mitraIds,
        tujuan_satuan_kerja_kode: row.tujuan_satuan_kerja_kode,
        tujuan_lainnya: row.tujuan_lainnya,
        tgl_berangkat: row.tglBerangkat,
        tgl_pulang: row.tglPulang,
        pelaksana_label: row.resolvedNames.join(', '),
        display_names: [...row.resolvedNames],
        is_ketua_tim: totalPelaksana === 1,
        ketua_pelaksana_id: totalPelaksana === 1 ? pegawaiIds[0] || mitraIds[0] : null
      };
    });

    const updatedList = [...pelaksanaList, ...newItems];
    setPelaksanaList(updatedList);
    setFormData((prev) => ({
      ...prev,
      pelaksana: updatedList
    }));

    setIsImportPreviewOpen(false);
    setImportPreview(null);
    showAlert.success(`Berhasil mengimport ${validRows.length} baris pelaksana menjadi ${validRows.length} surat tugas.`);
  };

  const handleCloseImportPreview = () => {
    setIsImportPreviewOpen(false);
    setImportPreview(null);
  };

  return {
    handleDownloadTemplate,
    handleImportExcel,
    handleConfirmImport,
    handleCloseImportPreview
  };
};

export default usePermohonanExcel;
