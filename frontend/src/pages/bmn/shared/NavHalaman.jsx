import React from 'react';
import { NavLink } from 'react-router-dom';

const kelas = (aktif, besar) =>
  `flex shrink-0 items-center gap-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-t-lg ${
    besar ? 'px-5 py-3 text-base' : 'px-4 pb-3 pt-1 text-sm'
  } ${
    aktif
      ? 'border-primary text-primary font-semibold'
      : 'border-transparent font-medium text-gray-600 hover:text-gray-800 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200'
  }`;

const Isi = ({ item, besar }) => (
  <>
    <item.Ikon size={besar ? 20 : 16} aria-hidden="true" />
    {item.label}
    {item.count !== undefined && <span className="rounded-full bg-gray-100 dark:bg-gray-700 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:text-gray-200">{item.count}</span>}
  </>
);

/**
 * Navigasi antar halaman atau antar bagian, bergaya tab garis bawah seperti pada Master Pegawai.
 * Sengaja berbeda dari SummaryPillTabs, yang hanya dipakai untuk filter status.
 *
 * @param {Array<{key: string, label: string, Ikon: React.ElementType, to?: string, count?: number}>} items
 *   Item dengan `to` menjadi tautan ke halaman lain; tanpa `to` menjadi tab di tempat.
 * @param {boolean} [besar] - Ukuran untuk navigasi antar halaman
 */
const NavHalaman = ({ items, aktif, onChange, label, besar = false, className = 'mb-5' }) => {
  const wadah = `border-b border-gray-200 dark:border-gray-700 ${className}`;
  // Digeser 1px agar garis tab aktif menutup garis wadah; bisa digeser di HP tanpa scrollbar
  const baris = '-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
  if (items[0]?.to) {
    return (
      <nav aria-label={label} className={wadah}>
        <div className={baris}>
          {items.map((item) => (
            <NavLink key={item.key} to={item.to} className={({ isActive }) => kelas(isActive, besar)}><Isi item={item} besar={besar} /></NavLink>
          ))}
        </div>
      </nav>
    );
  }
  return (
    <div className={wadah}>
      <div role="tablist" aria-label={label} className={baris}>
        {items.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={aktif === item.key} onClick={() => onChange(item.key)} className={kelas(aktif === item.key, besar)}>
            <Isi item={item} besar={besar} />
          </button>
        ))}
      </div>
    </div>
  );
};

export default NavHalaman;
