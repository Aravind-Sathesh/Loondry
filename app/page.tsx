'use client';

import { useState, useEffect } from 'react';
import BottomNav from './components/BottomNav';
import Login from './components/Login';
import SubmitOrder from './components/SubmitOrder';
import OrderHistory from './components/OrderHistory';

export default function Home() {
  const [auth, setAuth] = useState<any>({ user: 'temp' });
  const [activeScreen, setActiveScreen] = useState<'submit' | 'history'>(
    'submit',
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedAuth = localStorage.getItem('laundry_auth');
    const storedExpiry = localStorage.getItem('laundry_auth_expiry');

    if (storedAuth && storedExpiry) {
      const expiryTime = parseInt(storedExpiry);
      if (Date.now() < expiryTime) {
        setAuth(JSON.parse(storedAuth));
      } else {
        localStorage.removeItem('laundry_auth');
        localStorage.removeItem('laundry_auth_expiry');
      }
    }
    setIsLoading(false);
  }, []);

  const handleLoginSuccess = (authData: any) => {
    setAuth(authData);
    const expiryTime = Date.now() + 150 * 24 * 60 * 60 * 1000;
    localStorage.setItem('laundry_auth', JSON.stringify(authData));
    localStorage.setItem('laundry_auth_expiry', expiryTime.toString());
  };

  const handleLogout = () => {
    setAuth(null);
    localStorage.removeItem('laundry_auth');
    localStorage.removeItem('laundry_auth_expiry');
  };

  if (isLoading) {
    return (
      <div className='h-screen flex items-center justify-center'>
        <p className='text-zinc-500 dark:text-zinc-400'>Loading...</p>
      </div>
    );
  }

  if (!auth) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <>
      {activeScreen === 'submit' && <SubmitOrder auth={auth} />}
      {activeScreen === 'history' && <OrderHistory auth={auth} />}

      <BottomNav activeScreen={activeScreen} onScreenChange={setActiveScreen} />
    </>
  );
}
