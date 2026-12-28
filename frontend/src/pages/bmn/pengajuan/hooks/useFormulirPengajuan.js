import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LAYANAN } from '../../../../constants/bmnDemo';
import { getDraft, kirimPengajuan, nomorBerikutnya, simpanDraft } from '../../../../services/bmn/pengajuanService';
import { showAlert } from '../../../../lib/sweetalert';
import { useBmnAksi, useBmnPeran } from '../../shared/hooks/useBmn';
import { periksaFormulir } from '../utils/periksaFormulir';

const JEDA_SIMPAN_MS = 800;

const BARANG_KOSONG = { daftar_barang_ids: [], kondisi_kembali: {}, nama_barang: '', merk_tipe: '', kategori: 'tik', jumlah: 1, foto_barang: null, foto_nup: null };

const formAwal = (profil, params) => {
  const jenis = LAYANAN.some((l) => l.key === params.get('jenis')) ? params.get('jenis') : '';
  const barang = Number(params.get('barang'));
  return {
    ...BARANG_KOSONG,
    jenis_pengajuan: jenis,
    daftar_barang_ids: jenis && barang ? [barang] : [],
    dibuat_oleh_nip: profil.nip,
    pemohon_nama: profil.nama,
    pemohon_nip_baru: profil.nip,
    keperluan: '',
    target_pemegang_nama: '',
    target_pemegang_nip: '',
    target_lokasi: '',
    file_lampiran: null,
  };
};

/**
 * State Formulir Pengajuan BMN: simpan draft otomatis, pemulihan draft, pemeriksaan, dan pengiriman.
 */
const useFormulirPengajuan = ({ onTerkirim }) => {
  const { profil } = useBmnPeran();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(() => formAwal(profil, searchParams));
  const [nomor, setNomor] = useState(nomorBerikutnya);
  const [errors, setErrors] = useState({});
  // status: null (belum ada perubahan), 'menyimpan', 'gagal', atau waktu tersimpan
  const [statusDraft, setStatusDraft] = useState(null);
  const [memuat, setMemuat] = useState(Boolean(searchParams.get('draft')));

  const draftId = useRef(null);
  const menunggu = useRef(null);
  const timer = useRef(null);
  // Penyimpanan dijalankan berurutan agar draft baru tidak dibuat dua kali
  const antrean = useRef(Promise.resolve());

  const simpan = useCallback(() => {
    clearTimeout(timer.current);
    const data = menunggu.current;
    if (!data) return antrean.current;
    menunggu.current = null;
    antrean.current = antrean.current.then(async () => {
      try {
        const { data: draft } = await simpanDraft(draftId.current, data);
        draftId.current = draft.id;
        setNomor(draft.nomor_pengajuan);
        // Bila ada ketikan baru selama menyimpan, statusnya tetap 'menyimpan'
        if (!menunggu.current) setStatusDraft(new Date());
        queryClient.invalidateQueries({ queryKey: ['bmn'] });
      } catch (error) {
        console.error('Draft pengajuan gagal disimpan:', error);
        setStatusDraft('gagal');
      }
    });
    return antrean.current;
  }, [queryClient]);

  const ubah = (ubahan) => {
    const baru = { ...form, ...ubahan };
    setForm(baru);
    setErrors((lama) => Object.fromEntries(Object.entries(lama).filter(([key]) => !(key in ubahan))));
    if (!baru.jenis_pengajuan) return;
    menunggu.current = baru;
    setStatusDraft('menyimpan');
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await simpan();
      if (draftId.current) setSearchParams({ draft: draftId.current }, { replace: true });
    }, JEDA_SIMPAN_MS);
  };

  const pilihLayanan = (jenis) => {
    if (jenis !== form.jenis_pengajuan) ubah({ ...BARANG_KOSONG, jenis_pengajuan: jenis });
  };

  // Memulihkan draft dari alamat halaman, sekali saat dibuka
  useEffect(() => {
    const id = searchParams.get('draft');
    if (!id || draftId.current) return undefined;
    let batal = false;
    getDraft(id)
      .then(({ data }) => {
        if (batal) return;
        draftId.current = data.id;
        setNomor(data.nomor_pengajuan);
        setForm((awal) =>
          Object.fromEntries(Object.keys(awal).map((key) => [key, data[key] ?? awal[key]]))
        );
      })
      .catch((error) => {
        if (batal) return;
        showAlert.warning(`${error.message} Formulir baru dibuka.`);
        setSearchParams({}, { replace: true });
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });
    return () => { batal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Perubahan terakhir tetap disimpan bila halaman ditinggalkan sebelum jeda selesai
  useEffect(() => () => { simpan(); }, [simpan]);

  const { jalankan, proses } = useBmnAksi(() => kirimPengajuan(draftId.current, form), { onSuccess: onTerkirim });

  const kirim = async () => {
    const temuan = periksaFormulir(form);
    setErrors(temuan);
    if (Object.keys(temuan).length > 0) {
      showAlert.warning({ title: 'Formulir belum lengkap', text: 'Lengkapi bagian berikut:', details: Object.values(temuan) });
      return;
    }
    clearTimeout(timer.current);
    menunggu.current = null;
    await antrean.current;
    await jalankan();
  };

  return { form, ubah, pilihLayanan, nomor, errors, statusDraft, memuat, kirim, proses };
};

export default useFormulirPengajuan;
