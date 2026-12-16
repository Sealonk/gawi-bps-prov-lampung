import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { getDiscussions, getDiscussionDetail, createDiscussion, replyDiscussion, voteDiscussion } from '../../../services/discussionService';
import { showAlert } from '../../../lib/sweetalert';

export const renderPlainText = (value) => {
    try {
        if (!value) return '';
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed)) return value;
        let text = '';
        parsed.forEach(node => {
            if (Array.isArray(node.children)) {
                node.children.forEach(child => {
                    if (typeof child.text === 'string') {
                        text += child.text;
                    }
                });
            }
            text += '\n';
        });
        return text.trim();
    } catch {
        return value || '';
    }
};

export const getAuthorName = (source) => {
    if (!source) return 'Nama Pegawai';
    if (source.pegawai && source.pegawai.nama) return source.pegawai.nama;
    if (source.user && source.user.pegawai && source.user.pegawai.nama) return source.user.pegawai.nama;
    if (source.user && source.user.nama) return source.user.nama;
    return 'Nama Pegawai';
};

/**
 * Custom hook useDiskusi
 * Mengelola state forum diskusi, interaksi detail, voting, dan pembuatan diskusi/balasan
 */
export const useDiskusi = () => {
    const { user } = useAuth();
    const [view, setView] = useState('list'); // 'list' | 'detail'
    const [discussions, setDiscussions] = useState([]);
    const [currentDiscussion, setCurrentDiscussion] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'latest'
    
    // Modal states
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({ judul: '', konten: '' });
    const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
    const [replyContent, setReplyContent] = useState('');

    const sortAndSet = (list, sortMode) => {
        const sorted = [...list].sort((a, b) => {
            if (sortMode === 'popular') {
                return (b.likes_count || 0) - (a.likes_count || 0);
            }
            return new Date(b.created_at) - new Date(a.created_at);
        });
        setDiscussions(sorted);
    };

    const fetchDiscussions = useCallback(async () => {
        setLoading(true);
        try {
            const res = await getDiscussions();
            const data = res.data?.data || res.data || res || [];
            if (Array.isArray(data)) {
                sortAndSet(data, sortBy);
            } else {
                setDiscussions([]);
            }
        } catch (error) {
            console.warn('Failed to fetch remote discussions', error);
            setDiscussions([]);
        } finally {
            setLoading(false);
        }
    }, [sortBy]);

    const handleSortChange = (mode) => {
        setSortBy(mode);
        sortAndSet(discussions, mode);
    };

    useEffect(() => {
        if (view === 'list') {
            fetchDiscussions();
        }
    }, [view, fetchDiscussions]);

    const handleViewDetail = async (id) => {
        setLoading(true);
        try {
            const res = await getDiscussionDetail(id);
            const data = res.data?.data || res.data || res;
            if (data) {
                setCurrentDiscussion(data);
                setView('detail');
            } else {
                showAlert.error('Diskusi tidak ditemukan');
            }
        } catch (error) {
            console.error('Failed to fetch discussion detail', error);
            showAlert.error('Gagal memuat detail diskusi');
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await createDiscussion({ ...formData, user_id: user?.id });
            showAlert.success('Diskusi berhasil dipublikasikan');
            setIsModalOpen(false);
            setFormData({ judul: '', konten: '' });
            fetchDiscussions();
        } catch (error) {
            console.error('Failed to create discussion', error);
            showAlert.error('Gagal membuat diskusi');
        }
    };

    const handleReply = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (!replyContent.trim()) return;

        try {
            await replyDiscussion(currentDiscussion.id, { 
                konten: replyContent, 
                user_id: user?.id 
            });
            showAlert.success('Balasan berhasil dikirim');
            setReplyContent('');
            setIsReplyModalOpen(false);
            handleViewDetail(currentDiscussion.id);
        } catch (error) {
            console.error('Failed to send reply', error);
            showAlert.error('Gagal mengirim balasan');
        }
    };

    const handleVote = async (id, type, isDetailView = false) => {
        try {
            await voteDiscussion(id, type);
            if (isDetailView && currentDiscussion) {
                handleViewDetail(currentDiscussion.id);
            } else {
                fetchDiscussions();
            }
        } catch (error) {
            console.error('Vote failed', error);
        }
    };

    const filteredDiscussions = useMemo(() => {
        if (!searchQuery.trim()) return discussions;
        const q = searchQuery.toLowerCase();
        return discussions.filter(item => {
            const title = (item.judul || '').toLowerCase();
            const content = renderPlainText(item.konten).toLowerCase();
            return title.includes(q) || content.includes(q);
        });
    }, [discussions, searchQuery]);

    return {
        user,
        view,
        setView,
        discussions,
        filteredDiscussions,
        currentDiscussion,
        loading,
        searchQuery,
        setSearchQuery,
        sortBy,
        handleSortChange,
        fetchDiscussions,
        handleViewDetail,
        isModalOpen,
        setIsModalOpen,
        formData,
        setFormData,
        handleCreate,
        isReplyModalOpen,
        setIsReplyModalOpen,
        replyContent,
        setReplyContent,
        handleReply,
        handleVote
    };
};
