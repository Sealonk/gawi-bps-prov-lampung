/**
 * Server memberi nama kesalahan `barangs.0.nup` karena barang dikirim dalam daftar.
 * Untuk satu form, awalannya dibuang dan pesan pertama setiap isian yang dipakai.
 */
export const galatPerField = (errors) => {
  const hasil = {};
  Object.entries(errors).forEach(([kunci, pesan]) => {
    const field = kunci.replace(/^barangs\.\d+\./, '');
    hasil[field] ??= pesan;
  });
  return hasil;
};

export const galatSoftware = (errors) =>
  Object.entries(errors).find(([kunci]) => kunci.startsWith('software'))?.[1];
