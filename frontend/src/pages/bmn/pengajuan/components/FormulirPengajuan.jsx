import React from 'react';
import { ArrowLeft, CloudCheck, Send } from 'lucide-react';
import Button from '../../../../components/ui/Button';
import Card from '../../../../components/ui/Card';
import { JENIS, LAYANAN } from '../../../../constants/bmn';
import BerkasUpload from '../../shared/BerkasUpload';
import FormField, { TextArea } from '../../shared/FormField';
import useFormulirPengajuan from '../hooks/useFormulirPengajuan';
import LayananCards from './LayananCards';
import PemohonSection from './PemohonSection';
import BarangPicker from './BarangPicker';
import FotoPerbaikanSection from './FotoPerbaikanSection';
import PengembalianSection from './PengembalianSection';
import PenyerahanSection from './PenyerahanSection';
import UsulanSection from './UsulanSection';

const LABEL_KEPERLUAN = {
  [JENIS.PEMELIHARAAN]: ['Keluhan / kerusakan', 'Misalnya: layar berkedip saat dinyalakan'],
  [JENIS.PENGEMBALIAN]: ['Catatan pengembalian', 'Misalnya: kegiatan sudah selesai'],
  [JENIS.PENGADAAN]: ['Alasan kebutuhan', 'Misalnya: jumlah perangkat belum mencukupi'],
};

const Bagian = ({ nomor, judul, children }) => (
  <Card>
    <h2 className="flex items-center gap-3 mb-4 text-base font-semibold text-gray-900 dark:text-white">
      <span className="size-7 shrink-0 rounded-full bg-primary text-white text-sm flex items-center justify-center">{nomor}</span>
      {judul}
    </h2>
    {children}
  </Card>
);

const BagianBarang = ({ form, ubah, errors, layanan }) => {
  if (layanan.key === JENIS.PENGADAAN) return <UsulanSection form={form} ubah={ubah} errors={errors} />;
  if (layanan.key === JENIS.PENGEMBALIAN) return <PengembalianSection form={form} ubah={ubah} errors={errors} />;
  return (
    <div className="space-y-5">
      {layanan.key === JENIS.PENYERAHAN && <PenyerahanSection form={form} ubah={ubah} errors={errors} />}
      <BarangPicker
        jenis={layanan.key}
        banyak={layanan.banyak}
        ids={form.daftar_barang_ids}
        // Foto bukti milik barang sebelumnya tidak boleh terbawa ke barang lain
        onChange={(ids) => ubah({ daftar_barang_ids: ids, foto_barang: null, foto_nup: null })}
        error={errors.daftar_barang_ids}
      />
    </div>
  );
};

const FormulirPengajuan = ({ onTerkirim, onKembali }) => {
  const { form, ubah, pilihLayanan, nomor, errors, statusDraft, memuat, kirim, proses } = useFormulirPengajuan({ onTerkirim });
  const layanan = LAYANAN.find((l) => l.key === form.jenis_pengajuan);
  const [labelKeperluan, contohKeperluan] = LABEL_KEPERLUAN[form.jenis_pengajuan] ?? ['Keperluan', 'Misalnya: rapat koordinasi'];

  if (memuat) return <Card className="py-14 text-center text-sm text-gray-500">Memuat draft...</Card>;

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); kirim(); }} className="space-y-5">
      <Bagian nomor={1} judul="Jenis layanan">
        <LayananCards value={form.jenis_pengajuan} onChange={pilihLayanan} error={errors.jenis_pengajuan} />
      </Bagian>

      {layanan && (
        <>
          <Bagian nomor={2} judul="Pemohon">
            <PemohonSection form={form} ubah={ubah} nomor={nomor} error={errors.pemohon_nip_baru} />
          </Bagian>
          <Bagian nomor={3} judul={layanan.key === JENIS.PENGADAAN ? 'Barang yang diusulkan' : 'Barang'}>
            <BagianBarang form={form} ubah={ubah} errors={errors} layanan={layanan} />
          </Bagian>
          <Bagian nomor={4} judul="Keterangan">
            <div className="space-y-4">
              <FormField label={labelKeperluan} required htmlFor="keperluan" error={errors.keperluan}>
                <TextArea id="keperluan" value={form.keperluan} onChange={(e) => ubah({ keperluan: e.target.value })} placeholder={contohKeperluan} />
              </FormField>
              {layanan.key === JENIS.PEMELIHARAAN && <FotoPerbaikanSection form={form} ubah={ubah} errors={errors} />}
              <BerkasUpload label="Lampiran (opsional)" jenis="dokumen" value={form.file_lampiran} error={errors.file_lampiran} onChange={(file_lampiran) => ubah({ file_lampiran })} />
            </div>
          </Bagian>
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <p aria-live="polite" className="mr-auto flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          {statusDraft === 'menyimpan' && 'Menyimpan draft...'}
          {statusDraft === 'gagal' && 'Draft gagal disimpan. Ubah isian untuk mencoba lagi.'}
          {statusDraft instanceof Date && (
            <>
              <CloudCheck size={16} className="text-emerald-600" />
              Draft tersimpan pukul {statusDraft.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
            </>
          )}
        </p>
        <Button type="button" intent="cancel" leftIcon={<ArrowLeft size={16} />} onClick={onKembali}>Kembali</Button>
        <Button type="submit" intent="submit" leftIcon={<Send size={16} />} disabled={!layanan || proses}>Kirim Pengajuan</Button>
      </div>
    </form>
  );
};

export default FormulirPengajuan;
