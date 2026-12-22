import React from 'react';
import Layout from '../../../components/layout/Layout';
import PageHeader from '../../../components/ui/PageHeader';
import BmnRoleSwitcher from './BmnRoleSwitcher';
import BmnRoleGate from './BmnRoleGate';

/**
 * Kerangka semua halaman BMN: layout, header, pemilih peran, dan pembatas akses simulasi.
 *
 * @param {string} [izin] - Izin simulasi yang wajib dimiliki peran aktif
 * @param {Array<{label: string, to?: string}>} [jejak] - Breadcrumb setelah "BMN"
 */
const BmnPage = ({ title, subtitle, icon, izin, jejak, actions, children }) => (
  <Layout>
    <div className="flex flex-col gap-5">
      <PageHeader
        className="mb-0"
        title={title}
        subtitle={subtitle}
        icon={<span className="material-symbols-outlined text-[26px]">{icon}</span>}
        breadcrumbItems={[{ label: 'BMN', to: '/bmn/monitoring', icon: 'inventory_2' }, ...(jejak ?? [{ label: title }])]}
      />
      <BmnRoleSwitcher />
      <BmnRoleGate izin={izin}>
        <div>
          {actions && <div className="flex flex-wrap items-center justify-end gap-2 mb-5">{actions}</div>}
          {children}
        </div>
      </BmnRoleGate>
    </div>
  </Layout>
);

export default BmnPage;
