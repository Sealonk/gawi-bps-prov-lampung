/**
 * Konstanta konfigurasi untuk Monitoring Arsip Dokumen
 */
export const JENIS_LABELS = {
  'surat-masuk': 'Surat Masuk',
  'surat-keluar': 'Surat Keluar',
  'sertifikat': 'Sertifikat',
  'penghargaan': 'Penghargaan',
  'laporan': 'Laporan',
  'nota-dinas': 'Nota Dinas',
  'memo': 'Memo',
  'sop': 'SOP',
  'koperasi': 'Koperasi',
  'dwp': 'DWP',
  'fp-bos': 'FP BOS',
};

export const STATUS_STYLES = {
  draft: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  proses: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  approved: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  final: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-400',
};

export const STATUS_LABELS = {
  draft: 'Draft',
  proses: 'Proses',
  approved: 'Approved',
  final: 'Final',
  rejected: 'Rejected',
};

export const JENIS_COLORS = [
  '#3b82f6', // Surat Masuk - Blue
  '#10b981', // Surat Keluar - Emerald
  '#8b5cf6', // Sertifikat - Violet
  '#f59e0b', // Penghargaan - Amber
  '#ef4444', // Laporan - Red
  '#06b6d4', // Nota Dinas - Cyan
  '#ec4899', // Memo - Pink
  '#6366f1', // SOP - Indigo
  '#14b8a6', // Koperasi - Teal
  '#f97316', // DWP - Orange
  '#84cc16', // FP BOS - Lime
];

export const MONTHS = [
  { value: '', label: 'Semua Bulan' },
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

export const HEATMAP_COLOR_THEMES = {
  blue: {
    stroke: '#1e40af',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#bfdbfe', name: 'Sedikit' },
      { from: 3, to: 4, color: '#60a5fa', name: 'Sedang' },
      { from: 5, to: 10, color: '#2563eb', name: 'Banyak' },
      { from: 11, to: 1000, color: '#1d4ed8', name: 'Sangat Banyak' },
    ]
  },
  emerald: {
    stroke: '#065f46',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#a7f3d0', name: 'Sedikit' },
      { from: 3, to: 4, color: '#34d399', name: 'Sedang' },
      { from: 5, to: 10, color: '#059669', name: 'Banyak' },
      { from: 11, to: 1000, color: '#047857', name: 'Sangat Banyak' },
    ]
  },
  indigo: {
    stroke: '#312e81',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#c7d2fe', name: 'Sedikit' },
      { from: 3, to: 4, color: '#818cf8', name: 'Sedang' },
      { from: 5, to: 10, color: '#4f46e5', name: 'Banyak' },
      { from: 11, to: 1000, color: '#3730a3', name: 'Sangat Banyak' },
    ]
  },
  violet: {
    stroke: '#4c1d95',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#ddd6fe', name: 'Sedikit' },
      { from: 3, to: 4, color: '#a78bfa', name: 'Sedang' },
      { from: 5, to: 10, color: '#7c3aed', name: 'Banyak' },
      { from: 11, to: 1000, color: '#6d28d9', name: 'Sangat Banyak' },
    ]
  },
  teal: {
    stroke: '#115e59',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#99f6e4', name: 'Sedikit' },
      { from: 3, to: 4, color: '#2dd4bf', name: 'Sedang' },
      { from: 5, to: 10, color: '#0d9488', name: 'Banyak' },
      { from: 11, to: 1000, color: '#0f766e', name: 'Sangat Banyak' },
    ]
  },
  rose: {
    stroke: '#9f1239',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#fecdd3', name: 'Sedikit' },
      { from: 3, to: 4, color: '#fb7185', name: 'Sedang' },
      { from: 5, to: 10, color: '#e11d48', name: 'Banyak' },
      { from: 11, to: 1000, color: '#be123c', name: 'Sangat Banyak' },
    ]
  },
  cyan: {
    stroke: '#075985',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#bae6fd', name: 'Sedikit' },
      { from: 3, to: 4, color: '#38bdf8', name: 'Sedang' },
      { from: 5, to: 10, color: '#0284c7', name: 'Banyak' },
      { from: 11, to: 1000, color: '#0369a1', name: 'Sangat Banyak' },
    ]
  },
  orange: {
    stroke: '#9a3412',
    emptyLight: '#f8fafc',
    emptyDark: '#1e293b',
    ranges: [
      { from: 1, to: 2, color: '#fed7aa', name: 'Sedikit' },
      { from: 3, to: 4, color: '#fb923c', name: 'Sedang' },
      { from: 5, to: 10, color: '#ea580c', name: 'Banyak' },
      { from: 11, to: 1000, color: '#c2410c', name: 'Sangat Banyak' },
    ]
  }
};
