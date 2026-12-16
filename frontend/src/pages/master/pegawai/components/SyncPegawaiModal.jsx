import React, { useState, useMemo } from 'react';
import { RefreshCw, Upload, FileJson, X, CloudDownload, AlertTriangle, ExternalLink } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';

const WAWAI_OPEN_URL = import.meta.env.VITE_PEGAWAI_SYNC_URL || '';

/**
 * Mengekstrak array data pegawai dari berbagai struktur JSON Wawai
 * ({ raw_data: [...] }, { data: [...] }, atau array langsung).
 */
const parseWawaiJson = (rawText) => {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return { rows: [], error: null };

  try {
    const parsed = JSON.parse(trimmed);
    let rows = [];
    if (Array.isArray(parsed)) rows = parsed;
    else if (Array.isArray(parsed?.raw_data)) rows = parsed.raw_data;
    else if (Array.isArray(parsed?.data?.raw_data)) rows = parsed.data.raw_data;
    else if (Array.isArray(parsed?.data?.data)) rows = parsed.data.data;
    else if (Array.isArray(parsed?.data)) rows = parsed.data;
    else return { rows: [], error: 'Struktur JSON tidak memiliki array raw_data atau data.' };

    const validRows = rows.filter((r) => r && typeof r === 'object' && (r.nip_baru || r.nip));
    return { rows: validRows, error: validRows.length === 0 ? 'Tidak ditemukan baris pegawai dengan nip_baru.' : null };
  } catch {
    return { rows: [], error: 'Format JSON tidak valid. Pastikan seluruh isi JSON tersalin dengan benar.' };
  }
};

/**
 * Modal Sinkronisasi Data Pegawai Wawai (mode Otomatis Server maupun Upload/Paste JSON).
 */
const SyncPegawaiModal = ({ isOpen, onClose, loading, onSyncAuto, onSyncRows }) => {
  const [tab, setTab] = useState('auto');
  const [jsonText, setJsonText] = useState('');
  const [fileName, setFileName] = useState('');

  const { rows: parsedRows, error: parseError } = useMemo(() => parseWawaiJson(jsonText), [jsonText]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setJsonText(text);
  };

  const handleClose = () => {
    if (loading) return;
    setJsonText('');
    setFileName('');
    onClose();
  };

  const handleSubmitJson = () => {
    if (parsedRows.length === 0) return;
    onSyncRows(parsedRows, () => {
      setJsonText('');
      setFileName('');
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Sinkronisasi Data Pegawai Wawai" maxWidth="max-w-2xl">
      <div className="space-y-4">
        {/* Pilihan Metode Sinkronisasi */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 dark:bg-gray-800">
          <button
            type="button"
            onClick={() => setTab('auto')}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tab === 'auto'
                ? 'bg-white text-emerald-700 shadow-xs dark:bg-gray-700 dark:text-emerald-300'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
            }`}
          >
            <CloudDownload size={15} />
            Ambil dari Browser (Client)
          </button>
          <button
            type="button"
            onClick={() => setTab('json')}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tab === 'json'
                ? 'bg-white text-emerald-700 shadow-xs dark:bg-gray-700 dark:text-emerald-300'
                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400'
            }`}
          >
            <FileJson size={15} />
            Upload / Paste JSON Wawai
          </button>
        </div>

        {tab === 'json' ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-900/20 dark:text-amber-200">
              <div className="flex items-start gap-2">
                <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                <p>
                  Gunakan metode ini jika server hosting diblokir DNS Sinkhole ke API Wawai. Buka URL API Wawai di browser Anda, simpan sebagai file <code>.json</code> atau salin seluruh JSON-nya, lalu unggah/tempel di bawah ini.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {WAWAI_OPEN_URL && (
                <a
                  href={WAWAI_OPEN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 dark:border-sky-700 dark:bg-sky-900/30 dark:text-sky-300"
                >
                  <ExternalLink size={14} />
                  1. Buka JSON Wawai
                </a>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-emerald-400 bg-emerald-50/60 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100/70 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                <Upload size={14} />
                Pilih File JSON (.json)
                <input type="file" accept=".json,application/json,text/plain" className="hidden" onChange={handleFileChange} />
              </label>
              {fileName && <span className="text-xs text-gray-500 dark:text-gray-400">{fileName}</span>}
              {parsedRows.length > 0 && (
                <span className="ml-auto rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                  Terdeteksi {parsedRows.length} data pegawai
                </span>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-300">
                Atau tempel (paste) JSON respons API Wawai di sini:
              </label>
              <textarea
                rows={7}
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                placeholder={'{\n  "success": true,\n  "total": 554,\n  "raw_data": [ ... ]\n}'}
                className="w-full rounded-xl border border-gray-300 bg-white p-3 font-mono text-xs text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
              />
              {parseError && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{parseError}</p>}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={loading} leftIcon={<X size={14} />}>
                Batal
              </Button>
              <Button
                type="button"
                onClick={handleSubmitJson}
                disabled={loading || parsedRows.length === 0}
                intent="submit"
                leftIcon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
              >
                {loading ? 'Menyinkronkan...' : `Sinkronkan (${parsedRows.length} Pegawai)`}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Browser Anda akan langsung mengambil data JSON pegawai dari <code>VITE_PEGAWAI_SYNC_URL</code> (Wawai), lalu mengirimkan hasilnya ke backend GAWI untuk memperbarui data pegawai, foto profil, dan satuan kerja.
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Jika browser diblokir CORS oleh server Wawai, gunakan tab <strong>Upload / Paste JSON Wawai</strong>.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={handleClose} disabled={loading} leftIcon={<X size={14} />}>
                Batal
              </Button>
              <Button
                type="button"
                onClick={onSyncAuto}
                disabled={loading}
                intent="submit"
                leftIcon={<RefreshCw size={14} className={loading ? 'animate-spin' : ''} />}
              >
                {loading ? 'Menyinkronkan...' : 'Ambil & Sinkronkan'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default SyncPegawaiModal;
