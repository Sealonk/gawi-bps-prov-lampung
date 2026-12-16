import Swal from 'sweetalert2';
import { getAlertSwalAnimation } from './alertTransition';

/**
 * Mencegah injeksi HTML/XSS saat merender teks dinamis ke dalam dialog SweetAlert2.
 *
 * @param {any} value - Teks mentah
 * @returns {string} Teks aman untuk HTML
 */
const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Konfigurasi tampilan semantik tiap varian dialog (Header, Ikon Bulat, dan Tombol Footer).
 */
const VARIANT_CONFIG = {
  success: {
    defaultTitle: 'Informasi Sukses',
    headerClass: 'bg-emerald-50/75 dark:bg-emerald-950/35 border-b border-emerald-200/80 dark:border-emerald-800/60',
    iconCircleClass: 'bg-emerald-500 text-white shadow-xs shadow-emerald-500/30',
    btnClass: 'gawi-alert-btn-success',
    confirmLabel: 'OK',
    iconSvg:
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  },
  error: {
    defaultTitle: 'Terjadi Kesalahan',
    headerClass: 'bg-rose-50/75 dark:bg-rose-950/35 border-b border-rose-200/80 dark:border-rose-800/60',
    iconCircleClass: 'bg-rose-500 text-white shadow-xs shadow-rose-500/30',
    btnClass: 'gawi-alert-btn-error',
    confirmLabel: 'Tutup',
    iconSvg:
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  },
  warning: {
    defaultTitle: 'Peringatan',
    headerClass: 'bg-amber-50/75 dark:bg-amber-950/35 border-b border-amber-200/80 dark:border-amber-800/60',
    iconCircleClass: 'bg-amber-500 text-white shadow-xs shadow-amber-500/30',
    btnClass: 'gawi-alert-btn-warning',
    confirmLabel: 'Mengerti',
    iconSvg:
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  },
  info: {
    defaultTitle: 'Informasi',
    headerClass: 'bg-blue-50/75 dark:bg-blue-950/35 border-b border-blue-200/80 dark:border-blue-800/60',
    iconCircleClass: 'bg-blue-500 text-white shadow-xs shadow-blue-500/30',
    btnClass: 'gawi-alert-btn-info',
    confirmLabel: 'OK',
    iconSvg:
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  },
  confirm: {
    defaultTitle: 'Konfirmasi',
    headerClass: 'bg-orange-50/75 dark:bg-gray-800/90 border-b border-gray-200 dark:border-gray-700',
    iconCircleClass: 'bg-primary text-white shadow-xs',
    btnClass: 'gawi-alert-btn-primary',
    confirmLabel: 'Ya, Lanjutkan',
    iconSvg:
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  },
};

const ICON_BTN_CHECK =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
const ICON_BTN_CLOSE =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';

/**
 * Menormalkan berbagai format argumen (string, dua argumen, atau objek) ke struktur standar.
 */
const normalizePayload = (variant, message, detail = null) => {
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;

  if (typeof message === 'object' && message !== null) {
    return {
      title: message.title || cfg.defaultTitle,
      body: message.text || message.description || message.message || '',
      details: Array.isArray(message.details) ? message.details.filter(Boolean) : [],
      confirmButtonText: message.confirmButtonText || cfg.confirmLabel,
      cancelButtonText: message.cancelButtonText || 'Batal',
    };
  }

  if (detail === null || detail === undefined || detail === '') {
    return {
      title: cfg.defaultTitle,
      body: String(message ?? ''),
      details: [],
      confirmButtonText: cfg.confirmLabel,
      cancelButtonText: 'Batal',
    };
  }

  return {
    title: String(message ?? cfg.defaultTitle),
    body: String(detail ?? ''),
    details: [],
    confirmButtonText: cfg.confirmLabel,
    cancelButtonText: 'Batal',
  };
};

/**
 * Membangun markup HTML Header (Ikon Bulat Semantik + Judul) & Content yang aman dari XSS.
 */
const buildDialogHtml = (variant, { title, body, details = [] }) => {
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const safeTitle = escapeHtml(title || cfg.defaultTitle);
  const safeBody = escapeHtml(body).replace(/\n/g, '<br/>');

  const detailsHtml =
    details.length > 0
      ? `<ul class="mt-3 space-y-1.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200/80 dark:border-gray-700/80 px-3.5 py-2.5 text-xs text-gray-700 dark:text-gray-300 list-disc pl-6">
          ${details.map((item) => `<li class="leading-relaxed">${escapeHtml(item)}</li>`).join('')}
        </ul>`
      : '';

  const bodyHtml = safeBody
    ? `<p class="text-sm leading-relaxed text-gray-600 dark:text-gray-300 break-words">${safeBody}</p>`
    : '';

  return `
    <div class="gawi-alert-wrapper text-left">
      <div class="flex items-center gap-3 px-5 py-3.5 ${cfg.headerClass}">
        <div class="size-9 rounded-full flex items-center justify-center shrink-0 ${cfg.iconCircleClass}">
          ${cfg.iconSvg}
        </div>
        <h3 class="text-base font-bold text-gray-900 dark:text-white truncate">${safeTitle}</h3>
      </div>
      <div class="px-5 py-4 bg-white dark:bg-gray-800">
        ${bodyHtml}
        ${detailsHtml}
      </div>
    </div>
  `;
};

/**
 * Menampilkan dialog terstruktur (Header + Content + Footer) menggunakan SweetAlert2.
 */
const fireStructuredDialog = (variant, payload, options = {}) => {
  const cfg = VARIANT_CONFIG[variant] || VARIANT_CONFIG.info;
  const anim = getAlertSwalAnimation();
  const showCancel = Boolean(options.showCancel);
  const confirmIcon = !showCancel && variant === 'error' ? ICON_BTN_CLOSE : ICON_BTN_CHECK;

  return Swal.fire({
    html: buildDialogHtml(variant, payload),
    showConfirmButton: true,
    showCancelButton: showCancel,
    reverseButtons: true,
    buttonsStyling: false,
    allowOutsideClick: !showCancel && variant !== 'error',
    confirmButtonText: `<span class="inline-flex items-center gap-1.5 whitespace-nowrap">${confirmIcon}<span>${escapeHtml(payload.confirmButtonText || cfg.confirmLabel)}</span></span>`,
    cancelButtonText: `<span class="inline-flex items-center gap-1.5 whitespace-nowrap">${ICON_BTN_CLOSE}<span>${escapeHtml(payload.cancelButtonText || 'Batal')}</span></span>`,
    customClass: {
      popup: 'gawi-alert-popup',
      htmlContainer: 'gawi-alert-html',
      actions: 'gawi-alert-actions',
      confirmButton: `gawi-alert-btn ${cfg.btnClass}`,
      cancelButton: 'gawi-alert-btn gawi-alert-btn-cancel',
    },
    ...anim,
  });
};

export const showAlert = {
  success: (message, detail = null) => {
    Swal.close();
    const payload = normalizePayload('success', message, detail);
    return fireStructuredDialog('success', payload);
  },

  error: (message, detail = null) => {
    Swal.close();
    const payload = normalizePayload('error', message, detail);
    return fireStructuredDialog('error', payload);
  },

  warning: (message, detail = null) => {
    Swal.close();
    const payload = normalizePayload('warning', message, detail);
    return fireStructuredDialog('warning', payload);
  },

  info: (message, detail = null) => {
    Swal.close();
    const payload = normalizePayload('info', message, detail);
    return fireStructuredDialog('info', payload);
  },

  confirm: async (title, text, confirmButtonText = 'Ya, Lanjutkan') => {
    let payload;
    let variant = 'confirm';

    if (typeof title === 'object' && title !== null) {
      variant = title.variant === 'danger' ? 'error' : 'confirm';
      payload = {
        title: title.title || 'Konfirmasi',
        body: title.text || title.description || '',
        details: Array.isArray(title.details) ? title.details.filter(Boolean) : [],
        confirmButtonText: title.confirmButtonText || confirmButtonText,
        cancelButtonText: title.cancelButtonText || 'Batal',
      };
    } else {
      const isDeleteAction = /hapus/i.test(`${title} ${confirmButtonText}`);
      variant = isDeleteAction ? 'error' : 'confirm';
      payload = {
        title: title || 'Konfirmasi',
        body: text || '',
        details: [],
        confirmButtonText,
        cancelButtonText: 'Batal',
      };
    }

    return fireStructuredDialog(variant, payload, { showCancel: true });
  },

  loading: (message = 'Mohon tunggu...') => {
    const anim = getAlertSwalAnimation();
    const safeMsg = escapeHtml(message);

    Swal.fire({
      html: `
        <div class="text-left">
          <div class="flex items-center gap-3 px-5 py-3.5 bg-gray-50 dark:bg-gray-800/90 border-b border-gray-200 dark:border-gray-700">
            <div class="size-9 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <div class="size-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin"></div>
            </div>
            <h3 class="text-base font-bold text-gray-900 dark:text-white">Memproses Permintaan</h3>
          </div>
          <div class="px-5 py-5 bg-white dark:bg-gray-800">
            <p class="text-sm text-gray-600 dark:text-gray-300">${safeMsg}</p>
          </div>
        </div>
      `,
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      customClass: {
        popup: 'gawi-alert-popup',
        htmlContainer: 'gawi-alert-html',
      },
      ...anim,
    });
  },

  progress: (percent = 0, title = 'Sedang memproses...', detail = '') => {
    const clamped = Math.min(100, Math.max(0, Math.round(percent)));
    const safeTitle = escapeHtml(title);
    const safeDetail = escapeHtml(detail || 'Mohon tunggu...');
    const html = `
      <div id="swal-custom-progress" class="text-left">
        <div class="flex items-center gap-3 px-5 py-3.5 bg-gray-50 dark:bg-gray-800/90 border-b border-gray-200 dark:border-gray-700">
          <div class="size-9 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <div class="size-4 rounded-full border-2 border-primary/30 border-t-primary animate-spin"></div>
          </div>
          <h3 class="text-base font-bold text-gray-900 dark:text-white truncate">${safeTitle}</h3>
        </div>
        <div class="px-5 py-5 bg-white dark:bg-gray-800">
          <div class="flex items-center justify-between gap-2 mb-2 text-xs text-gray-600 dark:text-gray-300">
            <span class="font-medium truncate">${safeDetail}</span>
            <span class="font-bold text-primary shrink-0">${clamped}%</span>
          </div>
          <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
            <div class="bg-primary h-full rounded-full transition-all duration-200" style="width: ${clamped}%;"></div>
          </div>
        </div>
      </div>
    `;

    const popup = Swal.getPopup();
    const isClosing = popup && (popup.classList.contains('swal2-hide') || popup.hasAttribute('data-swal-closing'));
    const isExistingProgress = popup && popup.querySelector('#swal-custom-progress');

    if (Swal.isVisible() && !isClosing && isExistingProgress) {
      Swal.update({ html, showConfirmButton: false, allowOutsideClick: false, allowEscapeKey: false });
      return;
    }

    Swal.fire({
      html,
      showConfirmButton: false,
      allowOutsideClick: false,
      allowEscapeKey: false,
      customClass: {
        popup: 'gawi-alert-popup',
        htmlContainer: 'gawi-alert-html',
      },
      ...getAlertSwalAnimation(),
    });
  },

  close: () => {
    Swal.close();
  },
};
