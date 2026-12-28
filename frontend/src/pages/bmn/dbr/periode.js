import { formatTanggalIndo } from '../../../lib/dateUtils';

/** "2026-06" menjadi "Juni 2026". */
export const labelPeriode = (periode) => formatTanggalIndo(`${periode}-01`, { month: 'long', year: 'numeric' });
