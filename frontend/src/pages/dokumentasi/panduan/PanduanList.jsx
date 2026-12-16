import React from 'react';
import { BookOpen, Download, Eye } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import { getCategoryColor } from './usePanduan';

/**
 * Komponen List Materi Panduan
 * Menampilkan kartu daftar panduan beserta status dan aksi baca / unduh
 */
const PanduanList = ({
  loading,
  guides,
  filteredGuides,
  onSelectGuide,
  onDownloadGuide,
}) => {
  return (
    <Card className="p-5">
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Memuat materi panduan...</div>
        ) : guides.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Belum ada materi panduan yang tersedia di database.
          </div>
        ) : filteredGuides.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            Tidak ada panduan yang cocok dengan pencarian Anda.
          </div>
        ) : (
          filteredGuides.map((guide) => (
            <div
              key={guide.id}
              className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 border border-gray-200/90 dark:border-gray-700/80 rounded-xl hover:bg-gray-50/80 dark:hover:bg-gray-800/60 hover:border-primary/40 transition-all gap-4 group"
            >
              <div className="flex items-start gap-4 flex-1 min-w-0">
                <div className="size-12 rounded-xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                  <BookOpen size={24} />
                </div>

                <div className="flex-1 min-w-0">
                  <h3
                    onClick={() => onSelectGuide(guide)}
                    className="text-base font-semibold text-gray-900 dark:text-white truncate hover:text-primary cursor-pointer transition-colors"
                  >
                    {guide.judul}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs mt-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${getCategoryColor(guide.kategori)}`}>
                      {guide.kategori}
                    </span>
                    <div className="flex items-center text-gray-500 dark:text-gray-400">
                      <Eye size={13} className="mr-1" />
                      <span>{guide.view_count || 0} pembaca</span>
                    </div>
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
                      guide.is_active
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                        : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      <span className={`size-1.5 rounded-full ${guide.is_active ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                      {guide.is_active ? 'Tersedia' : 'Arsip'}
                    </span>
                  </div>

                  {guide.konten && (
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                      {guide.konten}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto justify-end shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-gray-100 dark:border-gray-700/60">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectGuide(guide)}
                  leftIcon={<BookOpen size={15} />}
                >
                  Baca
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onDownloadGuide(guide)}
                  leftIcon={<Download size={15} />}
                >
                  Unduh
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
};

export default PanduanList;
