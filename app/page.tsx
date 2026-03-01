'use client';

import { useState, useEffect } from 'react';
import BottomNav from './components/BottomNav';
import Login from './components/Login';
import SubmitOrder from './components/SubmitOrder';
import OrderHistory from './components/OrderHistory';
import Profile from './components/Profile';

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
  const [activeScreen, setActiveScreen] = useState<
    'submit' | 'history' | 'profile'
  >('submit');
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  const handleLogout = () => {
    localStorage.removeItem('laundry_access_token');
    localStorage.removeItem('laundry_refresh_token');
    setAuth(null);
    setActiveScreen('submit');
  };

  useEffect(() => {
    const checkSession = async () => {
      const storedRefreshToken = localStorage.getItem('laundry_refresh_token');

      if (!storedRefreshToken) {
        setIsCheckingSession(false);
        return;
      }

      try {
        const res = await fetch('/api/refresh-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken: storedRefreshToken }),
        });

        const data = await res.json();

        if (res.ok) {
          localStorage.setItem('laundry_access_token', data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem('laundry_refresh_token', data.refreshToken);
          }
          setAuth(data);
        } else {
          handleLogout();
        }
      } catch (error) {
        console.error('Auto-login failed', error);
        handleLogout();
      } finally {
        setIsCheckingSession(false);
      }
    };

    checkSession();
  }, []);

  const handleLoginSuccess = (authData: AuthData) => {
    setAuth(authData);
  };

  if (isCheckingSession) {
    return (
      <div className='min-h-screen bg-black px-6 pt-8 pb-24 overflow-hidden'>
        <div className='flex justify-between items-center mb-8'>
          <div className='h-8 w-40 bg-zinc-900 rounded-lg animate-pulse'></div>
          <div className='h-10 w-10 bg-zinc-900 rounded-full animate-pulse'></div>
        </div>

        <div className='space-y-6'>
          <div className='space-y-2'>
            <div className='h-4 w-24 bg-zinc-900 rounded animate-pulse'></div>
            <div className='h-12 w-full bg-zinc-900 rounded-xl animate-pulse'></div>
          </div>
          <div className='space-y-2'>
            <div className='h-4 w-28 bg-zinc-900 rounded animate-pulse'></div>
            <div className='h-12 w-full bg-zinc-900 rounded-xl animate-pulse'></div>
          </div>

          <div className='h-12 w-full bg-zinc-900 rounded-xl animate-pulse mt-8'></div>

          <div className='space-y-3 mt-4'>
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className='h-20 w-full bg-zinc-900 rounded-xl animate-pulse border border-zinc-800'
              ></div>
            ))}
          </div>
        </div>

        <div className='fixed bottom-0 left-0 right-0 h-24 bg-zinc-900/50 backdrop-blur-lg border-t border-zinc-800'></div>
      </div>
    );
  }

  if (!auth) {
    return (
      <div className='max-w-md mx-auto'>
        <Login onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  return (
    <div>
      {activeScreen === 'submit' && <SubmitOrder auth={auth} />}
      {activeScreen === 'history' && <OrderHistory auth={auth} />}
      {activeScreen === 'profile' && (
        <Profile auth={auth} onLogout={handleLogout} />
      )}
      <BottomNav activeScreen={activeScreen} onScreenChange={setActiveScreen} />
    </div>
  );
}
