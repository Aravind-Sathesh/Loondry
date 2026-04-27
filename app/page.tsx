'use client';

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import BottomNav from './components/BottomNav';
import Login from './components/Login';
import SubmitOrder from './components/SubmitOrder';
import OrderHistory from './components/OrderHistory';
import Profile from './components/Profile';

const LATEST_ORDER_STORAGE_KEY = 'latest_order';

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
  const [latestOrder, setLatestOrder] = useState('');
  const [isLatestOrderDismissed, setIsLatestOrderDismissed] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('laundry_access_token');
    localStorage.removeItem('laundry_refresh_token');
    setAuth(null);
    setActiveScreen('submit');
  };

  useEffect(() => {
    const storedOrder = localStorage.getItem(LATEST_ORDER_STORAGE_KEY)?.trim();
    if (storedOrder && /^\d{6}$/.test(storedOrder)) {
      setLatestOrder(storedOrder);
    }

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

  const handleLatestOrderPlaced = (washNumber: string) => {
    setLatestOrder(washNumber);
    setIsLatestOrderDismissed(false);
  };

  return (
    <div>
      {latestOrder && !isLatestOrderDismissed && (
        <div className='fixed inset-x-0 top-[max(env(safe-area-inset-top),0.5rem)] z-50 px-4 pointer-events-none'>
          <div className='mx-auto max-w-3xl rounded-xl border border-sky-300/40 bg-sky-400/15 backdrop-blur px-4 py-3 flex items-center justify-between gap-3 shadow-xl pointer-events-auto'>
            <div>
              <p className='text-xs font-semibold uppercase tracking-wide text-sky-200'>
                Latest Order
              </p>
              <p className='text-sm font-medium text-sky-50'>
                Your latest order number is {latestOrder}
              </p>
            </div>
            <button
              type='button'
              onClick={() => setIsLatestOrderDismissed(true)}
              className='shrink-0 rounded-md p-1.5 text-sky-100 hover:bg-sky-200/20 transition-colors'
              aria-label='Dismiss latest order notification'
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {activeScreen === 'submit' && (
        <SubmitOrder
          auth={auth}
          isCheckingSession={isCheckingSession}
          onLatestOrderPlaced={handleLatestOrderPlaced}
        />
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
