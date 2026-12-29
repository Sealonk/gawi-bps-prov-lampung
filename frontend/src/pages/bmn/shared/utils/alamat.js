/** Alamat lengkap halaman aplikasi untuk isi QR, termasuk bila aplikasi dipasang di subfolder. */
export const alamatAplikasi = (jalur) => `${window.location.origin}${import.meta.env.BASE_URL}${jalur}`;
