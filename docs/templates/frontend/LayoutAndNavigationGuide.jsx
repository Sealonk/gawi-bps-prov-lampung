import React from 'react';
import PageHeader from '@/components/ui/PageHeader';
import Breadcrumb from '@/components/ui/Breadcrumb';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { 
  Home, 
  Briefcase, 
  Calendar, 
  FileText, 
  Plus, 
  Download, 
  SlidersHorizontal,
  Layout as LayoutIcon,
  Search,
  Moon,
  Bell,
  User,
  ShieldCheck
} from 'lucide-react';

/**
 * ============================================================================
 * LAYOUT & NAVIGATION STANDARDS & TEMPLATE GUIDE - GAWI APP
 * ============================================================================
 * Panduan arsitektur antarmuka dan navigasi standar aplikasi GAWI.
 * Dokumen ini menjelaskan bagaimana Sidebar, Header/Topbar, Breadcrumb, PageHeader,
 * dan Footer bekerja sama sehingga developer tidak perlu bingung menentukan tata letak.
 *
 * ANATOMI LAYOUT UTAMA:
 * 1. SIDEBAR (Kiri):
 *    - Logo & Identitas Aplikasi BPS di bagian atas.
 *    - Menu navigasi hierarkis: Beranda, Perjalanan Dinas, Rapat, Dokumentasi, Master Data, Pengaturan.
 *    - Submenu Collapsible: Mengelompokkan item terkait (misal: Master Data -> Pegawai, Satker, Tim Kerja).
 *    - Active State: Menggunakan styling `bg-primary/10 text-primary font-medium`.
 *    - Proteksi Hak Akses (RBAC): Menu hanya dirender jika user memiliki permission/role terkait.
 *
 * 2. HEADER / TOPBAR (Atas):
 *    - Tombol Hamburger Menu (Mobile/Responsive toggle).
 *    - Global Quick Search (Shortcut Ctrl+K) untuk pencarian instan seluruh menu dan data.
 *    - Dark Mode Toggle: Beralih mulus antara tema Light & Dark.
 *    - Notification Center: Badge lonceng notifikasi persetujuan/agenda.
 *    - User Profile Dropdown: Avatar, NIP/Nama, tautan Profil, Ganti Password, dan Logout.
 *
 * 3. PAGE HEADER & BREADCRUMB (Area Konten Atas):
 *    - Breadcrumb: Selalu tampil di atas judul (`Beranda > Perjalanan Dinas > Surat Tugas`).
 *    - Judul Halaman (`title`): Font bold h1/h2 yang tegas.
 *    - Deskripsi (`description`): Penjelasan 1 kalimat tentang kegunaan halaman ini.
 *    - Action Area (Kanan Atas): Tombol Call-to-Action utama (misal: Tambah Data, Ekspor Excel).
 *
 * 4. FOOTER (Bawah):
 *    - Hak cipta: `© 2026 BPS Provinsi Lampung. All rights reserved.`
 *    - Versi Sistem & Tautan Bantuan/Panduan.
 */
export const LayoutAndNavigationGuide = () => {
  // Contoh struktur breadcrumb standar GAWI
  const breadcrumbItems = [
    { label: 'Beranda', href: '/dashboard', icon: Home },
    { label: 'Perjalanan Dinas', href: '/perjalanan-dinas' },
    { label: 'Surat Tugas', active: true },
  ];

  return (
    <div className="space-y-8 p-6 max-w-6xl mx-auto">
      {/* ------------------------------------------------------------------ */}
      {/* 1. STANDAR PAGE HEADER & BREADCRUMB CONTOH NYATA                  */}
      {/* ------------------------------------------------------------------ */}
      <div className="border border-dashed border-primary/40 rounded-xl p-4 bg-primary/5">
        <span className="text-xs font-semibold text-primary uppercase tracking-wider block mb-2">
          [Preview Standar PageHeader & Breadcrumb di Halaman Fitur]
        </span>
        <PageHeader
          title="Daftar Surat Tugas"
          description="Kelola seluruh penerbitan surat tugas, alokasi anggaran, dan pelaksana perjalanan dinas."
          breadcrumb={<Breadcrumb items={breadcrumbItems} />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                intent="view"
                leftIcon={<Download size={16} />}
              >
                Ekspor Excel
              </Button>
              <Button
                variant="outline"
                leftIcon={<SlidersHorizontal size={16} />}
              >
                Filter Lanjutan
              </Button>
              <Button
                intent="submit"
                leftIcon={<Plus size={16} />}
              >
                Buat Surat Tugas
              </Button>
            </div>
          }
        />
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* 2. PANDUAN STRUKTUR SIDEBAR & MENUBAR                             */}
      {/* ------------------------------------------------------------------ */}
      <Card title="1. Standar Navigasi Sidebar (Sidebar.jsx)" className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Sidebar terletak di sisi kiri layar dengan lebar tetap pada desktop (`w-64`) dan responsif drawer pada mobile.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-2 border border-gray-200 dark:border-gray-700">
            <h4 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <LayoutIcon size={16} className="text-primary" /> Pengelompokan Menu Utama:
            </h4>
            <ul className="list-disc list-inside text-xs space-y-1 text-gray-600 dark:text-gray-400">
              <li><strong>Beranda:</strong> Ringkasan dashboard & kegiatan hari ini.</li>
              <li><strong>Perjalanan Dinas:</strong> Permohonan, Surat Tugas, Laporan, Matriks.</li>
              <li><strong>Rapat & Ruangan:</strong> Kalender Rapat, Booking Ruangan, Akun Zoom.</li>
              <li><strong>Dokumentasi:</strong> Panduan Pengguna & Forum Diskusi.</li>
              <li><strong>Master Data (Submenu):</strong> Pegawai, Satuan Kerja, Tim Kerja, POK.</li>
              <li><strong>Pengaturan:</strong> Aplikasi, Roles, Permissions, Backup Database.</li>
            </ul>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg space-y-2 border border-gray-200 dark:border-gray-700">
            <h4 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <ShieldCheck size={16} className="text-primary" /> Aturan Hak Akses (RBAC) pada Menu:
            </h4>
            <ul className="list-disc list-inside text-xs space-y-1 text-gray-600 dark:text-gray-400">
              <li>Menu hanya muncul bila user memiliki izin (`can('view-fitur')`).</li>
              <li>Gunakan helper `hasPermission()` atau `hasRole()` dari `useAuth()`.</li>
              <li>Jangan menyembunyikan rute hanya lewat tampilan sidebar; pasang juga `PermissionRoute` atau `RoleRoute` di `App.jsx`.</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* 3. PANDUAN HEADER / TOPBAR                                         */}
      {/* ------------------------------------------------------------------ */}
      <Card title="2. Standar Header / Topbar (Header.jsx)" className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Header berada di bagian atas konten, menempel secara sticky (`sticky top-0 z-30`), dengan latar belakang semi-transparan ber-blur (`backdrop-blur-md`).
        </p>

        <div className="flex flex-wrap items-center justify-between p-3 bg-gray-100 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-700 rounded-md border border-gray-300 dark:border-gray-600 shadow-sm cursor-pointer">
              <Search size={14} className="text-gray-400" />
              <span>Cari cepat...</span>
              <kbd className="ml-2 px-1.5 py-0.5 text-[10px] bg-gray-100 dark:bg-gray-800 rounded border">Ctrl K</kbd>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer">
              <Moon size={16} className="text-gray-600 dark:text-gray-300" />
            </div>
            <div className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 cursor-pointer relative">
              <Bell size={16} className="text-gray-600 dark:text-gray-300" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </div>
            <div className="flex items-center gap-2 pl-3 border-l border-gray-300 dark:border-gray-600">
              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                BS
              </div>
              <div className="text-left text-xs hidden sm:block">
                <div className="font-semibold text-gray-800 dark:text-gray-200">Budi Santoso</div>
                <div className="text-[10px] text-gray-500">Administrator</div>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------------------ */}
      {/* 4. PANDUAN FOOTER                                                  */}
      {/* ------------------------------------------------------------------ */}
      <Card title="3. Standar Footer (Footer.jsx)" className="space-y-4">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Footer terletak di bagian paling bawah halaman, memberikan kejelasan hak cipta, versi aplikasi, dan status operasional.
        </p>
        <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-xs flex flex-col sm:flex-row items-center justify-between gap-2 text-gray-500 border border-gray-200 dark:border-gray-700">
          <div>
            &copy; 2026 <strong>BPS Provinsi Lampung</strong> — Gerakan Administrasi Wujudkan Integrasi (GAWI).
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-[11px] bg-gray-200 dark:bg-gray-700 px-2 py-0.5 rounded">v2.1.0</span>
            <a href="/dokumentasi/panduan" className="hover:text-primary hover:underline">Panduan</a>
            <a href="/dokumentasi/diskusi" className="hover:text-primary hover:underline">Pusat Bantuan</a>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default LayoutAndNavigationGuide;
