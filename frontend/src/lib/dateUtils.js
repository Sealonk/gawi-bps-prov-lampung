// Helper to parse date string YYYY-MM-DD to local Date object
export const parseLocalDate = (dateVal) => {
  if (!dateVal) return null;
  if (dateVal instanceof Date) {
    return new Date(dateVal.getFullYear(), dateVal.getMonth(), dateVal.getDate());
  }

  if (typeof dateVal === 'string') {
    const raw = dateVal.trim();

    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) {
      const year = parseInt(m[1], 10);
      const month = parseInt(m[2], 10) - 1;
      const day = parseInt(m[3], 10);
      return new Date(year, month, day);
    }

    const parsed = new Date(raw);
    if (!isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }

  const parsed = new Date(dateVal);
  if (!isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }

  return null;
};

export const formatDateRange = (startDate, endDate) => {
  if (!startDate) return '-';

  const start = parseLocalDate(startDate);
  const end = endDate ? parseLocalDate(endDate) : start;

  if (!start || isNaN(start.getTime())) return '-';

  const formatDateParts = (d) => {
    return {
      day: d.getDate(),
      month: d.toLocaleString('id-ID', { month: 'long' }),
      year: d.getFullYear()
    };
  };

  const s = formatDateParts(start);
  const e = formatDateParts(end || start);

  // Helper to compare dates
  const isSameDay = s.day === e.day && s.month === e.month && s.year === e.year;
  const isSameMonth = s.month === e.month && s.year === e.year;
  const isSameYear = s.year === e.year;

  if (isSameDay) {
    return `${s.day} ${s.month} ${s.year}`;
  }

  if (isSameMonth) {
    return `${s.day}-${e.day} ${s.month} ${s.year}`;
  }

  if (isSameYear) {
    return `${s.day} ${s.month} - ${e.day} ${e.month} ${e.year}`;
  }

  return `${s.day} ${s.month} ${s.year} - ${e.day} ${e.month} ${e.year}`;
};

export const formatTime = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Jakarta',
  });
};

export const formatTimeAgo = (date) => {
  if (!date) return '-';
  const now = new Date();
  const past = new Date(date);
  const diffInSeconds = Math.floor((now - past) / 1000);

  if (diffInSeconds < 60) {
    return 'baru saja';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} menit yang lalu`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} jam yang lalu`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} hari yang lalu`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} bulan yang lalu`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears} tahun yang lalu`;
};

export const formatCurrencyID = (value, withPrefix = false) => {
  if (value === null || value === undefined || isNaN(value)) return '0';
  const number = Number(value);
  const formatted = number.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
  return withPrefix ? `Rp ${formatted}` : formatted;
};

export const normalizeYearOptions = (value, fallbackYears = [String(new Date().getFullYear())]) => {
  const fallback = Array.isArray(fallbackYears) && fallbackYears.length > 0
    ? fallbackYears.map(String)
    : [String(new Date().getFullYear())];

  const pushYear = (acc, year) => {
    const y = String(year || '').trim();
    if (!/^\d{4}$/.test(y)) return acc;
    if (!acc.includes(y)) acc.push(y);
    return acc;
  };

  const buildFromRange = (from, to) => {
    const start = Number(from);
    const end = Number(to);
    if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    const acc = [];
    for (let y = lo; y <= hi; y += 1) pushYear(acc, y);
    return acc;
  };

  const build = (raw) => {
    if (Array.isArray(raw)) {
      const acc = [];
      raw.forEach((v) => pushYear(acc, v));
      return acc;
    }

    if (typeof raw === 'string') {
      const s = raw.trim();
      if (!s) return [];

      try {
        const parsed = JSON.parse(s);
        return build(parsed);
      } catch {
      }

      const range = s.match(/^(\d{4})\s*-\s*(\d{4})$/);
      if (range) {
        return buildFromRange(range[1], range[2]) || [];
      }

      const acc = [];
      s.split(/[,\s]+/).filter(Boolean).forEach((v) => pushYear(acc, v));
      return acc;
    }

    if (typeof raw === 'number') {
      return /^\d{4}$/.test(String(raw)) ? [String(raw)] : [];
    }

    if (raw && typeof raw === 'object' && Array.isArray(raw.value)) {
      return build(raw.value);
    }

    return [];
  };

  const result = build(value);
  if (!result || result.length === 0) return fallback.slice().sort();
  return result.slice().sort();
};

/**
 * Mengubah objek Date lokal menjadi string ISO YYYY-MM-DD.
 */
export const toIsoDate = (date = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * Menambah atau mengurangi hari pada string tanggal ISO YYYY-MM-DD.
 */
export const addDaysIso = (isoDate, days) => {
  const date = parseLocalDate(isoDate);
  if (!date) return toIsoDate();
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

/**
 * Memeriksa apakah string merupakan tanggal ISO YYYY-MM-DD yang valid.
 */
export const isValidIsoDate = (str) =>
  /^\d{4}-\d{2}-\d{2}$/.test(str || '') && !Number.isNaN(new Date(`${str}T00:00:00`).getTime());

/**
 * Format tanggal lokal Indonesia dengan opsi Intl.DateTimeFormat (WIB).
 */
export const formatTanggalIndo = (isoDate, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  const date = parseLocalDate(isoDate);
  if (!date) return '';
  return date.toLocaleDateString('id-ID', options);
};
