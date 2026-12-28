import { JENIS, KONDISI_BARANG, KONDISI_KEMBALI, PERAN, POSISI, punyaIzin } from '../../constants/bmnDemo.js';
import { toIsoDate } from '../../lib/dateUtils.js';
import { getData, getPeran, getProfil, ubahData } from './bmnDemoStore.js';
import { BmnError, cocokTeks, idBerikut, jalankan, paginate } from './bmnResponse.js';
import { alasanDitolak, cariAtauGagal, kirimNotifikasi, lengkapiPengajuan, PENERIMA_AWAL, susunLampiran, tambahRiwayat, ubahKondisi } from './bmnHelper.js';

const milikSendiri = (p) => p.pemohon_nip_baru === getProfil().nip || p.dibuat_oleh_nip === getProfil().nip;

/** Kelompok tab pada daftar pengajuan. */
export const kelompokPengajuan = (p) => {
  if (p.status === 'draf' || p.status === 'ditolak') return p.status;
  if (p.posisi === POSISI.DIPINJAM || p.posisi === POSISI.SELESAI) return p.posisi;
  return 'proses';
};

const terlihat = (data) =>
  data.pengajuans.filter((p) => {
    // Draft hanya terlihat oleh pembuatnya
    if (p.status === 'draf') return milikSendiri(p);
    return punyaIzin(getPeran(), 'lihat_semua') || milikSendiri(p);
  });

export const getPengajuans = ({ search, jenis, kelompok, ...params } = {}) =>
  jalankan(() => {
    const data = getData();
    const dasar = terlihat(data)
      .map((p) => lengkapiPengajuan(data, p))
      .filter((p) => (!jenis || p.jenis_pengajuan === jenis) && cocokTeks(search, p.nomor_pengajuan, p.nama_barang, p.pemohon_nama));
    const jumlah = { semua: dasar.length, draf: 0, proses: 0, dipinjam: 0, selesai: 0, ditolak: 0 };
    dasar.forEach((p) => { jumlah[kelompokPengajuan(p)] += 1; });
    const hasil = dasar
      .filter((p) => !kelompok || kelompok === 'semua' || kelompokPengajuan(p) === kelompok)
      .sort((a, b) => b.id - a.id);
    return { ...paginate(hasil, params), jumlah };
  });

export const getPengajuan = (id) =>
  jalankan(() => {
    const data = getData();
    return lengkapiPengajuan(data, cariAtauGagal(data.pengajuans, id, 'Pengajuan'));
  });

/** Draft hanya dapat dilanjutkan oleh pembuatnya. */
export const getDraft = (id) =>
  jalankan(() => {
    const draft = cariAtauGagal(getData().pengajuans, id, 'Draft');
    if (draft.status !== 'draf') throw new BmnError('Pengajuan ini sudah dikirim.');
    if (!milikSendiri(draft)) throw new BmnError('Draft ini milik pegawai lain.', {}, 403);
    return draft;
  });

const susunNomor = (id) => {
  const [tahun, bulan] = toIsoDate().split('-');
  return `BMN/${tahun}/${bulan}/${String(id).padStart(4, '0')}`;
};

/** Perkiraan nomor untuk formulir baru; nomor final ditetapkan saat draft pertama tersimpan. */
export const nomorBerikutnya = () => susunNomor(idBerikut(getData().pengajuans));

const FIELD_FORM = [
  'jenis_pengajuan', 'daftar_barang_ids', 'pemohon_nama', 'pemohon_nip_baru', 'keperluan', 'file_lampiran',
  'kondisi_kembali', 'target_pemegang_nama', 'target_pemegang_nip', 'target_lokasi', 'nama_barang', 'kategori',
  'merk_tipe', 'jumlah', 'foto_barang', 'foto_nup',
];

const tulisDraft = (data, id, form) => {
  let draft = id ? cariAtauGagal(data.pengajuans, id, 'Draft') : null;
  if (draft && draft.status !== 'draf') throw new BmnError('Pengajuan sudah dikirim dan tidak dapat diubah.');
  if (!draft) {
    const idBaru = idBerikut(data.pengajuans);
    draft = {
      id: idBaru,
      nomor_pengajuan: susunNomor(idBaru),
      satuan_kerja_kode: '1800',
      status: 'draf',
      posisi: POSISI.DRAFT,
      dibuat_oleh_nip: form.dibuat_oleh_nip ?? getProfil().nip,
      rekomendasi_tim_ti: null,
      rekomendasi_ti_oleh: null,
      rekomendasi_ti_pada: null,
      rekanan_id: null,
      riwayat_rekanan: [],
      eksekutor: null,
      hasil: null,
      nota_perbaikan: null,
      kondisi_awal: null,
      barang_didaftarkan_ids: [],
      catatan_admin: null,
      bast_nomor: null,
      diajukan_pada: null,
      selesai_pada: null,
      riwayat_posisi: [],
      created_at: new Date().toISOString(),
    };
    data.pengajuans.push(draft);
  }
  FIELD_FORM.forEach((f) => { draft[f] = form[f] ?? null; });
  draft.daftar_barang_ids = form.daftar_barang_ids ?? [];
  draft.bmn_barang_id = draft.daftar_barang_ids[0] ?? null;
  draft.jumlah = draft.jenis_pengajuan === JENIS.PENGADAAN ? Number(form.jumlah) || 1 : draft.daftar_barang_ids.length;
  draft.tanggal_mulai = toIsoDate();
  draft.tanggal_selesai = null;
  // Tidak ada data barang manual selain untuk usulan pengadaan
  if (draft.jenis_pengajuan !== JENIS.PENGADAAN) {
    ['nama_barang', 'kategori', 'merk_tipe'].forEach((f) => { draft[f] = null; });
  }
  if (draft.jenis_pengajuan !== JENIS.PEMELIHARAAN) {
    draft.foto_barang = null;
    draft.foto_nup = null;
  }
  return draft;
};

export const simpanDraft = (id, form) =>
  jalankan(() => ubahData((data) => tulisDraft(data, id, form)), 'Draft tersimpan.');

export const hapusDraft = (id) =>
  jalankan(
    () =>
      ubahData((data) => {
        const draft = cariAtauGagal(data.pengajuans, id, 'Draft');
        if (draft.status !== 'draf') throw new BmnError('Hanya draft yang dapat dihapus.');
        data.pengajuans = data.pengajuans.filter((p) => p !== draft);
        return null;
      }),
    'Draft berhasil dihapus.'
  );

const periksaPengembalian = (data, draft) => {
  const semuaDipinjam = draft.daftar_barang_ids.every((id) =>
    data.pengajuans.some(
      (p) =>
        p.posisi === POSISI.DIPINJAM && p.pemohon_nip_baru === draft.pemohon_nip_baru &&
        p.daftar_barang_ids.includes(id) && !(p.dikembalikan_ids ?? []).includes(id)
    )
  );
  if (!semuaDipinjam) throw new BmnError('Ada barang yang bukan pinjaman aktif pemohon.');
  const sudahDiajukan = data.pengajuans.some(
    (p) =>
      p.jenis_pengajuan === JENIS.PENGEMBALIAN && p.posisi === POSISI.ADMIN_BMN &&
      p.daftar_barang_ids.some((id) => draft.daftar_barang_ids.includes(id))
  );
  if (sudahDiajukan) throw new BmnError('Pengembalian barang ini sudah diajukan dan menunggu Admin BMN.');
};

const periksaBarang = (data, draft) => {
  if (draft.jenis_pengajuan === JENIS.PENGADAAN) return;
  if (draft.daftar_barang_ids.length === 0) throw new BmnError('Pilih minimal satu barang.');
  if (draft.jenis_pengajuan === JENIS.PENGEMBALIAN) {
    periksaPengembalian(data, draft);
    if (draft.daftar_barang_ids.some((id) => !KONDISI_KEMBALI.includes(draft.kondisi_kembali?.[id]))) {
      throw new BmnError('Isi kondisi fisik setiap barang yang dikembalikan.');
    }
    return;
  }
  if (draft.jenis_pengajuan === JENIS.PEMELIHARAAN && !(draft.foto_barang && draft.foto_nup)) {
    throw new BmnError('Foto barang dan foto stiker NUP wajib diunggah untuk perbaikan.');
  }
  draft.daftar_barang_ids.forEach((id) => {
    const barang = cariAtauGagal(data.barangs, id, 'Barang');
    const alasan = alasanDitolak(data, barang, draft.jenis_pengajuan);
    if (alasan) throw new BmnError(`${barang.nama_barang} (NUP ${barang.nup}): ${alasan}`);
  });
};

/** Perbaikan barang TIK diperiksa Admin TI lebih dulu; selain itu langsung ke Admin BMN. */
const posisiAwal = (data, draft) => {
  const barang = data.barangs.find((b) => b.id === draft.bmn_barang_id);
  return draft.jenis_pengajuan === JENIS.PEMELIHARAAN && barang?.kategori === 'tik'
    ? POSISI.ADMIN_TI
    : POSISI.ADMIN_BMN;
};

/**
 * Barang Baik yang dilaporkan rusak langsung ditandai ada kendala; kondisi lain tidak berubah.
 * Laporan dan kedua fotonya selalu masuk histori barang.
 */
const tandaiKendala = (data, draft) => {
  if (draft.jenis_pengajuan !== JENIS.PEMELIHARAAN) return;
  const barang = cariAtauGagal(data.barangs, draft.bmn_barang_id, 'Barang');
  draft.kondisi_awal = barang.kondisi;
  const riwayat = {
    jenis_aktivitas: 'pemeliharaan',
    catatan: `Perbaikan diajukan ${draft.pemohon_nama}: ${draft.keperluan} (${draft.nomor_pengajuan})`,
    lampiran: susunLampiran(['Foto barang / kerusakan', draft.foto_barang], ['Foto stiker NUP', draft.foto_nup]),
  };
  if (barang.kondisi === KONDISI_BARANG.BAIK) ubahKondisi(barang, KONDISI_BARANG.KENDALA, riwayat);
  else tambahRiwayat(barang, riwayat);
};

export const kirimPengajuan = (id, form) =>
  jalankan(
    () =>
      ubahData((data) => {
        const draft = tulisDraft(data, id, form);
        periksaBarang(data, draft);
        tandaiKendala(data, draft);
        const sekarang = new Date().toISOString();
        draft.posisi = posisiAwal(data, draft);
        draft.status = 'menunggu_persetujuan';
        draft.diajukan_pada = sekarang;
        draft.riwayat_posisi = [{ posisi: draft.posisi, pada: sekarang, oleh: draft.pemohon_nama, catatan: 'Pengajuan dikirim.' }];
        const lengkap = lengkapiPengajuan(data, draft);
        kirimNotifikasi(
          data,
          PENERIMA_AWAL[draft.posisi] ?? PERAN.ADMIN_BMN,
          'Pengajuan BMN baru',
          `${draft.pemohon_nama}: ${lengkap.nama_barang} (${draft.nomor_pengajuan}).`,
          `/bmn/tindak-lanjut/${draft.id}`
        );
        return lengkap;
      }),
    'Pengajuan berhasil dikirim.'
  );

/** Barang yang sedang dipinjam seorang pegawai dan belum dikembalikan. */
export const getPinjamanAktif = (nip) =>
  jalankan(() => {
    const data = getData();
    return data.pengajuans
      .filter((p) => p.posisi === POSISI.DIPINJAM && p.pemohon_nip_baru === nip)
      .flatMap((p) =>
        p.daftar_barang_ids
          .filter((id) => !(p.dikembalikan_ids ?? []).includes(id))
          .map((id) => ({ ...data.barangs.find((b) => b.id === id), nomor_pinjaman: p.nomor_pengajuan, dipinjam_sejak: p.tanggal_mulai }))
      );
  });
