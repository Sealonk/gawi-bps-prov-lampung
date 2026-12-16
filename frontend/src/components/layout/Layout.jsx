import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';
import PageLoading from '../ui/PageLoading';
import { NotificationProvider } from '../../contexts/NotificationContext';

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  const location = useLocation();
  const [isNavigating, setIsNavigating] = useState(false);
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      prevPathRef.current = location.pathname;
      setIsNavigating(true);
      const timer = setTimeout(() => {
        setIsNavigating(false);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [location.pathname]);

  return (
    <NotificationProvider>
      <PageLoading visible={isNavigating} message="Memuat halaman..." />
      <div className="flex h-screen overflow-hidden bg-background-light dark:bg-background-dark text-text-main font-display">
        <Sidebar 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
          onToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <main className="flex-1 flex flex-col min-w-0 transition-all duration-300">
          <Header 
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} 
          />

          <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-8 custom-scrollbar">
            {children}
          </div>
          <Footer />
        </main>
      </div>
    </NotificationProvider>
  );
};

export default Layout;
