/** Gambar contoh di `public/bmn-demo/foto/`, jadi tampil di semua perangkat tanpa diunggah. */
export const gambar = (nama) => ({
  nama: `${nama}.svg`,
  ukuran: 2048,
  tipe: 'image/svg+xml',
  url: `/bmn-demo/foto/${nama}.svg`,
});

/** Foto utama per id barang. Barang lain sengaja tanpa foto karena foto di Data Master opsional. */
const FOTO_BARANG = {
  1: 'laptop-thinkpad', 2: 'laptop-thinkpad', 3: 'laptop-latitude', 6: 'laptop-probook', 8: 'pc-veriton', 9: 'printer-epson',
  11: 'proyektor-epson', 13: 'kamera-sony', 15: 'ac-daikin', 17: 'mobil-avanza', 18: 'kursi-chitose', 20: 'meja-olympic',
  23: 'monitor-lg', 27: 'lemari-lion', 28: 'kursi-chitose', 31: 'monitor-lg', 34: 'kursi-chitose',
};
export const fotoBarang = (id) => (FOTO_BARANG[id] ? gambar(`barang-${FOTO_BARANG[id]}`) : null);

/** Dua foto wajib pada pengajuan perbaikan: kerusakan dan stiker NUP. */
export const fotoPerbaikan = (kerusakan, stiker) => ({
  foto_barang: gambar(`rusak-${kerusakan}`),
  foto_nup: gambar(`stiker-${stiker}`),
});
