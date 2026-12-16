import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { ALL_SEARCH_ITEMS, getRoleContext } from './searchItemsConfig';

/**
 * Custom Hook useQuickSearch
 * Mengelola state input query, navigasi keyboard (Up/Down/Enter), dan filtering
 */
export const useQuickSearch = ({ isOpen, onClose }) => {
    const { user } = useAuth();
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef(null);
    const resultsContainerRef = useRef(null);
    const navigate = useNavigate();

    const roleContext = useMemo(() => getRoleContext(user), [user]);

    const accessibleItems = useMemo(() => {
        return ALL_SEARCH_ITEMS.filter(item => {
            if (typeof item.canAccess === 'function') {
                return item.canAccess(roleContext);
            }
            return true;
        });
    }, [roleContext]);

    const filteredItems = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) {
            return accessibleItems.slice(0, 10);
        }

        const exactMatches = [];
        const startsWithMatches = [];
        const containsMatches = [];
        const keywordMatches = [];

        accessibleItems.forEach(item => {
            const titleLower = item.title.toLowerCase();
            const descLower = (item.description || '').toLowerCase();
            const catLower = (item.category || '').toLowerCase();
            const keywords = (item.keywords || []).map(k => k.toLowerCase());

            if (titleLower === q) {
                exactMatches.push(item);
            } else if (titleLower.startsWith(q)) {
                startsWithMatches.push(item);
            } else if (titleLower.includes(q) || descLower.includes(q) || catLower.includes(q)) {
                containsMatches.push(item);
            } else if (keywords.some(k => k.includes(q) || q.includes(k))) {
                keywordMatches.push(item);
            }
        });

        return [...exactMatches, ...startsWithMatches, ...containsMatches, ...keywordMatches].slice(0, 12);
    }, [query, accessibleItems]);

    useEffect(() => {
        setSelectedIndex(0);
    }, [filteredItems]);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => {
                inputRef.current?.focus();
            }, 50);
        }
    }, [isOpen]);

    const handleSelect = (item) => {
        if (!item || !item.path) return;
        onClose();
        navigate(item.path);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev < filteredItems.length - 1 ? prev + 1 : 0));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev > 0 ? prev - 1 : filteredItems.length - 1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (filteredItems[selectedIndex]) {
                handleSelect(filteredItems[selectedIndex]);
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
        }
    };

    return {
        query,
        setQuery,
        selectedIndex,
        setSelectedIndex,
        inputRef,
        resultsContainerRef,
        filteredItems,
        handleSelect,
        handleKeyDown,
    };
};

export default useQuickSearch;
