import { useState, useEffect, useCallback, useRef } from 'react';

const useDataTable = ({ 
  fetchService, 
  initialPagination = { page: 1, limit: 10 },
  initialSort = { key: 'id', order: 'desc' },
  filterParams = {} 
}) => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(initialSort);
  const [pagination, setPagination] = useState({
    page: initialPagination.page || 1,
    limit: initialPagination.limit || 10,
    total: 0,
    lastPage: 1
  });
  const [rawResponse, setRawResponse] = useState(null);

  // Use refs to track parameters and avoid redundant fetches
  const fetchServiceRef = useRef(fetchService);
  const filterParamsRef = useRef(filterParams);
  const lastFetchedParamsRef = useRef(null);

  useEffect(() => {
    fetchServiceRef.current = fetchService;
  }, [fetchService]);

  useEffect(() => {
    filterParamsRef.current = filterParams;
  }, [filterParams]);

  const fetchData = useCallback(async (isManual = false) => {
    const currentParams = {
      page: pagination.page,
      limit: pagination.limit,
      search,
      sort_by: sort.key,
      sort_order: sort.order,
      ...filterParamsRef.current
    };

    const paramsString = JSON.stringify(currentParams);

    // Skip if already fetching or parameters haven't changed (unless manual)
    if (!isManual && lastFetchedParamsRef.current === paramsString) {
      return;
    }

    setLoading(true);
    lastFetchedParamsRef.current = paramsString;

    try {
      const response = await fetchServiceRef.current(currentParams);
      const payload = response?.data || response || {};
      
      let items = [];
      let total = 0;
      let lastPage = 1;

      if (Array.isArray(payload)) {
        items = payload;
        total = payload.length;
      } else {
        let paginator = payload;
        if (paginator && Object.prototype.hasOwnProperty.call(paginator, 'status') && paginator.data && !Array.isArray(paginator.data)) {
          paginator = paginator.data;
        }
        if (paginator && paginator.data && Array.isArray(paginator.data)) {
          items = paginator.data;
          total = paginator.total || 0;
          lastPage = paginator.last_page || 1;
        }
      }

      setData(items);
      setRawResponse(response);
      setPagination(prev => ({
        ...prev,
        total,
        lastPage
      }));
    } catch (error) {
      console.error('DataTable Fetch Error:', error);
      setData([]);
      setPagination(prev => ({ ...prev, total: 0, lastPage: 1 }));
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, sort.key, sort.order]);

  // Handle automatic fetching on parameter changes
  const filterString = JSON.stringify(filterParams);
  
  useEffect(() => {
    fetchData();
  }, [fetchData, filterString]);

  const handleSort = (key) => {
    setSort(prev => ({
      key,
      order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSearch = (value) => {
    setSearch(value);
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }));
  };

  return {
    data,
    loading,
    search,
    sort,
    pagination,
    handleSort,
    handleSearch,
    handlePageChange,
    fetchData: () => fetchData(true), // Manual trigger always fetches
    rawResponse
  };
};

export default useDataTable;
