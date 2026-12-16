import api from '../lib/axios';
import { encodePayload } from '../lib/payloadEncoder';

const ENDPOINT = '/pengaturan/aplikasi';
export const appSettingsQuery = {
  queryKey: ['pengaturan', 'aplikasi'],
  queryFn: ({ signal }) => getAppSettings(signal),
  staleTime: 10 * 60 * 1000,
};

const mapFromBackend = (payload = {}) => ({
  appName: payload.app_name || 'GAWI',
  appDescription: payload.deskripsi || 'Platform terintegrasi untuk digitalisasi layanan administrasi di lingkungan BPS Seluruh Provinsi Lampung',
  appVersion: payload.version ? `v${String(payload.version).replace(/^v/i, '')}` : 'v1.5.0',
  footerText: payload.app_long_name || 'Gerakan Administrasi Wujudkan Integrasi',
  sourceCodeUrl: payload.github_link || 'https://github.com/bps1800/gawi-app',
  logoUrl: payload.logo_url || null,
  logo: null
});

const mapToBackend = (data = {}) => ({
  app_name: data.appName || 'GAWI',
  app_long_name: data.footerText || 'Gerakan Administrasi Wujudkan Integrasi',
  deskripsi: data.appDescription || null,
  version: (data.appVersion || '1.0.0').replace(/^v/i, ''),
  github_link: data.sourceCodeUrl || null
});

export const getAppSettings = async (signal) => {
  const response = await api.get(ENDPOINT, { signal });
  return mapFromBackend(response?.data?.data || {});
};

export const updateAppSettings = async (data) => {
  const payload = mapToBackend(data);
  const response = await api.post(ENDPOINT, encodePayload(payload));
  return response?.data;
};
