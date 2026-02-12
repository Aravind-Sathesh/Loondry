'use client';

import { useState, useEffect } from 'react';
import BottomNav from './components/BottomNav';
import Login from './components/Login';
import SubmitOrder from './components/SubmitOrder';
import OrderHistory from './components/OrderHistory';

interface AuthData {
  accessToken: string;
  refreshToken?: string;
  userProfile: {
    user_id: string;
    user_alias: string;
    desig_id: string;
    desig_name: string;
    s_email_id: string;
  };
}

export default function Home() {
  const [auth, setAuth] = useState<AuthData | null>(null);
  const [activeScreen, setActiveScreen] = useState<'submit' | 'history'>(
    'submit',
  );
  const [isCheckingSession, setIsCheckingSession] = useState(true); // Loading state

  useEffect(() => {
    // Attempt to auto-login on mount
    const checkSession = async () => {
      const storedRefreshToken = localStorage.getItem('laundry_refresh_token');

      if (!storedRefreshToken) {
        setIsCheckingSession(false);
        return;
      }

      try {
        // Try to refresh the token silently
        const res = await fetch('/api/refresh-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: storedRefreshToken }),
        });

        const data = await res.json();

        if (res.ok) {
          // Session restored! Update storage with fresh tokens
          localStorage.setItem('laundry_access_token', data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem('laundry_refresh_token', data.refreshToken);
          }
          setAuth(data);
        } else {
          // Token expired or invalid, clear storage
          localStorage.removeItem('laundry_access_token');
          localStorage.removeItem('laundry_refresh_token');
        }
      } catch (error) {
        console.error('Auto-login failed', error);
      } finally {
        setIsCheckingSession(false);
      }
    };

    checkSession();
  }, []);

  const handleLoginSuccess = (authData: AuthData) => {
    setAuth(authData);
  };

  // Show a black loading screen while checking (prevents flickering the login screen)
  if (isCheckingSession) {
    return (
      <div className='min-h-screen bg-black flex items-center justify-center text-white'>
        Loading...
      </div>
    );
  }

  const handleLogout = () => {
    setAuth(null);
    localStorage.removeItem('laundry_access_token');
    localStorage.removeItem('laundry_refresh_token');
  };

  if (!auth) {
    return (
      <div className='max-w-md mx-auto'>
        <Login onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  return (
    <div>
      {activeScreen === 'submit' && (
        <SubmitOrder auth={auth} onLogout={handleLogout} />
      )}
      {activeScreen === 'history' && <OrderHistory auth={auth} />}
      <BottomNav activeScreen={activeScreen} onScreenChange={setActiveScreen} />
    </div>
  );
}
