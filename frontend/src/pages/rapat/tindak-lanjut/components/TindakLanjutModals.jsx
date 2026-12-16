import React from 'react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import Select from '../../../../components/ui/Select';

export const TindakLanjutModals = ({
  editingItem,
  onCloseEdit,
  formData,
  setFormData,
  onSubmitEdit,
  picModalItem,
  onClosePic,
  picFormData,
  setPicFormData,
  onSubmitPic,
  picSaving
}) => {
  return (
    <>
      {/* Modal Edit Detail */}
      <Modal
        isOpen={!!editingItem}
        onClose={onCloseEdit}
        title="Edit Tindak Lanjut"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitEdit();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-sm font-medium mb-1">Uraian</label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
              rows={3}
              value={formData.uraian}
              onChange={(e) => setFormData({ ...formData, uraian: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <Select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="belum">Belum Dikerjakan</option>
              <option value="sedang">Sedang Dikerjakan</option>
              <option value="selesai">Selesai</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Progress (%)</label>
            <Input
              type="number"
              min="0"
              max="100"
              value={formData.progress}
              onChange={(e) => setFormData({ ...formData, progress: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Catatan</label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
              rows={2}
              value={formData.catatan}
              onChange={(e) => setFormData({ ...formData, catatan: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCloseEdit}>
              Batal
            </Button>
            <Button type="submit" intent="submit">
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Update Progres PIC */}
      <Modal
        isOpen={!!picModalItem}
        onClose={onClosePic}
        title="Update Progres Tindak Lanjut"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitPic();
          }}
          className="space-y-4"
        >
          <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-xs space-y-1">
            <div className="font-semibold text-text-main text-sm">
              {picModalItem?.rapat_booking?.nama_kegiatan || 'Rapat'}
            </div>
            <div className="text-text-muted">{picModalItem?.uraian}</div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <Select
              value={picFormData.status}
              onChange={(e) => setPicFormData({ ...picFormData, status: e.target.value })}
            >
              <option value="sedang">Sedang Dikerjakan</option>
              <option value="selesai">Selesai</option>
            </Select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Progress (%)</label>
            <Input
              type="number"
              min="0"
              max="100"
              value={picFormData.progress}
              onChange={(e) => setPicFormData({ ...picFormData, progress: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Catatan Tindak Lanjut</label>
            <textarea
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
              rows={3}
              value={picFormData.catatan}
              onChange={(e) => setPicFormData({ ...picFormData, catatan: e.target.value })}
              placeholder="Catatan pengerjaan atau kendala..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClosePic} disabled={picSaving}>
              Batal
            </Button>
            <Button type="submit" intent="submit" disabled={picSaving}>
              {picSaving ? 'Menyimpan...' : 'Simpan Progres'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
