import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Input from '../../../../components/ui/Input';
import Button from '../../../../components/ui/Button';
import { X, Check } from 'lucide-react';

/**
 * PermissionFormModal Component
 * Modal form untuk menambah / mengedit Permission
 * Dilengkapi animasi slide-up bawah ke tengah (`animate-modal-slide-up`)
 */
const PermissionFormModal = ({
    isOpen,
    onClose,
    modalMode,
    formData,
    setFormData,
    onSubmit,
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={modalMode === 'add' ? 'Tambah Permission Baru' : 'Edit Permission'}
            className="max-w-md animate-modal-slide-up"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <Input
                    label="Nama Permission"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Contoh: master.pegawai.create"
                    required
                />

                <Input
                    label="Deskripsi"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Contoh: Menambah data pegawai"
                />

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        leftIcon={<X size={16} />}
                    >
                        Batal
                    </Button>
                    <Button
                        type="submit"
                        leftIcon={<Check size={16} />}
                    >
                        {modalMode === 'add' ? 'Simpan' : 'Perbarui'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

PermissionFormModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    modalMode: PropTypes.string.isRequired,
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired,
};

export default PermissionFormModal;
