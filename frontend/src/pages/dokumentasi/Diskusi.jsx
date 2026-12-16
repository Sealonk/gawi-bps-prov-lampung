import React, { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Breadcrumb from '../../components/ui/Breadcrumb';
import PageHeader from '../../components/ui/PageHeader';
import PageLoading from '../../components/ui/PageLoading';
import Input from '../../components/ui/Input';
import ActionDropdown from '../../components/ui/ActionDropdown';
import SummaryPillTabs from '../../components/ui/SummaryPillTabs';
import RichTextEditor, { RichTextContent } from '../../components/ui/RichTextEditor';
import { 
    MessageSquare, 
    ThumbsUp, 
    ThumbsDown, 
    Plus, 
    User, 
    ArrowLeft,
    Send,
    Search,
    RefreshCw,
    TrendingUp,
    Clock,
    CheckCircle2,
    HelpCircle
} from 'lucide-react';
import { getDiscussions, getDiscussionDetail, createDiscussion, replyDiscussion, voteDiscussion } from '../../services/discussionService';
import { showAlert } from '../../lib/sweetalert';
import { formatTimeAgo } from '../../lib/dateUtils';
import { useAuth } from '../../contexts/AuthContext';
import { checkRole } from '../../utils/roleHelper';
import { ROLES, ADMIN_ROLES } from '../../constants/roles';

export const isRoleAdminOrSuperAdmin = (target) => {
    if (!target) return false;
    const userObj = target.user || target;
    if (!userObj) return false;

    if (checkRole(userObj, ADMIN_ROLES)) {
        return true;
    }

    let roles = [];
    if (Array.isArray(userObj.roles)) {
        roles = roles.concat(userObj.roles.map(r => (typeof r === 'string' ? r : r?.name || r?.slug || '')));
    }
    if (Array.isArray(userObj.role_names)) {
        roles = roles.concat(userObj.role_names);
    }
    if (typeof userObj.role === 'string') {
        roles.push(userObj.role);
    }
    if (typeof userObj.role_name === 'string') {
        roles.push(userObj.role_name);
    }

    return roles.some(role => {
        if (!role || typeof role !== 'string') return false;
        const lower = role.toLowerCase().trim();
        return (
            lower === ROLES.SUPERADMIN ||
            lower === ROLES.ADMIN ||
            lower === ROLES.SUPER_ADMIN_LABEL.toLowerCase() ||
            lower.endsWith(`-${ROLES.ADMIN}`) ||
            lower.endsWith(`-${ROLES.SUPERADMIN}`) ||
            lower.includes(ROLES.ADMIN) ||
            lower.includes(ROLES.SUPERADMIN)
        );
    });
};

const renderPlainText = (value) => {
    if (!value) return '';
    const text = String(value).trim();
    if (text.startsWith('[') && text.endsWith(']')) {
        try {
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed)) {
                let out = '';
                parsed.forEach(node => {
                    if (Array.isArray(node.children)) {
                        node.children.forEach(child => {
                            if (typeof child.text === 'string') {
                                out += child.text;
                            }
                        });
                    }
                    out += '\n';
                });
                return out.trim();
            }
        } catch {
            // not JSON
        }
    }
    // Strip HTML tags and entities so preview text doesn't show raw tags
    return text
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .trim();
};

const Diskusi = () => {
    const { user } = useAuth();
    const [view, setView] = useState('list'); // 'list' | 'detail'
    const [discussions, setDiscussions] = useState([]);
    const [summary, setSummary] = useState(null);
    const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'answered' | 'unanswered'
    const [currentDiscussion, setCurrentDiscussion] = useState(null); // Full detail with replies
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'latest'
    
    // Create Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({ judul: '', konten: '' });
    
    // Reply State
    const [isReplyModalOpen, setIsReplyModalOpen] = useState(false);
    const [replyContent, setReplyContent] = useState('');

    const fetchDiscussions = async () => {
        setLoading(true);
        try {
            const res = await getDiscussions();
            setSummary(res.summary || res.data?.summary || null);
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
    };

    const sortAndSet = (list, sortMode) => {
        const sorted = [...list].sort((a, b) => {
            if (sortMode === 'popular') {
                return (b.likes_count || 0) - (a.likes_count || 0);
            }
            return new Date(b.created_at) - new Date(a.created_at);
        });
        setDiscussions(sorted);
    };

    const handleSortChange = (mode) => {
        setSortBy(mode);
        sortAndSet(discussions, mode);
    };

    useEffect(() => {
        if (view === 'list') {
            fetchDiscussions();
        }
    }, [view]);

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
        e.preventDefault();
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
            // Optimistic update
            if (isDetailView && currentDiscussion) {
                // Refresh detail logic or optimistic update state
                handleViewDetail(currentDiscussion.id);
            } else {
                fetchDiscussions();
            }
        } catch (error) {
            console.error('Vote failed', error);
        }
    };

    // Ringkasan status balasan diskusi (prioritaskan summary backend, fallback lokal)
    const summaryPillItems = React.useMemo(() => {
        const answeredCount = summary?.answered ?? discussions.filter((d) => (d.replies_count || 0) > 0).length;
        const unansweredCount = summary?.unanswered ?? discussions.filter((d) => (d.replies_count || 0) === 0).length;
        return [
            {
                key: 'all',
                label: 'Semua',
                count: summary?.total ?? discussions.length,
                icon: <MessageSquare size={14} />,
                variant: 'emerald',
            },
            {
                key: 'answered',
                label: 'Terjawab',
                count: answeredCount,
                icon: <CheckCircle2 size={14} />,
                variant: 'teal',
            },
            {
                key: 'unanswered',
                label: 'Belum Terjawab',
                count: unansweredCount,
                icon: <HelpCircle size={14} />,
                variant: 'amber',
            },
        ];
    }, [discussions, summary]);

    const filteredDiscussions = React.useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return discussions.filter(item => {
            if (filterStatus === 'answered' && (item.replies_count || 0) === 0) return false;
            if (filterStatus === 'unanswered' && (item.replies_count || 0) > 0) return false;
            if (!q) return true;
            const title = (item.judul || '').toLowerCase();
            const content = renderPlainText(item.konten).toLowerCase();
            return title.includes(q) || content.includes(q);
        });
    }, [discussions, searchQuery, filterStatus]);

    const getAuthorName = (source) => {
        if (!source) return 'Nama Pegawai';

        // Jika pembuat diskusi / balasan memiliki role admin atau superadmin, tampilkan 'Mimin'
        if (isRoleAdminOrSuperAdmin(source)) {
            return 'Mimin';
        }

        if (source.author_name) return source.author_name;
        if (source.pegawai && source.pegawai.nama) return source.pegawai.nama;
        if (source.user && source.user.pegawai && source.user.pegawai.nama) return source.user.pegawai.nama;
        if (source.user && source.user.nama) return source.user.nama;
        if (source.user && source.user.name) return source.user.name;
        if (source.user && source.user.username) return source.user.username;
        return 'Nama Pegawai';
    };

    const getCurrentReplierName = () => {
        if (!user) return 'Pengguna';
        if (isRoleAdminOrSuperAdmin(user)) {
            return 'Mimin';
        }
        return user.pegawai?.nama || user.nama || user.name || user.username || 'Pengguna';
    };

    const actionDropdownItems = [
        {
            label: 'Buat Diskusi Baru',
            icon: <Plus size={16} />,
            onClick: () => setIsModalOpen(true)
        },
        {
            label: 'Urutkan Paling Populer',
            icon: <TrendingUp size={16} />,
            onClick: () => handleSortChange('popular')
        },
        {
            label: 'Urutkan Diskusi Terbaru',
            icon: <Clock size={16} />,
            onClick: () => handleSortChange('latest')
        },
        { divider: true },
        {
            label: 'Muat Ulang Forum',
            icon: <RefreshCw size={16} />,
            onClick: fetchDiscussions
        }
    ];

    return (
        <Layout>
            <PageLoading visible={loading} />
            <div className="space-y-6">
                <PageHeader
                    icon={<MessageSquare size={20} />}
                    title={view === 'detail' ? 'Detail Diskusi' : 'Forum Diskusi'}
                    badge={view === 'detail' ? 'Topik Diskusi' : undefined}
                    subtitle={view === 'detail' ? (currentDiscussion?.judul || 'Detail topik pembahasan dan tanggapan.') : 'Tanya jawab, konsultasi administrasi, dan koordinasi antar pegawai.'}
                    breadcrumbItems={
                        view === 'detail'
                            ? [
                                { label: 'Home', to: '/', icon: 'home' },
                                { label: 'Pusat Informasi', to: '#' },
                                { label: 'Diskusi', to: '#' },
                                { label: 'Detail', to: '#' }
                            ]
                            : [
                                { label: 'Home', to: '/', icon: 'home' },
                                { label: 'Pusat Informasi', to: '#' },
                                { label: 'Diskusi', to: '#' }
                            ]
                    }
                />

                {view === 'list' ? (
                    <>
                        {/* Pill Ringkasan Status Diskusi */}
                        <SummaryPillTabs
                            items={summaryPillItems}
                            activeKey={filterStatus}
                            onChange={setFilterStatus}
                        />

                        {/* Toolbar */}
                        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 mb-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto flex-1">
                                <div className="relative w-full sm:w-72">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                    <Input
                                        type="text"
                                        placeholder="Cari topik atau konten diskusi..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="pl-9 pr-3 h-10 text-sm w-full"
                                    />
                                </div>

                                <div className="flex items-center gap-1.5 p-1 bg-gray-200/60 dark:bg-gray-700/60 rounded-xl text-xs font-medium w-full sm:w-auto">
                                    <button
                                        type="button"
                                        onClick={() => handleSortChange('popular')}
                                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 flex-1 sm:flex-initial justify-center ${
                                            sortBy === 'popular'
                                                ? 'bg-white dark:bg-gray-800 text-primary font-bold shadow-xs'
                                                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                                        }`}
                                    >
                                        <TrendingUp size={14} />
                                        Populer
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSortChange('latest')}
                                        className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 flex-1 sm:flex-initial justify-center ${
                                            sortBy === 'latest'
                                                ? 'bg-white dark:bg-gray-800 text-primary font-bold shadow-xs'
                                                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900'
                                        }`}
                                    >
                                        <Clock size={14} />
                                        Terbaru
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
                                <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2">
                                    <Plus size={16} />
                                    Buat Diskusi
                                </Button>
                                <ActionDropdown items={actionDropdownItems} label="Aksi Forum" />
                            </div>
                        </div>

                        <Card className="p-5">
                            <div className="space-y-4">
                            {loading ? (
                                <div className="text-center py-10 text-gray-500">Sedang memuat data...</div>
                            ) : discussions.length === 0 ? (
                                <div className="text-center py-10 text-gray-500">Belum ada diskusi. Jadilah yang pertama bertanya!</div>
                            ) : filteredDiscussions.length === 0 ? (
                                <div className="text-center py-10 text-gray-500">Tidak ada diskusi yang cocok dengan pencarian.</div>
                            ) : (
                                filteredDiscussions.map((item) => (
                                    <div key={item.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow bg-white dark:bg-gray-800">
                                        <div className="flex gap-4">
                                            <div className="flex flex-col items-center gap-1 min-w-[3rem]">
                                                <div className="flex flex-col items-center p-1 rounded bg-gray-50 dark:bg-gray-700 w-full">
                                                    <Button variant="ghost" size="sm" onClick={() => handleVote(item.id, 'like')} className="p-0 h-6 w-6">
                                                        <ThumbsUp size={14} className={item.user_vote === 'like' ? 'text-blue-600' : 'text-gray-400'} />
                                                    </Button>
                                                    <span className="text-xs font-bold my-1">{item.likes_count || 0}</span>
                                                </div>
                                                <div className="flex flex-col items-center p-1 rounded bg-gray-50 dark:bg-gray-700 w-full mt-1">
                                                     <Button variant="ghost" size="sm" onClick={() => handleVote(item.id, 'dislike')} className="p-0 h-6 w-6">
                                                        <ThumbsDown size={14} className={item.user_vote === 'dislike' ? 'text-red-600' : 'text-gray-400'} />
                                                    </Button>
                                                </div>
                                            </div>
                                            <div className="flex-1 cursor-pointer" onClick={() => handleViewDetail(item.id)}>
                                                <div className="flex justify-between items-start gap-2 mb-1">
                                                    <h3 className="text-lg font-semibold text-primary hover:underline">{item.judul}</h3>
                                                    <span className="text-xs text-gray-500 whitespace-nowrap">{formatTimeAgo(item.created_at)}</span>
                                                </div>
                                                <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-2 mb-2">
                                                    {renderPlainText(item.konten)}
                                                </p>
                                                <div className="flex items-center gap-4 text-xs text-gray-500">
                                                    <span className="flex items-center gap-1">
                                                        <User size={12} /> {getAuthorName(item)}
                                                    </span>
                                                    <span className="flex items-center gap-1">
                                                        <MessageSquare size={12} /> {item.replies_count || 0} Balasan
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </Card>
                    </>
                ) : (
                    <div className="space-y-6">
                        {/* Detail Toolbar Container */}
                        <div className="bg-gray-50/80 dark:bg-gray-800/60 p-4 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setView('list')}
                                    className="flex items-center gap-2"
                                >
                                    <ArrowLeft size={16} />
                                    Kembali ke Daftar Diskusi
                                </Button>
                                <span className="text-xs text-gray-500 dark:text-gray-400 hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-gray-800/80 border border-gray-200/60 dark:border-gray-700/60">
                                    <Clock size={12} className="text-primary" />
                                    {currentDiscussion ? formatTimeAgo(currentDiscussion.created_at) : ''}
                                </span>
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                <Button
                                    onClick={() => setIsReplyModalOpen(true)}
                                    className="flex items-center gap-2"
                                >
                                    <MessageSquare size={16} />
                                    Tulis Balasan
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => handleViewDetail(currentDiscussion?.id)}
                                    className="flex items-center gap-2"
                                >
                                    <RefreshCw size={16} />
                                    Muat Ulang
                                </Button>
                            </div>
                        </div>

                        {/* Main Post Card */}
                        <Card className="p-6 overflow-hidden relative border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                            {currentDiscussion && (
                                <>
                                    {/* Author & Meta Bar */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-700/80">
                                        <div className="flex items-center gap-3">
                                            <div className="size-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 text-primary font-black flex items-center justify-center shrink-0 border border-primary/30 text-lg shadow-2xs">
                                                {getAuthorName(currentDiscussion).charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                                    <span>{getAuthorName(currentDiscussion)}</span>
                                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/25">
                                                        Penulis Topik
                                                    </span>
                                                </div>
                                                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-0.5">
                                                    <Clock size={12} /> Dipublikasikan {formatTimeAgo(currentDiscussion.created_at)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 self-start sm:self-center">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
                                                <MessageSquare size={13} />
                                                {currentDiscussion?.replies?.length || 0} Tanggapan
                                            </span>
                                        </div>
                                    </div>

                                    {/* Topic Title & Body */}
                                    <div className="py-6">
                                        <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-5 leading-snug">
                                            {currentDiscussion.judul}
                                        </h2>
                                        <div className="p-5 sm:p-6 rounded-2xl bg-gray-50/80 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 shadow-2xs">
                                            <RichTextContent content={currentDiscussion.konten} />
                                        </div>
                                    </div>

                                    {/* Action & Vote Bar */}
                                    <div className="pt-4 border-t border-gray-100 dark:border-gray-700/80 flex flex-wrap items-center justify-between gap-3">
                                        <div className="flex items-center gap-2">
                                            <div className="inline-flex items-center rounded-xl bg-gray-100/90 dark:bg-gray-800 p-1 border border-gray-200 dark:border-gray-700">
                                                <button
                                                    type="button"
                                                    onClick={() => handleVote(currentDiscussion.id, 'like', true)}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                                        currentDiscussion.user_vote === 'like'
                                                            ? 'bg-blue-600 text-white shadow-xs'
                                                            : 'text-gray-600 dark:text-gray-300 hover:text-blue-600'
                                                    }`}
                                                >
                                                    <ThumbsUp size={14} />
                                                    <span>Setuju ({currentDiscussion.likes_count || 0})</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleVote(currentDiscussion.id, 'dislike', true)}
                                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                                                        currentDiscussion.user_vote === 'dislike'
                                                            ? 'bg-red-600 text-white shadow-xs'
                                                            : 'text-gray-600 dark:text-gray-300 hover:text-red-600'
                                                    }`}
                                                >
                                                    <ThumbsDown size={14} />
                                                </button>
                                            </div>
                                        </div>

                                        <Button
                                            onClick={() => setIsReplyModalOpen(true)}
                                            className="flex items-center gap-2"
                                        >
                                            <MessageSquare size={16} />
                                            Balas Diskusi Ini
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Card>

                        {/* Replies Section */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    <MessageSquare size={18} className="text-primary" />
                                    <span>Semua Balasan & Komentar ({currentDiscussion?.replies?.length || 0})</span>
                                </h3>
                            </div>

                            {(!currentDiscussion?.replies || currentDiscussion.replies.length === 0) ? (
                                <Card className="p-8 text-center border border-gray-200/80 dark:border-gray-700/80">
                                    <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3 border border-primary/20 shadow-2xs">
                                        <MessageSquare size={24} />
                                    </div>
                                    <p className="text-base font-bold text-gray-800 dark:text-gray-200">Belum ada balasan untuk diskusi ini.</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Jadilah yang pertama memberikan solusi atau tanggapan!</p>
                                    <Button
                                        onClick={() => setIsReplyModalOpen(true)}
                                        variant="outline"
                                        className="mt-4 inline-flex items-center gap-2"
                                    >
                                        <Plus size={14} />
                                        Tulis Balasan Pertama
                                    </Button>
                                </Card>
                            ) : (
                                currentDiscussion.replies.map((reply, idx) => (
                                    <Card
                                        key={reply.id || idx}
                                        className="p-5 sm:p-6 border-l-4 border-l-primary/70 hover:border-l-primary transition-colors border-y border-r border-gray-200/80 dark:border-gray-700/80 shadow-2xs"
                                    >
                                        <div className="flex justify-between items-start mb-4 gap-2">
                                            <div className="flex items-center gap-3">
                                                <div className="size-9 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold flex items-center justify-center text-sm border border-gray-200 dark:border-gray-600">
                                                    {getAuthorName(reply).charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-sm text-gray-900 dark:text-white">{getAuthorName(reply)}</span>
                                                        {isRoleAdminOrSuperAdmin(reply) && (
                                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                                                                Admin
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[11px] text-gray-500 dark:text-gray-400 block flex items-center gap-1 mt-0.5">
                                                        <Clock size={11} />
                                                        {formatTimeAgo(new Date(reply.created_at))}
                                                    </span>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleVote(reply.id, 'like', true)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border cursor-pointer ${
                                                    reply.likes_count > 0
                                                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 border-blue-200 dark:border-blue-800'
                                                        : 'bg-gray-50 dark:bg-gray-800 text-gray-500 border-gray-200 dark:border-gray-700 hover:text-blue-600'
                                                }`}
                                            >
                                                <ThumbsUp size={12} />
                                                <span>{reply.likes_count || 0}</span>
                                            </button>
                                        </div>

                                        <div className="pl-0 sm:pl-12">
                                            <div className="p-4 rounded-xl bg-gray-50/60 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-700/60">
                                                <RichTextContent content={reply.konten} />
                                            </div>
                                        </div>
                                    </Card>
                                ))
                            )}

                            {/* Quick Inline Reply Card */}
                            <Card className="p-5 sm:p-6 border border-primary/20 dark:border-primary/30 bg-gradient-to-r from-primary/5 via-primary/5 to-transparent shadow-2xs">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="size-9 rounded-xl bg-primary text-white font-bold flex items-center justify-center text-sm shadow-sm shadow-primary/30">
                                        {getCurrentReplierName().charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">Tulis Tanggapan Cepat</h4>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Membalas sebagai <strong>{getCurrentReplierName()}</strong>
                                        </p>
                                    </div>
                                </div>
                                
                                <div className="mt-3">
                                    <RichTextEditor
                                        value={replyContent}
                                        onChange={(c) => setReplyContent(c)}
                                        placeholder="Ketik tanggapan, panduan, atau solusi Anda di sini..."
                                    />
                                </div>

                                <div className="flex justify-end gap-2 mt-4">
                                    <Button
                                        type="button"
                                        onClick={handleReply}
                                        className="flex items-center gap-2"
                                    >
                                        <Send size={15} />
                                        Kirim Balasan
                                    </Button>
                                </div>
                            </Card>
                        </div>
                    </div>
                )}
            </div>

            <Modal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title="Buat Diskusi Baru"
            >
                <form onSubmit={handleCreate} className="space-y-4">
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
                        <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Batal</Button>
                        <Button type="submit" intent="submit">Posting</Button>
                    </div>
                </form>
            </Modal>

            {/* Reply Modal */}
            <Modal
                isOpen={isReplyModalOpen}
                onClose={() => setIsReplyModalOpen(false)}
                title="Balas Diskusi"
            >
                <form onSubmit={handleReply} className="space-y-4">
                    <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg flex items-center gap-2 mb-4">
                         <User size={18} className="text-blue-600 dark:text-blue-400" />
                         <span className="text-sm text-blue-800 dark:text-blue-200">
                             Membalas sebagai: <strong>{getCurrentReplierName()}</strong>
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
                        <Button type="button" variant="outline" onClick={() => setIsReplyModalOpen(false)}>Batal</Button>
                        <Button type="submit" intent="submit">Kirim Balasan</Button>
                    </div>
                </form>
            </Modal>
        </Layout>
    );
};

export default Diskusi;
