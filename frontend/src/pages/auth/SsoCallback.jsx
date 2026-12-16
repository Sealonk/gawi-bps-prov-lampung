import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../lib/axios';
import PageLoading from '../../components/ui/PageLoading';
import { Loader2 } from 'lucide-react';

const SsoCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);

  useEffect(() => {
    const processCallback = async () => {
      try {
        const currentUrl = window.location.href;
        console.log('SSO Callback URL:', currentUrl);
        
        const params = new URLSearchParams(location.search);
        
        // Cek apakah ada token langsung (Scenario: Backend redirect dengan token)
        const directToken = params.get('token');
        if (directToken) {
          console.log('Direct token found');
          localStorage.setItem('token', directToken);
          window.location.href = '/';
          return;
        }

        // Cek apakah ada error langsung dari URL callback
        const urlError = params.get('error_description') || params.get('error');
        if (urlError) {
          throw new Error(decodeURIComponent(urlError));
        }

        const code = params.get('code');
        const state = params.get('state');

        console.log('SSO Params:', { code, state });

        if (!code) {
          throw new Error(`Parameter login tidak lengkap atau sesi telah berakhir.`);
        }

        // Call backend to exchange code for token
        const response = await api.get('/auth/sso/callback', {
          params: { code, state }
        });

        const data = response.data;
        const accessToken = data.access_token || data.token;

        if (accessToken) {
          localStorage.setItem('token', accessToken);
          window.location.href = '/';
        } else {
          throw new Error('Token tidak ditemukan dalam respons');
        }

      } catch (err) {
        console.error('SSO Callback Error:', err);
        const errMsg = err.response?.data?.message || err.message || 'Gagal memproses login SSO';
        setError(errMsg);
        
        // Redirect back to login after a delay with error message
        setTimeout(() => {
          navigate(`/login?error=${encodeURIComponent(errMsg)}`);
        }, 3000);
      }
    };

    processCallback();
  }, [location, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
          <div className="text-red-500 mb-4 text-5xl">⚠️</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Login Gagal</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <p className="text-sm text-gray-400">Mengalihkan kembali ke halaman login...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <PageLoading visible={true} message="Memproses login SSO..." />
    </div>
  );
};

export default SsoCallback;
