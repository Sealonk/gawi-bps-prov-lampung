/**
 * Konfigurasi animasi transisi dialog pesan (alert/konfirmasi) GAWI.
 * Preferensi disimpan di localStorage perangkat pengguna.
 */

export const ALERT_TRANSITION_STORAGE_KEY = 'gawi_alert_transition';
export const DEFAULT_ALERT_TRANSITION = 'bottom-up';

export const ALERT_TRANSITION_OPTIONS = [
  {
    id: 'bottom-up',
    name: 'Bottom-Up',
    description: 'Muncul dari bawah ke tengah layar (standar GAWI).',
    inClass: 'gawi-alert-in-bottom-up',
    outClass: 'gawi-alert-out-bottom-up',
  },
  {
    id: 'top-down',
    name: 'Top-Down',
    description: 'Turun halus dari bagian atas ke tengah layar.',
    inClass: 'gawi-alert-in-top-down',
    outClass: 'gawi-alert-out-top-down',
  },
  {
    id: 'fade',
    name: 'Fade Halus',
    description: 'Muncul dan menghilang secara transparan tanpa geseran.',
    inClass: 'gawi-alert-in-fade',
    outClass: 'gawi-alert-out-fade',
  },
  {
    id: 'slide-right',
    name: 'Slide Samping',
    description: 'Bergeser masuk dari sisi kanan menuju tengah layar.',
    inClass: 'gawi-alert-in-slide-right',
    outClass: 'gawi-alert-out-slide-right',
  },
  {
    id: 'zoom',
    name: 'Zoom Tengah',
    description: 'Membesar lembut dari titik tengah layar.',
    inClass: 'gawi-alert-in-zoom',
    outClass: 'gawi-alert-out-zoom',
  },
];

/**
 * Mengambil jenis transisi pesan aktif dari localStorage.
 *
 * @returns {string} ID transisi yang valid
 */
export const getAlertTransition = () => {
  try {
    const saved = localStorage.getItem(ALERT_TRANSITION_STORAGE_KEY);
    if (saved && ALERT_TRANSITION_OPTIONS.some((opt) => opt.id === saved)) {
      return saved;
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return DEFAULT_ALERT_TRANSITION;
};

/**
 * Menyimpan pilihan transisi pesan ke localStorage.
 *
 * @param {string} transitionId - ID transisi yang dipilih
 * @returns {string} ID transisi yang tersimpan
 */
export const saveAlertTransition = (transitionId) => {
  const valid = ALERT_TRANSITION_OPTIONS.some((opt) => opt.id === transitionId)
    ? transitionId
    : DEFAULT_ALERT_TRANSITION;
  try {
    localStorage.setItem(ALERT_TRANSITION_STORAGE_KEY, valid);
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return valid;
};

/**
 * Menghasilkan konfigurasi showClass & hideClass SweetAlert2 sesuai preferensi aktif.
 *
 * @returns {{ showClass: { popup: string }, hideClass: { popup: string } }}
 */
export const getAlertSwalAnimation = () => {
  const currentId = getAlertTransition();
  const option =
    ALERT_TRANSITION_OPTIONS.find((opt) => opt.id === currentId) ||
    ALERT_TRANSITION_OPTIONS[0];

  return {
    showClass: { popup: option.inClass },
    hideClass: { popup: option.outClass },
  };
};
