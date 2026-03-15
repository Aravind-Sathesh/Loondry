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

  return (
    <div>
      {activeScreen === 'submit' && (
        <SubmitOrder auth={auth} isCheckingSession={isCheckingSession} />
      )}
      {activeScreen === 'history' &&
        (auth ? (
          <OrderHistory auth={auth} />
        ) : (
          <div className='pt-48 px-6 text-center text-zinc-500'>
            Please login from Profile to view history.
          </div>
        ))}
      {activeScreen === 'profile' &&
        (auth ? (
          <Profile auth={auth} onLogout={handleLogout} />
        ) : (
          <div className='max-w-md mx-auto'>
            <Login onLoginSuccess={handleLoginSuccess} />
          </div>
        ))}
      <BottomNav activeScreen={activeScreen} onScreenChange={setActiveScreen} />
    </div>
  );
}
