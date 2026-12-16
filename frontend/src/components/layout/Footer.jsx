import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { appSettingsQuery } from '../../services/appSettingsService';

const Footer = () => {
  const { data } = useQuery(appSettingsQuery);
  const version = data?.appVersion || 'v1.5.0';

  return (
    <footer className="h-auto sm:h-14 py-3 sm:py-0 px-4 sm:px-6 bg-surface-light dark:bg-surface-dark border-t border-border-light dark:border-border-dark flex flex-col sm:flex-row justify-between items-center text-xs text-text-muted shrink-0">
      <p>&copy; {new Date().getFullYear()} Tim MENANTI - BPS Provinsi Lampung. All rights reserved.</p>
      <p className="mt-1 sm:mt-0 font-medium">Versi {version}</p>
    </footer>
  );
};

export default Footer;
