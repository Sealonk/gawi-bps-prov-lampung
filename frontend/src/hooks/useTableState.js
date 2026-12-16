import { useState } from 'react';

const useTableState = (initialLimit = 10, initialSort = { key: 'id', order: 'asc' }) => {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(initialSort);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: initialLimit,
    total: 0,
    lastPage: 1
  });

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  return {
    search, setSearch, handleSearch,
    sort, setSort, handleSort,
    pagination, setPagination
  };
};

export default useTableState;
