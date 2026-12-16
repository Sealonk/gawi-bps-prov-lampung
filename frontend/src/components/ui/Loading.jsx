import React from 'react';
import PageLoading from './PageLoading';

const Loading = () => {
  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      <PageLoading visible={true} message="Memuat aplikasi..." />
    </div>
  );
};

export default Loading;
