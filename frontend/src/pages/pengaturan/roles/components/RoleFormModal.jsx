import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../../components/ui/Modal';
import Input from '../../../../components/ui/Input';
import Button from '../../../../components/ui/Button';
import PermissionAccordion from './PermissionAccordion';
import { X, Check } from 'lucide-react';

/**
 * RoleFormModal Component
 * Modal form untuk menambah / mengedit Role beserta mapping Permissions
 * Dilengkapi animasi slide-up bawah ke tengah (`animate-modal-slide-up`)
 */
const RoleFormModal = ({
    isOpen,
    onClose,
    modalMode,
    formData,
    setFormData,
    groupedPermissions,
    handleTogglePermission,
    handleSelectAll,
    handleDeselectAll,
    onSubmit,
}) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={modalMode === 'add' ? 'Tambah Role Baru' : 'Edit Role'}
            className="max-w-3xl animate-modal-slide-up"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <Input
                    label="Nama Role"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Contoh: perjadin-operator"
                    required
                />

                <Input
                    label="Deskripsi"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Contoh: Operator pengelola perjalanan dinas"
                />

                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                            Hak Akses (Permissions)
                        </label>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                className="px-2 py-1 text-xs"
                                onClick={handleSelectAll}
                            >
                                Pilih Semua
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="px-2 py-1 text-xs"
                                onClick={handleDeselectAll}
                            >
                                Batal Pilih Semua
                            </Button>
                        </div>
                    </div>

                    <div className="border border-gray-200 dark:border-gray-700 rounded-lg max-h-[420px] overflow-y-auto">
                        {Object.entries(groupedPermissions).map(([groupTitle, perms]) => (
                            <PermissionAccordion
                                key={groupTitle}
                                title={groupTitle}
                                permissions={perms}
                                selectedPermissions={formData.permissions}
                                onToggle={handleTogglePermission}
                            />
                        ))}
                    </div>
                </div>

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
                        {modalMode === 'add' ? 'Simpan Role' : 'Perbarui Role'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

RoleFormModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    modalMode: PropTypes.string.isRequired,
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    groupedPermissions: PropTypes.object.isRequired,
    handleTogglePermission: PropTypes.func.isRequired,
    handleSelectAll: PropTypes.func.isRequired,
    handleDeselectAll: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired
};

export default RoleFormModal;
