import React, { useState } from 'react';
import { X } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import FormField, { TextArea } from '../../shared/FormField';

/**
 * Kerangka modal konfirmasi dengan satu isian catatan.
 *
 * @param {string} [awal] - Isi awal catatan
 * @param {(teks: string) => void} [onKetik] - Dipanggil saat catatan berubah
 */
const CatatanModal = ({ title, label, wajib, intent = 'submit', icon, tombol, proses, onKirim, onClose, valid = true, awal = '', onKetik, children }) => {
  const [catatan, setCatatan] = useState(awal);
  const ubah = (teks) => { setCatatan(teks); onKetik?.(teks); };
  return (
    <Modal isOpen onClose={onClose} title={title} size="md">
      <form onSubmit={(e) => { e.preventDefault(); onKirim(catatan); }} className="space-y-4">
        {children}
        <FormField label={label} required={wajib} htmlFor="catatan-aksi">
          <TextArea id="catatan-aksi" required={wajib} value={catatan} onChange={(e) => ubah(e.target.value)} />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" intent="cancel" leftIcon={<X size={16} />} onClick={onClose}>Batal</Button>
          <Button type="submit" intent={intent} leftIcon={icon} disabled={proses || !valid || (wajib && !catatan.trim())}>{tombol}</Button>
        </div>
      </form>
    </Modal>
  );
};

export default CatatanModal;
