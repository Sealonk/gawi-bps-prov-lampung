import { useState, useEffect, useRef } from 'react';
import { lookupPegawai } from '../../../services/pegawaiService';
import { lookupMitra, createMitra } from '../../../services/mitraService';
import { lookupStakeholder, createStakeholder } from '../../../services/stakeholderService';
import { showAlert } from '../../../lib/sweetalert';
import { formatErrorMessage } from '../../../utils/errorHandler';
import { STEP2_MODES } from './Step2PesertaModal';

const EMPTY_ROW = {
  kategori: 'bps',
  nip_baru: '',
  nama: '',
  jabatan: '',
  satker: '',
  pickedMasterId: '',
  saveToMaster: false,
};

const normalizeKategori = (kat, nip = '') => {
  const k = String(kat || '').toLowerCase().trim();
  if (k === 'bps' || k === 'organik') return 'bps';
  if (k === 'stakeholder') return 'stakeholder';
  if (k === 'non_bps' || k === 'mitra') return 'non_bps';
  return String(nip || '').length >= 14 ? 'bps' : 'non_bps';
};

/**
 * Custom Hook useStep2Peserta
 * Mengelola state peserta rapat (Organik, Stakeholder, Mitra), modal form,
 * simpan cepat ke master data, serta import/export Excel.
 */
export const useStep2Peserta = (formData, setFormData, bookingPeserta = []) => {
  const [pegawaiOptions, setPegawaiOptions] = useState([]);
  const [loadingPegawai, setLoadingPegawai] = useState(false);
  const [mitraOptions, setMitraOptions] = useState([]);
  const [loadingMitra, setLoadingMitra] = useState(false);
  const [stakeholderOptions, setStakeholderOptions] = useState([]);
  const [loadingStakeholder, setLoadingStakeholder] = useState(false);
  const [savingRow, setSavingRow] = useState(false);

  const pesertaInit = Array.isArray(formData.peserta) && formData.peserta.length > 0
    ? formData.peserta
    : (Array.isArray(bookingPeserta) ? bookingPeserta.map((p, idx) => ({
        _id: idx + 1,
        kategori: normalizeKategori(p.kategori, p.nip_baru),
        nip_baru: p.nip_baru || '',
        nama: p.nama || '',
        jabatan: p.jabatan || '',
        satker: p.satker || '',
      })) : []);

  const [pesertaList, setPesertaList] = useState(() =>
    pesertaInit.map((p, idx) => ({ ...p, _id: p._id || Date.now() + idx }))
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState(STEP2_MODES.ADD);
  const [editingId, setEditingId] = useState(null);
  const [formRow, setFormRow] = useState({ ...EMPTY_ROW });

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (Array.isArray(formData.peserta) && formData.peserta.length > 0) return;
    if (!Array.isArray(bookingPeserta) || bookingPeserta.length === 0) return;
    if (pesertaList.length > 0) return;
    const init = bookingPeserta.map((p, idx) => ({
      _id: idx + 1,
      kategori: normalizeKategori(p.kategori, p.nip_baru),
      nip_baru: p.nip_baru || '',
      nama: p.nama || '',
      jabatan: p.jabatan || '',
      satker: p.satker || '',
    }));
    setPesertaList(init);
    setFormData((prev) => ({ ...prev, peserta: init.map(({ _id, ...rest }) => rest), jumlah_peserta: init.length }));
  }, [bookingPeserta]);

  useEffect(() => {
    const fetchOptions = async () => {
      setLoadingPegawai(true);
      setLoadingMitra(true);
      setLoadingStakeholder(true);
      try {
        const [pegRes, mitRes, stkRes] = await Promise.all([
          lookupPegawai({ per_page: 1000, active_only: 1 }),
          lookupMitra({ per_page: 1000, active_only: 1 }),
          lookupStakeholder({ per_page: 1000, active_only: 1 }),
        ]);
        const pItems = Array.isArray(pegRes.data) ? pegRes.data : (pegRes.data?.data || pegRes || []);
        setPegawaiOptions(pItems.map((p) => ({ ...p, nama: p.nama || p.name || p.nama_pegawai })));

        const mItems = Array.isArray(mitRes.data) ? mitRes.data : (mitRes.data?.data || mitRes || []);
        setMitraOptions(
          mItems.map((m) => ({
            ...m,
            _optValue: String(m.id ?? m.nik_nip ?? m.nama),
            nama: m.nama,
            nik_nip: m.nik_nip || m.nik || '',
          }))
        );

        const sItems = Array.isArray(stkRes.data) ? stkRes.data : (stkRes.data?.data || stkRes || []);
        setStakeholderOptions(
          sItems.map((s) => ({
            ...s,
            _optValue: String(s.id ?? s.nip ?? s.nama),
            nama: s.nama_gelar || s.nama,
            nip: s.nip || '',
          }))
        );
      } catch (error) {
        console.error('Gagal memuat opsi peserta rapat:', error);
      } finally {
        setLoadingPegawai(false);
        setLoadingMitra(false);
        setLoadingStakeholder(false);
      }
    };
    fetchOptions();
  }, []);

  const persistPeserta = (nextList) => {
    setPesertaList(nextList);
    const cleanList = nextList.map(({ _id, ...rest }) => rest);
    setFormData((prev) => ({
      ...prev,
      peserta: cleanList,
      jumlah_peserta: String(cleanList.length),
    }));
  };

  const openAddModal = () => {
    setMode(STEP2_MODES.ADD);
    setEditingId(null);
    setFormRow({ ...EMPTY_ROW });
    setModalOpen(true);
  };

  const openEditModal = (row) => {
    setMode(STEP2_MODES.EDIT);
    setEditingId(row._id);
    setFormRow({
      kategori: normalizeKategori(row.kategori, row.nip_baru),
      nip_baru: row.nip_baru || '',
      nama: row.nama || '',
      jabatan: row.jabatan || '',
      satker: row.satker || '',
      pickedMasterId: '',
      saveToMaster: false,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setFormRow({ ...EMPTY_ROW });
  };

  const handleRowChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'kategori') {
      setFormRow((prev) => ({
        ...prev,
        kategori: value,
        nip_baru: '',
        pickedMasterId: '',
        saveToMaster: false,
      }));
      return;
    }
    setFormRow((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handlePickNipBaru = (nipBaru) => {
    if (!nipBaru) {
      setFormRow((prev) => ({ ...prev, nip_baru: '', pickedMasterId: '' }));
      return;
    }
    const p = pegawaiOptions.find((x) => String(x.nip_baru) === String(nipBaru));
    setFormRow((prev) => ({
      ...prev,
      nip_baru: nipBaru,
      nama: p?.nama || prev.nama || '',
      jabatan: p?.jabatan || prev.jabatan || '',
      satker: p?.satuan_kerja?.nama_satuan_kerja || p?.satuan_kerja?.nama || prev.satker || '',
      kategori: 'bps',
      pickedMasterId: String(nipBaru),
      saveToMaster: false,
    }));
  };

  const handlePickMitra = (optVal) => {
    if (!optVal) {
      setFormRow((prev) => ({ ...prev, pickedMasterId: '' }));
      return;
    }
    const m = mitraOptions.find((x) => String(x._optValue) === String(optVal));
    setFormRow((prev) => ({
      ...prev,
      nip_baru: m?.nik_nip || '',
      nama: m?.nama || prev.nama || '',
      jabatan: m?.jabatan || prev.jabatan || '',
      satker: m?.satuan_kerja?.nama_satuan_kerja || m?.satuan_kerja?.nama || prev.satker || '',
      kategori: 'non_bps',
      pickedMasterId: String(optVal),
      saveToMaster: false,
    }));
  };

  const handlePickStakeholder = (optVal) => {
    if (!optVal) {
      setFormRow((prev) => ({ ...prev, pickedMasterId: '' }));
      return;
    }
    const s = stakeholderOptions.find((x) => String(x._optValue) === String(optVal));
    setFormRow((prev) => ({
      ...prev,
      nip_baru: s?.nip || '',
      nama: s?.nama || prev.nama || '',
      jabatan: s?.jabatan || prev.jabatan || '',
      satker: s?.nama_instansi || prev.satker || '',
      kategori: 'stakeholder',
      pickedMasterId: String(optVal),
      saveToMaster: false,
    }));
  };

  const handleSaveRow = async () => {
    const nama = String(formRow.nama || '').trim();
    if (!nama) {
      showAlert.warning('Nama peserta harus diisi.');
      return;
    }

    const kategori = normalizeKategori(formRow.kategori, formRow.nip_baru);
    const nipBaru = String(formRow.nip_baru || '').trim();
    const jabatan = String(formRow.jabatan || '').trim();
    const satker = String(formRow.satker || '').trim();

    if (formRow.saveToMaster && !formRow.pickedMasterId && (kategori === 'stakeholder' || kategori === 'non_bps')) {
      if (kategori === 'stakeholder' && !satker) {
        showAlert.warning('Satuan Kerja / Instansi wajib diisi untuk menyimpan ke Master Stakeholder.');
        return;
      }
      if (kategori === 'non_bps' && !formData.satuan_kerja_kode) {
        showAlert.warning('Pilih Satuan Kerja pada form utama terlebih dahulu untuk menyimpan ke Master Mitra.');
        return;
      }

      setSavingRow(true);
      try {
        if (kategori === 'stakeholder') {
          const res = await createStakeholder({
            nama,
            nip: nipBaru || null,
            jabatan: jabatan || null,
            nama_instansi: satker,
            satuan_kerja_kode: formData.satuan_kerja_kode || null,
            status: true,
          });
          const created = res?.data;
          if (created) {
            setStakeholderOptions((prev) => [
              { ...created, _optValue: String(created.id ?? created.nip ?? created.nama), nama: created.nama_gelar || created.nama, nip: created.nip || '' },
              ...prev,
            ]);
          }
        } else {
          const res = await createMitra({
            satuan_kerja_kode: formData.satuan_kerja_kode,
            nama,
            nik_nip: nipBaru || null,
            jabatan: jabatan || null,
            status: true,
          });
          const created = res?.data;
          if (created) {
            setMitraOptions((prev) => [
              { ...created, _optValue: String(created.id ?? created.nik_nip ?? created.nama), nama: created.nama, nik_nip: created.nik_nip || '' },
              ...prev,
            ]);
          }
        }
      } catch (err) {
        showAlert.error(formatErrorMessage(err, 'Gagal menyimpan peserta ke Master Data.'));
        setSavingRow(false);
        return;
      } finally {
        setSavingRow(false);
      }
    }

    const row = { kategori, nip_baru: nipBaru, nama, jabatan, satker };
    if (mode === STEP2_MODES.ADD) {
      persistPeserta([...pesertaList, { ...row, _id: Date.now() + pesertaList.length + 1 }]);
    } else {
      persistPeserta(pesertaList.map((r) => (r._id === editingId ? { ...r, ...row } : r)));
    }
    closeModal();
  };

  const handleDeleteRow = (row) => {
    showAlert.confirm('Hapus Peserta', `Apakah Anda yakin menghapus "${row.nama}" dari daftar peserta?`).then((res) => {
      if (!res.isConfirmed) return;
      persistPeserta(pesertaList.filter((r) => r._id !== row._id));
    }).catch(() => {});
  };

  const downloadTemplate = async () => {
    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Peserta Rapat');
      worksheet.columns = [
        { header: 'Nama', key: 'nama', width: 30 },
        { header: 'NIP / NIK', key: 'nip_nik', width: 25, style: { numFmt: '@' } },
        { header: 'Jabatan', key: 'jabatan', width: 30 },
        { header: 'Satuan Kerja / Instansi', key: 'satker', width: 35 },
        { header: 'Kategori (bps / stakeholder / non_bps)', key: 'kategori', width: 32 },
      ];
      worksheet.addRow({
        nama: 'Budi Andalan',
        nip_nik: '198510102010011000',
        jabatan: 'Statistisi Ahli Pertama',
        satker: 'BPS Provinsi Lampung',
        kategori: 'bps',
      });
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'template-peserta-rapat.xlsx';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Gagal mengunduh template Excel:', err);
      showAlert.error('Gagal mengunduh template Excel');
    }
  };

  const onImportFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      const arrayBuffer = await f.arrayBuffer();
      await workbook.xlsx.load(arrayBuffer);
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet || worksheet.rowCount <= 1) {
        showAlert.warning('File Excel kosong atau tidak valid.');
        return;
      }
      const imported = [];
      worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          const nama = String(row.getCell(1).text || row.getCell(1).value || '').trim();
          if (!nama) return;
          const nik = String(row.getCell(2).text || row.getCell(2).value || '').trim();
          const jabatan = String(row.getCell(3).text || row.getCell(3).value || '').trim();
          const satker = String(row.getCell(4).text || row.getCell(4).value || '').trim();
          const kat = normalizeKategori(row.getCell(5).text || row.getCell(5).value || '', nik);
          imported.push({ _id: Date.now() + imported.length, kategori: kat, nip_baru: nik, nama, jabatan, satker });
        }
      });
      if (imported.length === 0) {
        showAlert.warning('Tidak ada data peserta yang valid ditemukan di file Excel.');
        return;
      }
      persistPeserta([...pesertaList, ...imported]);
      showAlert.success(`${imported.length} peserta berhasil diimpor.`);
    } catch (err) {
      console.error('Gagal mengimpor file Excel:', err);
      showAlert.error('Gagal membaca file Excel. Pastikan format sesuai template.');
    }
  };

  return {
    pegawaiOptions,
    mitraOptions,
    stakeholderOptions,
    loadingPegawai,
    loadingMitra,
    loadingStakeholder,
    savingRow,
    pesertaList,
    modalOpen,
    mode,
    formRow,
    fileInputRef,
    openAddModal,
    openEditModal,
    closeModal,
    handleRowChange,
    handlePickNipBaru,
    handlePickMitra,
    handlePickStakeholder,
    handleSaveRow,
    handleDeleteRow,
    downloadTemplate,
    onImportFile,
  };
};
