import { PERAN } from '../../constants/bmnDemo.js';
import { getData, ubahData } from './bmnDemoStore.js';
import { BmnError, jalankan } from './bmnResponse.js';
import { cariAtauGagal, gantiKondisiAdmin, skDraftBarang, tiketAktif, wajibPeran } from './bmnHelper.js';

/** Data ringkas semua barang untuk dibandingkan dengan file import kondisi. */
export const getKondisiSekarang = () =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    const data = getData();
    return data.barangs.map((b) => ({
      id: b.id,
      kunci: `${b.kode_barang}.${b.nup}`,
      nama_barang: b.nama_barang,
      kondisi: b.kondisi,
      terkunci: b.terkunci,
      ada_tiket: Boolean(tiketAktif(data, b.id)),
      draft_sk: Boolean(skDraftBarang(data, b.id)),
    }));
  });

/**
 * Menerapkan hasil import. Hanya kolom kondisi yang berubah; pemegang dan lokasi tetap.
 *
 * @param {Array<{id: number, kondisi: string}>} perubahan
 */
export const terapkanKondisi = (perubahan) =>
  jalankan(() => {
    wajibPeran(PERAN.ADMIN_BMN);
    if (perubahan.length === 0) throw new BmnError('Pilih minimal satu barang.');
    return ubahData((data) => {
      perubahan.forEach(({ id, kondisi }) => {
        const barang = cariAtauGagal(data.barangs, id, 'Barang');
        if (barang.terkunci) throw new BmnError(`${barang.nama_barang} (NUP ${barang.nup}) sudah dihapuskan dan terkunci.`);
        gantiKondisiAdmin(data, barang, kondisi, {
          metode_pencatatan: 'import',
          catatan: 'Kondisi disinkronkan dari file Excel.',
        });
      });
      return perubahan.length;
    });
  }, `Kondisi ${perubahan.length} barang berhasil diperbarui.`);
