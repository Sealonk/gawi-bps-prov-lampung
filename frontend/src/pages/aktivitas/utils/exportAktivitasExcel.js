import ExcelJS from 'exceljs';
import { getAktivitas } from '../../../services/aktivitasService';
import { tipeLabel } from '../../../components/aktivitas/AktivitasList';

/**
 * Mengekspor daftar aktivitas pegawai sesuai filter aktif ke file Excel (.xlsx).
 */
export const exportAktivitasToExcel = async (filters) => {
    const res = await getAktivitas({
        ...filters,
        page: 1,
        per_page: 1000,
        search: filters.search || undefined,
        satuan_kerja_kode: filters.satuan_kerja_kode || undefined,
        status_aktivitas:
            filters.status_aktivitas && filters.status_aktivitas !== 'all' ? filters.status_aktivitas : undefined,
    });

    const rows = res?.data?.data || [];
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Aktivitas Pegawai');

    sheet.columns = [
        { header: 'No', key: 'no', width: 6 },
        { header: 'NIP', key: 'nip', width: 22 },
        { header: 'Nama Pegawai', key: 'nama', width: 28 },
        { header: 'Jabatan', key: 'jabatan', width: 30 },
        { header: 'Satuan Kerja', key: 'satker', width: 28 },
        { header: 'Tanggal', key: 'tanggal', width: 22 },
        { header: 'Jenis', key: 'jenis', width: 22 },
        { header: 'Judul Kegiatan', key: 'judul', width: 42 },
        { header: 'Lokasi', key: 'lokasi', width: 24 },
        { header: 'Keterangan', key: 'keterangan', width: 28 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F766E' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

    let no = 1;
    rows.forEach((pegawai) => {
        const satkerLabel = pegawai.satuan_kerja
            ? `${pegawai.satuan_kerja.kode} - ${pegawai.satuan_kerja.nama}`
            : pegawai.satuan_kerja_kode || '-';
        const list = Array.isArray(pegawai.aktivitas) ? pegawai.aktivitas : [];

        if (list.length === 0) {
            sheet.addRow({
                no: no++,
                nip: pegawai.nip_baru || '-',
                nama: pegawai.nama || '-',
                jabatan: pegawai.jabatan || '-',
                satker: satkerLabel,
                tanggal: `${filters.from} s/d ${filters.to}`,
                jenis: '-',
                judul: 'Tidak ada aktivitas',
                lokasi: '-',
                keterangan: '-',
            });
            return;
        }

        list.forEach((act) => {
            const tgl =
                act.tanggal_mulai && act.tanggal_selesai && act.tanggal_mulai !== act.tanggal_selesai
                    ? `${act.tanggal_mulai} s/d ${act.tanggal_selesai}`
                    : act.tanggal_mulai || '-';
            sheet.addRow({
                no: no++,
                nip: pegawai.nip_baru || '-',
                nama: pegawai.nama || '-',
                jabatan: pegawai.jabatan || '-',
                satker: satkerLabel,
                tanggal: tgl,
                jenis: tipeLabel(act) || act.label || act.jenis || '-',
                judul: act.judul || '-',
                lokasi: act.lokasi || '-',
                keterangan: act.keterangan || '-',
            });
        });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Aktivitas_Pegawai_${filters.from}_sd_${filters.to}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    return rows.length;
};
