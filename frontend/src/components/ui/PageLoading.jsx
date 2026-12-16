import React from 'react';
import { createPortal } from 'react-dom';

const LOADING_STYLE_KEY = 'gawi-loading-style';

export const LOADING_STYLE_OPTIONS = [
  { id: 'spinner', name: 'Lingkaran berputar' },
  { id: 'dots', name: 'Tiga titik' },
  { id: 'bar', name: 'Bar bergerak' },
  { id: 'dice', name: 'Dadu warna-warni berputar' },
];

export const getLoadingStyle = () => {
  const savedStyle = globalThis.localStorage?.getItem(LOADING_STYLE_KEY);
  return LOADING_STYLE_OPTIONS.find(({ id }) => id === savedStyle)?.id ?? 'spinner';
};

export const saveLoadingStyle = (style) => {
  globalThis.localStorage?.setItem(LOADING_STYLE_KEY, style);
  globalThis.dispatchEvent?.(new Event('gawi-loading-style-change'));
};

export const LoadingAnimation = ({ style }) => (
  <div aria-hidden="true" className="flex h-12 w-24 items-center justify-center">
    {style === 'dice' ? (
      <svg viewBox="0 0 40 40" className="size-12 motion-safe:animate-spin [animation-duration:1.8s]">
        <path d="M20 2 36 11 20 20 4 11Z" fill="#008ED6" />
        <path d="M4 11 20 20 20 38 4 29Z" fill="#65B32D" />
        <path d="M36 11 20 20 20 38 36 29Z" fill="#E4851A" />
        <g fill="white">
          <ellipse cx="20" cy="11" rx="2.4" ry="1.5" />
          <ellipse cx="9" cy="19" rx="1.5" ry="2" />
          <ellipse cx="15" cy="30" rx="1.5" ry="2" />
          <ellipse cx="31" cy="19" rx="1.5" ry="2" />
          <ellipse cx="28" cy="24.5" rx="1.5" ry="2" />
          <ellipse cx="25" cy="30" rx="1.5" ry="2" />
        </g>
      </svg>
    ) : style === 'dots' ? (
      <div className="flex items-center gap-2.5">
        <span className="size-3 rounded-full bg-[#008ED6] motion-safe:animate-bounce [animation-delay:-0.3s]" />
        <span className="size-3 rounded-full bg-[#65b32d] motion-safe:animate-bounce [animation-delay:-0.15s]" />
        <span className="size-3 rounded-full bg-[#E4851A] motion-safe:animate-bounce" />
      </div>
    ) : style === 'bar' ? (
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
        <div className="h-full w-1/3 rounded-full bg-[linear-gradient(90deg,#008ED6,#65B32D,#E4851A)] motion-safe:hidden" />
        <svg viewBox="0 0 96 8" className="absolute inset-0 h-full w-full motion-reduce:hidden">
          <g>
            <rect width="32" height="8" rx="4" fill="#008ED6" />
            <path d="M10 0h12v8H10z" fill="#65B32D" />
            <path d="M22 0h6a4 4 0 0 1 0 8h-6z" fill="#E4851A" />
            <animateTransform attributeName="transform" type="translate" values="0;64;0" dur="1.4s" repeatCount="indefinite" />
          </g>
        </svg>
      </div>
    ) : (
      <span className="size-9 rounded-full border-4 border-t-[#008ED6] border-r-[#65B32D] border-b-[#E4851A] border-l-transparent motion-safe:animate-spin" />
    )}
  </div>
);

const PageLoading = ({ visible, message = 'Sedang memuat data...' }) => {
  const [style, setStyle] = React.useState(getLoadingStyle);

  React.useEffect(() => {
    const syncStyle = () => setStyle(getLoadingStyle());
    window.addEventListener('storage', syncStyle);
    window.addEventListener('gawi-loading-style-change', syncStyle);
    return () => {
      window.removeEventListener('storage', syncStyle);
      window.removeEventListener('gawi-loading-style-change', syncStyle);
    };
  }, []);

  if (!visible) return null;

  const content = (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/25 dark:bg-black/45 backdrop-blur-xs select-none pointer-events-auto transition-opacity duration-200"
    >
      <div className="flex flex-col items-center gap-3.5 bg-white/95 dark:bg-gray-800/95 px-7 py-5 rounded-2xl shadow-2xl border border-gray-200/80 dark:border-gray-700/80 backdrop-blur-md">
        <LoadingAnimation style={style} />
        <p className="text-xs font-semibold tracking-wide text-gray-700 dark:text-gray-200">
          {message}
        </p>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(content, document.body) : content;
};

export default PageLoading;
