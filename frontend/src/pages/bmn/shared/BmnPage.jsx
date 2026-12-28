import React from 'react';
import Layout from '../../../components/layout/Layout';
import PageHeader from '../../../components/ui/PageHeader';
import BmnRoleSwitcher from './BmnRoleSwitcher';
import BmnRoleGate from './BmnRoleGate';
import NavHalaman from './NavHalaman';
import { useBmnPeran } from './hooks/useBmn';

const JALUR_BMN = [{ label: 'BMN', to: '/bmn/monitoring' }];
/** Awal breadcrumb untuk halaman di menu MASTER > Data. */
export const JALUR_MASTER = [{ label: 'Master Data', to: '/bmn/data-master/barang' }];

/**
 * Kerangka semua halaman BMN: layout, header, pemilih peran, dan pembatas akses simulasi.
 *
 * @param {string} [izin] - Izin simulasi yang wajib dimiliki peran aktif
 * @param {Array<{label: string, to?: string}>} [jalur] - Breadcrumb setelah Home
 * @param {Array<{label: string, to?: string}>} [jejak] - Breadcrumb setelah `jalur`
 * @param {React.ReactNode} [actions] - Tombol di kanan atas PageHeader
 * @param {boolean} [bertumpuk] - Tombol di bawah judul, untuk halaman dengan banyak tombol
 * @param {{label: string, items: Array}} [nav] - Navigasi antar halaman dalam satu menu
 */
const BmnPage = ({ title, subtitle, icon, izin, jalur = JALUR_BMN, jejak, actions, bertumpuk = false, nav, children }) => {
  const { bisa } = useBmnPeran();
  return (
    <Layout>
      <div className="flex flex-col gap-5">
        <PageHeader
          // Breadcrumb panjang turun baris di HP, tidak terpotong
          className={`mb-0 [&_ol]:flex-wrap ${bertumpuk ? 'sm:flex-col sm:items-stretch' : ''}`}
          title={title}
          subtitle={subtitle}
          icon={<span className="material-symbols-outlined text-[26px]">{icon}</span>}
          breadcrumbItems={[{ label: 'Home', to: '/', icon: 'home' }, ...jalur, ...(jejak ?? [{ label: title }])]}
          actions={actions && bisa(izin) && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        />
        <BmnRoleSwitcher />
        <BmnRoleGate izin={izin}>
          <div>
            {nav && <NavHalaman besar items={nav.items} label={nav.label} />}
            {children}
          </div>
        </BmnRoleGate>
      </div>
    </Layout>
  );
};

export default BmnPage;
