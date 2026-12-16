import React from 'react';
import PropTypes from 'prop-types';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import RichTextEditor from '../../../components/ui/RichTextEditor';
import { Send, X, User } from 'lucide-react';

/**
 * DiscussionModal Component
 * Menampilkan Create Discussion Modal dan Reply Modal dengan animasi standard bottom-to-center
 */
export const CreateDiscussionModal = ({ isOpen, onClose, formData, setFormData, onSubmit }) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Buat Diskusi Baru"
            className="animate-modal-slide-up"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Judul Topik</label>
                    <Input
                        type="text"
                        value={formData.judul}
                        onChange={e => setFormData({ ...formData, judul: e.target.value })}
                        required
                        placeholder="Apa yang ingin Anda diskusikan?"
                    />
                </div>
                <div>
                    <RichTextEditor
                        label="Isi Diskusi"
                        value={formData.konten}
                        onChange={(content) => setFormData({ ...formData, konten: content })}
                        placeholder="Jelaskan detail pertanyaan atau diskusi Anda..."
                    />
                </div>
                <div className="flex justify-end gap-2 mt-4">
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
                        intent="submit"
                        leftIcon={<Send size={16} />}
                    >
                        Posting
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

CreateDiscussionModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    formData: PropTypes.object.isRequired,
    setFormData: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired
};

export const ReplyDiscussionModal = ({ isOpen, onClose, userName, replyContent, setReplyContent, onSubmit }) => {
    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Balas Diskusi"
            className="animate-modal-slide-up"
        >
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg flex items-center gap-2 mb-4">
                    <User size={18} className="text-blue-600 dark:text-blue-400" />
                    <span className="text-sm text-blue-800 dark:text-blue-200">
                        Membalas sebagai: <strong>{userName}</strong>
                    </span>
                </div>

                <div>
                    <RichTextEditor
                        label="Isi Balasan"
                        value={replyContent}
                        onChange={(content) => setReplyContent(content)}
                        placeholder="Ketik balasan Anda di sini..."
                    />
                </div>
                <div className="flex justify-end gap-2 mt-4">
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
                        intent="submit"
                        leftIcon={<Send size={16} />}
                    >
                        Kirim Balasan
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

ReplyDiscussionModal.propTypes = {
    isOpen: PropTypes.bool.isRequired,
    onClose: PropTypes.func.isRequired,
    userName: PropTypes.string,
    replyContent: PropTypes.string.isRequired,
    setReplyContent: PropTypes.func.isRequired,
    onSubmit: PropTypes.func.isRequired
};
