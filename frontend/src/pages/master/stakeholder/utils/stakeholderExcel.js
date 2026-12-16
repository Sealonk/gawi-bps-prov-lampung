/**
 * Utilitas pembuatan template Excel dan validasi berkas impor untuk Master Stakeholder.
 */

const TEMPLATE_COLUMNS = [
  { header: 'Nama Lengkap', key: 'nama', width: 28 },
  { header: 'Nama dengan Gelar', key: 'nama_gelar', width: 32 },
  { header: 'NIP', key: 'nip', width: 22, style: { numFmt: '@' } },
  { header: 'Jenis Kelamin (L/P)', key: 'jenis_kelamin', width: 20 },
  { header: 'Nama Instansi', key: 'nama_instansi', width: 38 },
  { header: 'Tingkat Daerah', key: 'tingkat_daerah', width: 24 },
  { header: 'Jabatan', key: 'jabatan', width: 28 },
  { header: 'Golongan / Pangkat', key: 'golongan_pangkat', width: 26 },
  { header: 'Nomor HP / WhatsApp', key: 'nomor_hp', width: 22, style: { numFmt: '@' } },
  { header: 'Email', key: 'email', width: 28 },
  { header: 'Status (Aktif/Tidak Aktif)', key: 'status', width: 24 },
  { header: 'Keterangan', key: 'keterangan', width: 30 },
];

/**
 * Unduh file template Excel (.xlsx) untuk impor Master Stakeholder & Relasi Daerah.
 */
export const downloadStakeholderTemplate = async () => {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'GAWI BPS Provinsi Lampung';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Template Stakeholder');
  sheet.columns = TEMPLATE_COLUMNS;

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1D4ED8' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  // Tambah 1 baris kosong berformat teks agar pengguna mudah mulai mengisi
  sheet.addRow({
    nama: '',
    nama_gelar: '',
    nip: '',
    jenis_kelamin: '',
    nama_instansi: '',
    tingkat_daerah: '',
    jabatan: '',
    golongan_pangkat: '',
    nomor_hp: '',
    email: '',
    status: '',
    keterangan: '',
  });
  sheet.views = [{ state: 'frozen', ySplit: 1 }];

  // Sheet kedua: Petunjuk Pengisian (otomatis diabaikan saat proses impor backend)
  const guide = workbook.addWorksheet('Petunjuk Pengisian');
  guide.columns = [
    { header: 'Kolom', key: 'kolom', width: 28 },
    { header: 'Wajib', key: 'wajib', width: 12 },
    { header: 'Keterangan / Pilihan Valid', key: 'ket', width: 58 },
    { header: 'Contoh', key: 'contoh', width: 34 },
  ];
  guide.getRow(1).font = { bold: true };
  guide.addRows([
    { kolom: 'Nama Lengkap', wajib: 'Wajib', ket: 'Nama lengkap tanpa gelar', contoh: 'Budi Santoso' },
    { kolom: 'Nama dengan Gelar', wajib: 'Opsional', ket: 'Nama lengkap beserta gelar akademik/profesi', contoh: 'Dr. Budi Santoso, M.Si.' },
    { kolom: 'NIP', wajib: 'Opsional', ket: 'Nomor Induk Pegawai ASN (digunakan sebagai kunci update jika sudah ada)', contoh: '197805122005011001' },
    { kolom: 'Jenis Kelamin (L/P)', wajib: 'Opsional', ket: 'Isi L atau P (default: L)', contoh: 'L' },
    { kolom: 'Nama Instansi', wajib: 'Wajib', ket: 'Nama dinas / badan / instansi / universitas', contoh: 'Dinas Kominfotik Provinsi Lampung' },
    {
      kolom: 'Tingkat Daerah',
      wajib: 'Opsional',
      ket: 'Pilihan: pemprov, pemkab_pemkot, instansi_vertikal_lain, akademisi, lainnya (default: pemprov)',
      contoh: 'pemprov',
    },
    { kolom: 'Jabatan', wajib: 'Opsional', ket: 'Jabatan struktural / fungsional', contoh: 'Kepala Dinas' },
    { kolom: 'Golongan / Pangkat', wajib: 'Opsional', ket: 'Pangkat dan golongan ruang', contoh: 'Pembina Utama Muda (IV/c)' },
    { kolom: 'Nomor HP / WhatsApp', wajib: 'Opsional', ket: 'Nomor WA/HP aktif (simpan sebagai teks)', contoh: '081234567890' },
    { kolom: 'Email', wajib: 'Opsional', ket: 'Alamat email valid', contoh: 'budi@lampungprov.go.id' },
    { kolom: 'Status (Aktif/Tidak Aktif)', wajib: 'Opsional', ket: 'Isi Aktif atau Tidak Aktif (default: Aktif)', contoh: 'Aktif' },
    { kolom: 'Keterangan', wajib: 'Opsional', ket: 'Catatan tambahan', contoh: 'PIC Data Sektoral' },
  ]);

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'template_stakeholder.xlsx');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/**
 * Validasi awal berkas Excel/CSV di sisi client sebelum dikirim ke server.
 */
export const validateStakeholderExcelFile = async (file) => {
  const allowedExtensions = ['.xlsx', '.xls', '.csv'];
  const fileName = String(file?.name || '').toLowerCase();
  const hasValidExt = allowedExtensions.some((ext) => fileName.endsWith(ext));

  if (!hasValidExt) {
    throw new Error('Format berkas tidak didukung. Harap unggah file Excel (.xlsx, .xls) atau CSV (.csv).');
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran berkas melebihi batas maksimal 5 MB.');
  }

  // Validasi struktur header & isi khusus untuk .xlsx
  if (!fileName.endsWith('.xlsx')) {
    return;
  }

  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const arrayBuffer = await file.arrayBuffer();
  await workbook.xlsx.load(arrayBuffer);

  const worksheet = workbook.getWorksheet(1);
  if (!worksheet) {
    throw new Error('Berkas Excel tidak memiliki worksheet.');
  }

  const headers = [];
  worksheet.getRow(1).eachCell((cell) => {
    headers.push(String(cell.value || '').trim().toLowerCase());
  });

  const hasNama = headers.some((h) => h === 'nama lengkap' || h === 'nama');
  const hasInstansi = headers.some((h) => h === 'nama instansi' || h === 'instansi' || h === 'nama dinas');

  if (!hasNama || !hasInstansi) {
    throw new Error('Header template tidak sesuai. Pastikan kolom "Nama Lengkap" dan "Nama Instansi" tersedia.');
  }

  if (worksheet.rowCount <= 1) {
    throw new Error('Berkas Excel kosong (belum ada baris data di bawah header).');
  }
};
