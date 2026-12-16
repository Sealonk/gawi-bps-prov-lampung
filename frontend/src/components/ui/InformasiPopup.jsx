import React, { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createPortal } from 'react-dom';
import { X, ChevronLeft, ChevronRight, Tag, Clock, Info } from 'lucide-react';
import { getInformasiAktif, informasiAktifKey } from '../../services/informasiService';
import { RichTextContent } from './RichTextEditor';

const KATEGORI_COLORS = {
  'Pengumuman': { bg: 'bg-red-50 dark:bg-red-900/20', text: 'text-red-600 dark:text-red-400', border: 'border-red-200 dark:border-red-800' },
  'Pemberitahuan': { bg: 'bg-blue-50 dark:bg-blue-900/20', text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-200 dark:border-blue-800' },
  'Informasi Umum': { bg: 'bg-green-50 dark:bg-green-900/20', text: 'text-green-600 dark:text-green-400', border: 'border-green-200 dark:border-green-800' },
  'Event': { bg: 'bg-purple-50 dark:bg-purple-900/20', text: 'text-purple-600 dark:text-purple-400', border: 'border-purple-200 dark:border-purple-800' },
  'Kebijakan': { bg: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-600 dark:text-orange-400', border: 'border-orange-200 dark:border-orange-800' },
};

const getKategoriColor = (kategori) => {
  return KATEGORI_COLORS[kategori] || {
    bg: 'bg-gray-50 dark:bg-gray-800',
    text: 'text-gray-600 dark:text-gray-400',
    border: 'border-gray-200 dark:border-gray-700',
  };
};

const InformasiPopup = () => {
  const queryClient = useQueryClient();
  const [informasiList, setInformasiList] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [slideDirection, setSlideDirection] = useState('');

  useEffect(() => {
    fetchAktifInformasi();
  }, []);

  const fetchAktifInformasi = async () => {
    try {
      const response = await queryClient.fetchQuery({
        queryKey: informasiAktifKey,
        queryFn: () => getInformasiAktif(),
        staleTime: 120_000,
      });
      const data = response.data?.data || [];
      if (data.length > 0) {
        setInformasiList(data);
        setCurrentIndex(0);
        setIsOpen(true);
      }
    } catch (error) {
      console.error('Failed to fetch active informasi', error);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleNext = useCallback(() => {
    if (isAnimating || informasiList.length <= 1) return;
    setIsAnimating(true);
    setSlideDirection('slide-left');
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % informasiList.length);
      setSlideDirection('slide-in-right');
      setTimeout(() => {
        setIsAnimating(false);
        setSlideDirection('');
      }, 300);
    }, 300);
  }, [isAnimating, informasiList.length]);

  const handlePrev = useCallback(() => {
    if (isAnimating || informasiList.length <= 1) return;
    setIsAnimating(true);
    setSlideDirection('slide-right');
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + informasiList.length) % informasiList.length);
      setSlideDirection('slide-in-left');
      setTimeout(() => {
        setIsAnimating(false);
        setSlideDirection('');
      }, 300);
    }, 300);
  }, [isAnimating, informasiList.length]);

  const goToSlide = (index) => {
    if (isAnimating || index === currentIndex) return;
    setIsAnimating(true);
    const direction = index > currentIndex ? 'slide-left' : 'slide-right';
    setSlideDirection(direction);
    setTimeout(() => {
      setCurrentIndex(index);
      setSlideDirection(index > currentIndex ? 'slide-in-right' : 'slide-in-left');
      setTimeout(() => {
        setIsAnimating(false);
        setSlideDirection('');
      }, 300);
    }, 300);
  };

  if (!isOpen || informasiList.length === 0) return null;

  const currentItem = informasiList[currentIndex];
  const kategoriColor = getKategoriColor(currentItem?.kategori);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={handleClose}
      />

      {/* Popup Container */}
      <div className="relative w-full max-w-2xl animate-modal-slide-up">
        {/* Main Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden border border-gray-200/50 dark:border-gray-700/50">
          {/* Header with gradient */}
          <div className={`relative px-6 py-5 ${kategoriColor.bg} border-b ${kategoriColor.border}`}>
            <div className="flex items-start justify-between">
              <div className="flex-1 pr-8">
                {currentItem?.kategori && (
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${kategoriColor.text} ${kategoriColor.bg} border ${kategoriColor.border} mb-2`}>
                    <Info size={12} />
                    {currentItem.kategori}
                  </span>
                )}
                <h3 className="text-lg font-bold text-text-main leading-tight">
                  {currentItem?.judul}
                </h3>
                {currentItem?.pembuat_berita && (
                  <p className="text-xs text-text-muted mt-1.5">
                    oleh {currentItem.pembuat_berita}
                    {currentItem.created_at && ` • ${formatDate(currentItem.created_at)}`}
                  </p>
                )}
              </div>
              <button
                onClick={handleClose}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/80 dark:bg-gray-700/80 hover:bg-white dark:hover:bg-gray-600 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white transition-all shadow-sm"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-5 max-h-[50vh] overflow-y-auto custom-scrollbar">
            <div
              className={`transition-all duration-300 ${
                slideDirection === 'slide-left' ? 'opacity-0 -translate-x-8' :
                slideDirection === 'slide-right' ? 'opacity-0 translate-x-8' :
                slideDirection === 'slide-in-right' ? 'opacity-100 translate-x-0' :
                slideDirection === 'slide-in-left' ? 'opacity-100 translate-x-0' :
                'opacity-100 translate-x-0'
              }`}
            >
              <RichTextContent content={currentItem?.isi_berita || ''} />
            </div>

            {/* Tags */}
            {Array.isArray(currentItem?.cloud_tags) && currentItem.cloud_tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                {currentItem.cloud_tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-text-muted"
                  >
                    <Tag size={10} />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Footer with navigation */}
          {informasiList.length > 1 && (
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <button
                  onClick={handlePrev}
                  disabled={isAnimating}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-text-muted hover:text-primary hover:bg-primary/5 transition-colors disabled:opacity-50"
                >
                  <ChevronLeft size={16} />
                  Sebelumnya
                </button>

                {/* Dot indicators */}
                <div className="flex items-center gap-2">
                  {informasiList.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => goToSlide(idx)}
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        idx === currentIndex
                          ? 'bg-primary w-6'
                          : 'bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500'
                      }`}
                    />
                  ))}
                  <span className="text-xs text-text-muted ml-2">
                    {currentIndex + 1}/{informasiList.length}
                  </span>
                </div>

                <button
                  onClick={handleNext}
                  disabled={isAnimating}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/5 transition-colors disabled:opacity-50"
                >
                  Selanjutnya
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Inline styles for animations */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes popupIn {
          from { opacity: 0; transform: scale(0.95) translateY(10px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
        .animate-popup-in {
          animation: popupIn 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
    </div>,
    document.body
  );
};

export default InformasiPopup;
