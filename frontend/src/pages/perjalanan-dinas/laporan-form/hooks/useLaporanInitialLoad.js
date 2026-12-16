import { useEffect } from 'react';
import {
  getEligibleSuratTugasForLaporan,
  getLaporanDetail,
} from '../../../../services/perjalananDinasService';
import { DEFAULT_AGENDA_TEMPLATE } from './useLaporanForm';

/**
 * Custom Hook useLaporanInitialLoad
 * Mengelola pemuatan opsi Surat Tugas eligible dan deserialisasi data laporan saat edit
 */
export const useLaporanInitialLoad = ({
  mode,
  laporanId,
  laporanSlug,
  paramsId,
  paramsSlug,
  initialData,
  setFormData,
  setSelectedST,
  setSuratTugasOptions,
  setKetuaTimOptions,
  setPelaksanaOptions,
  setSelectedPelaksanaId,
  setPelaksanaChecklist,
  setPejabatList,
  setPhotos,
  setDeletedPhotoIds,
  setBiayaItems,
}) => {
  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const stRes = await getEligibleSuratTugasForLaporan({ per_page: 100 });
        const dataPayload = stRes?.data;
        const stData = Array.isArray(dataPayload?.data)
          ? dataPayload.data
          : Array.isArray(dataPayload)
          ? dataPayload
          : Array.isArray(stRes)
          ? stRes
          : [];

        const ketuaList = Array.isArray(stRes?.ketua_tim)
          ? stRes.ketua_tim
          : Array.isArray(dataPayload?.ketua_tim)
          ? dataPayload.ketua_tim
          : [];

        setSuratTugasOptions((prev) => {
          const existing = Array.isArray(prev) ? prev : [];
          const stDataIds = new Set(stData.map((item) => item.id));
          return [...existing.filter((e) => !stDataIds.has(e.id)), ...stData];
        });
        setKetuaTimOptions(ketuaList);
      } catch (error) {
        console.error('Failed to fetch options:', error);
        if (error?.response?.status === 403) {
          setSuratTugasOptions([]);
          setKetuaTimOptions([]);
        }
      }
    };
    fetchOptions();
  }, [setSuratTugasOptions, setKetuaTimOptions]);

  useEffect(() => {
    const loadInitial = async () => {
      const effectiveId = laporanId || laporanSlug || paramsId || paramsSlug;
      if (mode !== 'edit' || !effectiveId) return;
      try {
        let data = initialData || null;
        if (!data) {
          data = await getLaporanDetail(effectiveId);
        }

        const suratTugasDataRaw = data.surat_tugas || data.suratTugas || null;
        let suratTugasData = suratTugasDataRaw
          ? {
              ...suratTugasDataRaw,
              no_surat: suratTugasDataRaw.nomor_surat || suratTugasDataRaw.no_surat || '-',
              sumber_anggaran: suratTugasDataRaw.sumber_anggaran || data.sumber_anggaran || '',
            }
          : null;

        if (suratTugasData) {
          const pelaksanasFromData =
            (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0 && data.pelaksanas) ||
            (Array.isArray(data.pelaksana) && data.pelaksana.length > 0 && data.pelaksana) ||
            null;

          if (pelaksanasFromData) {
            suratTugasData = { ...suratTugasData, pelaksanas: pelaksanasFromData };
          }
        }

        let autoKetuaTimId = data.ketua_tim_nip_baru;
        if (!autoKetuaTimId && suratTugasData && Array.isArray(suratTugasData.pelaksanas)) {
          const ketua = suratTugasData.pelaksanas.find((p) => p.is_ketua_tim);
          if (ketua) {
            autoKetuaTimId = String(
              ketua.nip_nik ?? ketua.pegawai_nip_baru ?? ketua.pegawai?.nip_baru ?? ketua.id ?? ''
            );
          }
        }

        setFormData((prev) => ({
          ...prev,
          surat_tugas_id:
            data.surat_tugas_id ||
            (suratTugasData && (suratTugasData.id || suratTugasData.surat_tugas_id)) ||
            prev.surat_tugas_id,
          pembuat_laporan_nip_baru: data.pembuat_laporan_nip_baru || prev.pembuat_laporan_nip_baru,
          ketua_tim_nip_baru: autoKetuaTimId || prev.ketua_tim_nip_baru,
          agenda: data.agenda || DEFAULT_AGENDA_TEMPLATE,
          status_laporan: data.status_laporan || data.status || 'draft',
        }));

        if (suratTugasData) {
          setSelectedST(suratTugasData);
          setSuratTugasOptions((prev) => {
            const base = Array.isArray(prev) ? prev : [];
            const existsIndex = base.findIndex((opt) => opt.id == suratTugasData.id);
            if (existsIndex >= 0) {
              const newList = [...base];
              newList[existsIndex] = { ...newList[existsIndex], ...suratTugasData };
              return newList;
            }
            return [suratTugasData, ...base];
          });

          let pelaksanaRaw = [];
          if (Array.isArray(data.pelaksanas) && data.pelaksanas.length > 0) {
            pelaksanaRaw = data.pelaksanas;
          } else if (Array.isArray(data.pelaksana) && data.pelaksana.length > 0) {
            pelaksanaRaw = data.pelaksana;
          } else if (Array.isArray(suratTugasData.pelaksanas) && suratTugasData.pelaksanas.length > 0) {
            pelaksanaRaw = suratTugasData.pelaksanas;
          } else if (Array.isArray(suratTugasData.pelaksana) && suratTugasData.pelaksana.length > 0) {
            pelaksanaRaw = suratTugasData.pelaksana;
          }

          if (pelaksanaRaw.length > 0) {
            const mappedPelaksana = pelaksanaRaw.map((p) => {
              if (p.nama && p.tipe && !p.pegawai && !p.mitra) {
                return { id: String(p.id), label: p.nama, refId: p.id };
              }
              const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
              const sumber = isPegawai ? p.pegawai || {} : p.mitra || {};
              const directName = p.nama || p.nama_gelar || p.name || '';
              const relatedName = sumber.nama || sumber.nama_gelar || '';
              const name = directName || relatedName || 'Unknown';
              const primaryId = p.id != null ? p.id : p.nip_nik || name;
              return { id: String(primaryId), label: name, refId: p.id || p.nip_nik || null };
            });

            setPelaksanaOptions(mappedPelaksana);
            setSelectedPelaksanaId(mappedPelaksana[0]?.id || '');

            const checklist = pelaksanaRaw.map((p) => {
              const isPegawai = p.tipe_pelaksana === 'Organik' || !!p.pegawai;
              const sumber = isPegawai ? p.pegawai || {} : p.mitra || {};
              const directName = p.nama || p.nama_gelar || p.name || '';
              const relatedName = sumber.nama || sumber.nama_gelar || '';
              const name = directName || relatedName || 'Unknown';
              const tipe = p.tipe_pelaksana || (p.pegawai ? 'Organik' : p.mitra ? 'Mitra' : '-');
              const alasan =
                p.alasan_tidak_berangkat ||
                p.keterangan?.alasan_tidak_berangkat ||
                p.keterangan?.alasan ||
                (typeof p.keterangan === 'string' ? p.keterangan : '');
              return {
                id: p.id,
                nama: name,
                tipe,
                is_ketua_tim: !!p.is_ketua_tim,
                status_kehadiran:
                  p.status_kehadiran !== undefined && p.status_kehadiran !== null
                    ? p.status_kehadiran
                      ? 1
                      : 0
                    : 0,
                alasan: alasan || '',
              };
            });
            setPelaksanaChecklist(checklist);
          }
        }

        // Parse Daftar Pejabat
        const pejabatRaw = data.daftar_pejabat || data.pejabat_list || data.pejabat;
        if (Array.isArray(pejabatRaw)) {
          const mappedPejabat = pejabatRaw
            .map((item) =>
              typeof item === 'string'
                ? item
                : item?.nama_gelar || item?.nama || item?.nama_pejabat || item?.label || ''
            )
            .filter(Boolean);
          setPejabatList(mappedPejabat.length > 0 ? mappedPejabat : ['']);
        }

        // Parse Foto
        const photosRaw = data.fotos || data.photos || [];
        if (Array.isArray(photosRaw) && photosRaw.length > 0) {
          const baseUrl = import.meta.env.VITE_API_BASE_URL || '';
          setPhotos(
            photosRaw.map((p) => {
              const id = p.id;
              const apiPath = id ? `/perjalanan-dinas/laporan-foto/${id}/view` : '';
              const preview = apiPath
                ? baseUrl
                  ? `${baseUrl.replace(/\/+$/, '')}${apiPath}`
                  : `/api${apiPath}`
                : '';
              return { id: p.id, file: null, preview, caption: p.caption || p.keterangan || '' };
            })
          );
          setDeletedPhotoIds([]);
        }

        // Parse Rincian Biaya
        const rincianRaw = data.rincian_biaya || data.rincianBiaya || data.biaya || data.rincian_biayas || [];
        let rincianList = [];
        if (Array.isArray(rincianRaw)) {
          rincianList = rincianRaw;
        } else if (typeof rincianRaw === 'string') {
          try {
            const parsed = JSON.parse(rincianRaw);
            if (Array.isArray(parsed)) rincianList = parsed;
          } catch {
            rincianList = [];
          }
        }

        if (rincianList.length > 0) {
          const regulerRincianList = rincianList.filter(
            (item) => (item.created_category || item.createdCategory || '').toString().toLowerCase() === 'reguler'
          );

          setBiayaItems(
            regulerRincianList.map((item, index) => {
              const jenis = item.jenis_biaya || item.jenis || '-';
              const pelaksanaId = item.pelaksana_id || item.pelaksanaId || '';
              const totalRaw = item.biaya || item.total || item.total_biaya || 0;
              const jumlahRaw = item.jumlah ?? item.quantity ?? item.jumlah_hari ?? item.jumlah_kali ?? null;
              const satuanRaw = item.satuan ?? item.unit ?? item.unit_amount ?? null;

              let existingFiles = [];
              const buktiRaw = item.bukti_file ?? item.buktiFiles ?? item.bukti_files ?? null;
              if (buktiRaw) {
                if (typeof buktiRaw === 'string') {
                  try {
                    const parsed = JSON.parse(buktiRaw);
                    if (Array.isArray(parsed)) existingFiles = parsed;
                  } catch {
                    existingFiles = [];
                  }
                } else if (Array.isArray(buktiRaw)) {
                  existingFiles = buktiRaw;
                }
              }

              return {
                id: item.id || index + 1,
                pelaksanaId: pelaksanaId ? String(pelaksanaId) : '',
                pelaksanaLabel: item.pelaksanaLabel || item.pelaksana_nama || '',
                jenis,
                jumlah: jumlahRaw != null ? String(jumlahRaw) : '',
                satuan: satuanRaw != null ? String(satuanRaw) : '',
                total: Number(totalRaw || 0),
                keterangan: item.keterangan ?? '',
                files: [],
                existingFiles,
              };
            })
          );
        }
      } catch (e) {
        console.error('Failed to load laporan for edit:', e);
      }
    };

    loadInitial();
  }, [mode, laporanId, laporanSlug, paramsId, paramsSlug, initialData]);
};
