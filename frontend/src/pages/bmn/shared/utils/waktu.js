import { formatTanggalIndo, toIsoDate } from '../../../../lib/dateUtils.js';

/** Tanggal menurut waktu setempat. Waktu ISO disimpan dalam UTC, sehingga tanggalnya bisa berbeda. */
export const tanggalSetempat = (iso) => formatTanggalIndo(toIsoDate(new Date(iso)));

/** Tanggal dan jam, untuk jejak audit. */
export const tanggalJam = (iso) =>
  `${tanggalSetempat(iso)}, ${new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
