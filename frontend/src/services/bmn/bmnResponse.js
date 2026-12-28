/**
 * Pembungkus respons agar bentuknya sama dengan API Laravel:
 * `{ status, message, data, errors }` dan paginator di dalam `data`.
 */
const JEDA_MS = 150;

const jeda = () => new Promise((resolve) => setTimeout(resolve, JEDA_MS));

/** Error yang meniru bentuk error axios (`error.response.data`). */
export class BmnError extends Error {
  constructor(message, errors = {}, status = 422) {
    super(message);
    this.name = 'BmnError';
    this.response = { status, data: { status: 'error', message, errors } };
  }
}

/**
 * Menjalankan pekerjaan sinkron dengan jeda singkat, lalu membungkus hasilnya.
 * `message` boleh berupa fungsi bila isinya bergantung pada hasil.
 */
export const jalankan = async (kerja, message = 'Berhasil') => {
  await jeda();
  const data = structuredClone(kerja());
  return { status: 'success', message: typeof message === 'function' ? message(data) : message, data };
};

export const paginate = (items, { page = 1, per_page = 10 } = {}) => {
  const lastPage = Math.max(1, Math.ceil(items.length / per_page));
  const current = Math.min(Math.max(1, page), lastPage);
  return {
    data: items.slice((current - 1) * per_page, current * per_page),
    current_page: current,
    last_page: lastPage,
    per_page,
    total: items.length,
  };
};

/** Pencarian teks sederhana tanpa membedakan huruf besar/kecil. */
export const cocokTeks = (search, ...nilai) => {
  const kata = String(search ?? '').trim().toLowerCase();
  return !kata || nilai.some((v) => String(v ?? '').toLowerCase().includes(kata));
};

export const idBerikut = (items) => items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
