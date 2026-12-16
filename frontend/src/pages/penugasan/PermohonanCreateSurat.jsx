import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2, FilePlus } from 'lucide-react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Input from '../../components/ui/Input';
import { showAlert } from '../../lib/sweetalert';
import { permohonanListKey, getPermohonanDetail, createSuratFromPermohonan } from '../../services/perjalananDinasService';
import { groupPelaksanasByBlock } from '../../lib/pelaksanaUtils';
import { formatDateRange } from '../../lib/dateUtils';

const PermohonanCreateSurat = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { slug } = useParams();

  const [submitting, setSubmitting] = useState(false);
  const [permohonan, setPermohonan] = useState(null);
  const [pelaksanaGroups, setPelaksanaGroups] = useState([]);
  const [formData, setFormData] = useState({
    tgl_surat: new Date().toISOString().split('T')[0],
    menimbang: ''
  });
  const [mengingatItems, setMengingatItems] = useState(['']);

  useEffect(() => {
    const fetchInitial = async () => {
      if (!slug) return;
      try {
        const detailRes = await getPermohonanDetail(slug);
        const data = detailRes.data || detailRes;
        setPermohonan(data);

        const rawPelaksanas = Array.isArray(data.pelaksanas) ? data.pelaksanas : [];
        const grouped = groupPelaksanasByBlock(rawPelaksanas);
        grouped.sort((a, b) => {
          const da = new Date(a.tgl_berangkat || 0);
          const db = new Date(b.tgl_berangkat || 0);
          return da - db;
        });
        setPelaksanaGroups(grouped);

        setFormData(prev => ({
          ...prev,
          menimbang: data.menimbang || ''
        }));

        const rawMengingat = data.mengingat;
        let items = [];

        if (Array.isArray(rawMengingat)) {
          items = rawMengingat;
        } else if (typeof rawMengingat === 'string') {
          try {
            const parsed = JSON.parse(rawMengingat);
            if (Array.isArray(parsed)) {
              items = parsed;
            } else {
              items = rawMengingat
                .split(/\r?\n/)
                .map(x => x.trim())
                .filter(Boolean);
            }
          } catch {
            items = rawMengingat
              .split(/\r?\n/)
              .map(x => x.trim())
              .filter(Boolean);
          }
        }

        setMengingatItems(items.length ? items : ['']);
      } catch (error) {
        console.error('Failed to fetch permohonan for surat:', error);
        showAlert.error('Gagal mengambil data permohonan');
      }
    };

    fetchInitial();
  }, [slug]);

  const handleChange = e => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!slug) return;
    if (!permohonan) return;
    setSubmitting(true);
    try {
      const mengingatArray = mengingatItems
        .map(item => item.trim())
        .filter(Boolean);

      const payload = {
        ...formData,
        mengingat: mengingatArray
      };

      await createSuratFromPermohonan(slug, payload);
      void queryClient.invalidateQueries({ queryKey: permohonanListKey });
      showAlert.success('Surat tugas berhasil dibuat');
      navigate('/penugasan/surat-tugas');
    } catch (error) {
      console.error('Create surat from permohonan failed:', error);
      showAlert.error('Gagal membuat surat tugas dari permohonan');
    } finally {
      setSubmitting(false);
    }
  };

  if (!permohonan) {
    return (
      <Layout>
        <PageLoading visible={true} message="Memuat data permohonan..." />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <PageHeader
          icon={<FilePlus size={22} />}
          title="Buat Surat Tugas dari Permohonan"
          subtitle="Prefill dari permohonan, silakan sesuaikan sebelum membuat surat tugas."
          breadcrumbItems={[
            { label: 'Home', to: '/', icon: 'home' },
            { label: 'Penugasan', to: '#' },
            { label: 'Permohonan', to: '/penugasan/permohonan' },
            { label: 'Buat Surat Tugas', to: '#' }
          ]}
        />

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6 text-sm">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tanggal Surat
                  </label>
                  <Input
                    type="date"
                    name="tgl_surat"
                    required
                    value={formData.tgl_surat}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Menimbang
                  </label>
                  <textarea
                    name="menimbang"
                    rows={3}
                    maxLength={2000}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                    value={formData.menimbang}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Mengingat
                    </label>
                    <Button
                      type="button"
                      className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md"
                      aria-label="Tambah Mengingat"
                      onClick={() => setMengingatItems(prev => [...prev, ''])}
                    >
                      <Plus size={14} />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {mengingatItems.map((item, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          type="text"
                          className="flex-1"
                          value={item}
                          onChange={e => {
                            const value = e.target.value;
                            setMengingatItems(prev => {
                              const next = [...prev];
                              next[index] = value;
                              return next;
                            });
                          }}
                        />
                        {mengingatItems.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            className="p-2"
                            aria-label="Hapus Mengingat"
                            onClick={() =>
                              setMengingatItems(prev =>
                                prev.filter((_, i) => i !== index)
                              )
                            }
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
                <div className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-3">
                  Informasi Permohonan
                </div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Data diambil dari permohonan yang sudah disetujui.
                </div>
                <div className="space-y-4 text-gray-800 dark:text-gray-100">
                  <div className="border border-gray-100 dark:border-gray-700 rounded-lg overflow-hidden">
                    <table className="w-full">
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                        <tr>
                          <td className="px-3 py-2 w-32 font-medium text-gray-700 dark:text-gray-200 align-top">
                            Judul
                          </td>
                          <td className="px-3 py-2 align-top">
                            {permohonan.judul || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-200 align-top">
                            Tujuan
                          </td>
                          <td className="px-3 py-2 align-top">
                            {permohonan.tujuan_kegiatan || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 font-medium text-gray-700 dark:text-gray-200 align-top">
                            Biaya
                          </td>
                          <td className="px-3 py-2 align-top">
                            {(() => {
                              const sumber = permohonan.sumber_anggaran || '';
                              const kode = permohonan.kode_anggaran || '';
                              if (!sumber.trim() && !kode.trim()) {
                                return 'Tidak ada pembebanan';
                              }
                              const parts = [];
                              if (sumber.trim()) parts.push(sumber.trim());
                              if (kode.trim()) parts.push(kode.trim());
                              return parts.join(' - ');
                            })()}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                    <div className="mt-2">
                    <div className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-2">
                      Pelaksana Tugas
                    </div>
                    <div className="overflow-x-auto border border-gray-200 dark:border-gray-700 rounded-lg">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-gray-100 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-300">
                          <tr>
                            <th className="px-3 py-2 w-8 text-center">No</th>
                            <th className="px-3 py-2">Pelaksana</th>
                            <th className="px-3 py-2">Lokasi Tujuan</th>
                            <th className="px-3 py-2">Waktu</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-100 dark:divide-gray-700">
                          {pelaksanaGroups.length === 0 ? (
                            <tr>
                              <td
                                colSpan={4}
                                className="px-3 py-3 text-center text-gray-500 dark:text-gray-400"
                              >
                                Belum ada pelaksana tercatat.
                              </td>
                            </tr>
                          ) : (
                            pelaksanaGroups.map((item, index) => {
                              const nama = item.pelaksana_label || '-';
                              const lokasi = item.tujuan_lainnya || '-';
                              const waktuLabel = formatDateRange(
                                item.tgl_berangkat,
                                item.tgl_pulang
                              );

                              return (
                                <tr key={index}>
                                  <td className="px-3 py-2 text-center align-top">
                                    {index + 1}
                                  </td>
                                  <td className="px-3 py-2 align-top">
                                    {nama}
                                  </td>
                                  <td className="px-3 py-2 align-top">
                                    {lokasi || '-'}
                                  </td>
                                  <td className="px-3 py-2 align-top">
                                    {waktuLabel}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/perjalanan-dinas/permohonan')}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                leftIcon={<span className="material-symbols-outlined text-[18px] leading-none">arrow_upward</span>}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Buat Surat Tugas
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Layout>
  );
};

export default PermohonanCreateSurat;
