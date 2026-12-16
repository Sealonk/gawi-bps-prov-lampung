import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Fingerprint, LogIn } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import logo from '../../assets/img/gawi.png';
import { useQueryClient } from '@tanstack/react-query';
import { appSettingsQuery } from '../../services/appSettingsService';

const Login = () => {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [appSettings, setAppSettings] = useState({
    appName: 'GAWI',
    appDescription: 'Platform terintegrasi untuk digitalisasi layanan administrasi di lingkungan BPS Seluruh Provinsi Lampung',
    appVersion: 'v1.0.0',
    footerText: 'Gerakan Administrasi Wujudkan Integrasi'
  });

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Tangani parameter galat jika dialihkan dari callback SSO
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    if (err) {
      setError(decodeURIComponent(err));
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // abaikan
      }
    }

    const loadAppSettings = async () => {
      try {
        const settings = await queryClient.fetchQuery(appSettingsQuery);
        setAppSettings(settings);
      } catch {
        // Keep safe fallback values on login page.
      }
    };

    loadAppSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await login(email, password);

    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2">
      {/* Left Column - Login Form */}
      <div className="flex flex-col justify-center items-center p-8 sm:p-12 lg:p-16 bg-background-light dark:bg-background-dark">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center">
            <div className="w-32 h-32 mx-auto mb-6 flex items-center justify-center">
              <img src={logo} alt={`${appSettings.appName} Logo`} className="w-full h-full object-contain drop-shadow-md" />
            </div>
            <h1 className="text-3xl font-bold text-text-main tracking-tight">Selamat Datang</h1>
            <p className="text-text-muted mt-3">{`Silahkan masuk ke aplikasi ${appSettings.appName} untuk melanjutkan.`}</p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm flex items-center border border-red-100 dark:border-red-900/30">
              <span className="material-symbols-outlined mr-2 text-lg">error</span>
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-text-main mb-2">Email</label>
              <div className="relative group">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors material-symbols-outlined text-[20px]">mail</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main placeholder-gray-400 focus:outline-none transition-all"
                  placeholder="nama@bps.go.id"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-main mb-2">Password</label>
              <div className="relative group">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-primary transition-colors material-symbols-outlined text-[20px]">lock</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary text-text-main placeholder-gray-400 focus:outline-none transition-all"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              variant="secondary"
              className="w-full flex justify-center py-3 text-base font-semibold rounded-xl border-gray-200 dark:border-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition-all items-center gap-2"
            >
              {isLoading ? (
                <span className="flex items-center">
                  <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                  Memproses...
                </span>
              ) : (
                <>
                  <LogIn className="w-5 h-5" />
                  Masuk
                </>
              )}
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-background-light dark:bg-background-dark text-text-muted">atau</span>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => {
                const appBaseUrl = import.meta.env.VITE_API_BASE_APP || import.meta.env.VITE_API_BASE_URL?.replace(/\/api\/?$/, '') || window.location.origin;
                const baseUrl = String(appBaseUrl).replace(/\/+$/, '');
                window.location.href = `${baseUrl}/api/auth/sso/redirect`;
              }}
              className="w-full flex justify-center items-center py-3 text-base font-semibold rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all gap-3"
            >
              <Fingerprint className="w-5 h-5" />
              Login SSO
            </Button>
          </form>

          {/* Footer */}
          <div className="text-center mt-8">
            <p className="text-xs text-text-muted">
              &copy; {new Date().getFullYear()} BPS Provinsi Lampung. All rights reserved.
            </p>
          </div>
        </div>
      </div>

      {/* Right Column - Image/Illustration */}
      <div className="hidden lg:block relative overflow-hidden bg-primary/5">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=2074&auto=format&fit=crop"
            alt="Travel Background"
            className="h-full w-full object-cover"
          />
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent"></div>
          <div className="absolute inset-0 bg-primary/20 mix-blend-multiply"></div>
        </div>

        {/* Content over image */}
        <div className="absolute bottom-20 left-0 right-0 p-12 text-white">
          <div className="max-w-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px w-12 bg-white/60"></div>
              <span className="text-sm font-medium text-white/80 uppercase tracking-wider">{`${appSettings.appName} ${appSettings.appVersion}`}</span>
            </div>
            <h2 className="text-4xl font-bold mb-4 leading-tight">
              {appSettings.footerText}
            </h2>
            <p className="text-lg text-white/80 leading-relaxed">
              {appSettings.appDescription}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
