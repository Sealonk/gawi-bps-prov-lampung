import React from 'react';
import PropTypes from 'prop-types';
import Button from '../ui/Button';

/**
 * Dropdown Notifikasi pada Header aplikasi.
 */
const HeaderNotifications = ({
  notifDropdownRef,
  openNotif,
  onToggleNotif,
  notifications,
  unreadCount,
  markAsRead,
  markAllAsRead,
  onNavigateTarget
}) => {
  const handleSelectItem = (item) => {
    markAsRead(item.id);
    if (item.targetPath) onNavigateTarget(item.targetPath);
  };

  return (
    <div className="relative" ref={notifDropdownRef}>
      <Button
        intent="neutral"
        aria-label="Notifications"
        className="relative text-gray-500 hover:text-primary transition-colors"
        onClick={onToggleNotif}
      >
        <span className="material-symbols-outlined">notifications</span>
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] rounded-full border-2 border-white dark:border-surface-dark flex items-center justify-center px-1">
            {unreadCount}
          </span>
        )}
      </Button>

      {openNotif && (
        <div className="absolute right-0 top-full mt-2 w-80 max-h-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden z-20 animate-fadeIn">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/80">
            <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">Notifikasi</span>
            {notifications.length > 0 && (
              <div
                role="button"
                tabIndex={0}
                className="text-xs text-primary hover:underline select-none cursor-pointer"
                onClick={markAllAsRead}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    markAllAsRead();
                  }
                }}
              >
                Tandai semua sudah dibaca
              </div>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700/60">
            {notifications.length === 0 && (
              <div className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                Tidak ada notifikasi baru.
              </div>
            )}
            {notifications.map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/60 transition-colors cursor-pointer ${
                  item.read ? 'bg-white dark:bg-gray-800' : 'bg-primary/5 dark:bg-primary/10'
                }`}
                onClick={() => handleSelectItem(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectItem(item);
                  }
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-sm mt-0.5 text-primary">campaign</span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-gray-800 dark:text-gray-100">{item.title}</p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-300 mt-1">{item.message}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

HeaderNotifications.propTypes = {
  notifDropdownRef: PropTypes.object,
  openNotif: PropTypes.bool.isRequired,
  onToggleNotif: PropTypes.func.isRequired,
  notifications: PropTypes.array.isRequired,
  unreadCount: PropTypes.number.isRequired,
  markAsRead: PropTypes.func.isRequired,
  markAllAsRead: PropTypes.func.isRequired,
  onNavigateTarget: PropTypes.func.isRequired
};

export default HeaderNotifications;
