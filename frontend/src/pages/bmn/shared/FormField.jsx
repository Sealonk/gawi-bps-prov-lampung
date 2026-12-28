import React from 'react';

const KELAS_AREA =
  'w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-sm text-text-main dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary';

/** Label, penanda wajib, teks bantu, dan pesan kesalahan untuk satu isian. */
const FormField = ({ label, required, hint, error, htmlFor, children, className = '' }) => (
  <div className={className}>
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    {error && <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">{Array.isArray(error) ? error[0] : error}</p>}
  </div>
);

export const TextArea = ({ rows = 3, ...props }) => <textarea rows={rows} className={KELAS_AREA} {...props} />;

/** Pasangan label dan nilai untuk tampilan baca. */
export const Info = ({ label, children }) => (
  <div>
    <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
    <dd className="mt-0.5 text-sm font-medium text-gray-900 dark:text-white break-words">{children || '-'}</dd>
  </div>
);

export default FormField;
