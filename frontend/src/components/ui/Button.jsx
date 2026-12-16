import React from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const DefaultIcon = ({ name }) => {
  if (!name) return null;
  return (
    <span className="material-symbols-outlined text-[18px] leading-none flex items-center justify-center">
      {name}
    </span>
  );
};

const hasReactElement = (node) => {
  if (React.isValidElement(node)) return true;
  if (Array.isArray(node)) return node.some(hasReactElement);
  return false;
};

const extractText = (node) => {
  if (node === null || node === undefined || node === false) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (React.isValidElement(node)) return extractText(node.props?.children);
  return '';
};

const getDefaultIconName = (label) => {
  const text = String(label || '').trim().toLowerCase();
  if (!text) return null;

  const startsWithAny = (arr) => arr.some((w) => text.startsWith(w));
  const includesAny = (arr) => arr.some((w) => text.includes(w));

  if (startsWithAny(['simpan', 'save'])) return 'save';
  if (startsWithAny(['batal', 'cancel', 'tutup', 'close'])) return 'close';
  if (startsWithAny(['kembali', 'back', 'sebelumnya', 'prev'])) return 'arrow_back';
  if (startsWithAny(['keluar', 'logout', 'log out', 'sign out'])) return 'logout';
  if (startsWithAny(['masuk', 'login', 'sign in'])) return 'login';
  if (startsWithAny(['selanjutnya', 'berikutnya', 'next'])) return 'arrow_forward';
  if (startsWithAny(['submit', 'kirim', 'send'])) return 'send';
  if (startsWithAny(['tambah', 'add', 'baru'])) return 'add';
  if (startsWithAny(['hapus', 'delete', 'remove'])) return 'delete';
  if (startsWithAny(['edit', 'ubah', 'update'])) return 'edit';
  if (includesAny(['lihat', 'detail', 'preview', 'pratinjau', 'view'])) return 'visibility';
  if (includesAny(['cari', 'search'])) return 'search';
  if (includesAny(['filter'])) return 'filter_alt';
  if (includesAny(['unduh', 'download', 'export', 'ekspor'])) return 'download';
  if (includesAny(['unggah', 'upload', 'import', 'impor'])) return 'upload';
  if (includesAny(['cetak', 'print'])) return 'print';
  if (includesAny(['salin', 'copy'])) return 'content_copy';
  if (includesAny(['sinkron', 'sync', 'refresh', 'muat'])) return 'refresh';
  if (includesAny(['reset'])) return 'restart_alt';
  if (includesAny(['verifikasi', 'verify', 'approve', 'setuju', 'konfirmasi'])) return 'check_circle';
  if (includesAny(['tolak', 'reject'])) return 'cancel';
  if (includesAny(['pilih', 'select'])) return 'check';
  if (includesAny(['info', 'bantuan', 'help'])) return 'help';

  // Default fallback icon agar setiap button selalu berikon sesuai standar
  return 'arrow_forward';
};

const getIntentFromLabel = (label) => {
  const text = String(label || '').trim().toLowerCase();
  if (!text) return undefined;

  const startsWithAny = (arr) => arr.some((w) => text.startsWith(w));
  const includesAny = (arr) => arr.some((w) => text.includes(w));

  if (startsWithAny(['simpan', 'save', 'submit', 'kirim', 'send', 'tambah', 'add', 'baru'])) return 'submit';
  if (startsWithAny(['batal', 'cancel'])) return 'cancel';
  if (startsWithAny(['kembali', 'back'])) return 'back';
  if (startsWithAny(['keluar', 'logout', 'log out', 'sign out'])) return 'logout';
  if (startsWithAny(['hapus', 'delete'])) return 'delete';
  if (startsWithAny(['edit', 'ubah', 'update'])) return 'edit';
  if (startsWithAny(['verifikasi', 'verify', 'approve', 'konfirmasi'])) return 'verify';
  if (includesAny(['lihat', 'detail', 'preview', 'pratinjau', 'view'])) return 'view';

  return undefined;
};

const getIntentFromVariant = (variant) => {
  if (variant === 'danger') return 'delete';
  if (variant === 'outline' || variant === 'secondary') return 'cancel';
  if (variant === 'ghost') return 'neutral';
  if (variant === 'link') return 'link';
  return 'submit';
};

const Button = ({
  children,
  variant = 'primary',
  size,
  intent,
  leftIcon,
  rightIcon,
  className,
  loading,
  ...props
}) => {
  const visibleText = extractText(children).trim();
  const accessibilityText = String(props['aria-label'] || props.title || '').trim();
  const intentLabelSource = String(visibleText || accessibilityText).trim();
  const hasVisibleText = visibleText.length > 0;
  const childrenHasElement = hasReactElement(children);

  const hasCustomIcon = leftIcon !== undefined || rightIcon !== undefined;
  const defaultIconName =
    !hasCustomIcon && hasVisibleText && !childrenHasElement
      ? getDefaultIconName(visibleText)
      : null;

  const isRightDefault = defaultIconName === 'arrow_forward';
  const computedLeftIcon = leftIcon !== undefined ? leftIcon : (!isRightDefault ? defaultIconName : null);
  const computedRightIcon = rightIcon !== undefined ? rightIcon : (isRightDefault ? defaultIconName : null);

  const renderIcon = (icon) => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return <DefaultIcon name={icon} />;
    }
    return icon;
  };

  const renderRightIcon = () => {
    if (!computedRightIcon) return null;
    if (typeof computedRightIcon === 'string') {
      return <DefaultIcon name={computedRightIcon} />;
    }
    return computedRightIcon;
  };

  const resolvedIntent =
    intent ||
    (variant !== 'link' && variant !== 'ghost' ? getIntentFromLabel(intentLabelSource) : undefined) ||
    getIntentFromVariant(variant);

  const intents = {
    submit: 'bg-action-submit text-white hover:bg-action-submit-hover',
    cancel:
      'bg-action-cancel text-action-cancel-text border border-action-cancel-border hover:bg-action-cancel-hover dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:hover:bg-gray-700',
    back:
      'bg-action-back text-action-back-text border border-action-back-border hover:bg-action-back-hover dark:bg-gray-800 dark:text-primary dark:border-primary dark:hover:bg-gray-700',
    logout:
      'bg-action-logout text-white hover:bg-action-logout-hover',
    view: 'bg-action-view text-white hover:bg-action-view-hover',
    edit: 'bg-action-edit text-white hover:bg-action-edit-hover',
    delete: 'bg-action-delete text-white hover:bg-action-delete-hover',
    verify: 'bg-action-verify text-white hover:bg-action-verify-hover',
    neutral:
      'bg-transparent text-text-main dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700',
    link: 'bg-transparent hover:bg-transparent p-0 h-auto font-medium'
  };

  const iconOnlyIntents = {
    submit: 'bg-transparent border-0 p-0 w-auto h-auto',
    cancel: 'bg-transparent border-0 p-0 w-auto h-auto',
    back: 'bg-transparent border-0 p-0 w-auto h-auto',
    logout: 'bg-transparent border-0 p-0 w-auto h-auto',
    view: 'bg-transparent border-0 p-0 w-auto h-auto',
    edit: 'bg-transparent border-0 p-0 w-auto h-auto',
    delete: 'bg-transparent border-0 p-0 w-auto h-auto',
    verify: 'bg-transparent border-0 p-0 w-auto h-auto',
    neutral: 'bg-transparent border-0 p-0 w-auto h-auto',
    link: 'bg-transparent border-0 p-0 w-auto h-auto'
  };

  const isIconOnly = !hasVisibleText && (children !== null && children !== undefined ? true : !!computedLeftIcon);

  const baseStyles = isIconOnly
    ? 'inline-flex items-center justify-center transition-colors select-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed bg-transparent border-0 p-0 w-auto h-auto rounded-none'
    : 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors select-none focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  const intentStyles = isIconOnly
    ? (iconOnlyIntents[resolvedIntent] || iconOnlyIntents.neutral)
    : (intents[resolvedIntent] || intents.submit);
  const enforcedSize = isIconOnly ? '' : (size === undefined || size === 'sm' ? 'h-10 text-sm' : 'h-10 text-sm');
  const paddingStyles = isIconOnly ? '' : 'px-4';

  return (
    <button
      className={twMerge(clsx(baseStyles, enforcedSize, paddingStyles, intentStyles, className))}
      {...props}
    >
      {isIconOnly ? (
        renderIcon(computedLeftIcon) ? <span className="shrink-0 flex items-center justify-center">{renderIcon(computedLeftIcon)}</span> : children
      ) : (
        <>
          {renderIcon(computedLeftIcon) ? <span className="shrink-0 flex items-center justify-center">{renderIcon(computedLeftIcon)}</span> : null}
          {children}
          {renderIcon(rightIcon) ? <span className="shrink-0 flex items-center justify-center">{renderIcon(rightIcon)}</span> : null}
        </>
      )}
    </button>
  );
};

export default Button;
