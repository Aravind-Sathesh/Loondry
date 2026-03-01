'use client';

import { useState } from 'react';

interface LoginProps {
  onLoginSuccess: (data) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('f20231187@hyderabad.bits-pilani.ac.in');
  const [otp, setOtp] = useState('');
  const [requestId, setRequestId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('Requesting OTP...');
    const res = await fetch('/api/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setIsLoading(false);
    if (res.ok) {
      setRequestId(data.request_id);
      setStep('otp');
      setMessage('OTP sent! Check your email.');
    } else {
      setMessage(`Error: ${data.message || 'Failed to request OTP'}`);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage('Verifying OTP...');
    const res = await fetch('/api/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, otp }),
    });
    const data = await res.json();
    setIsLoading(false);
    if (res.ok) {
      localStorage.setItem('laundry_access_token', data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem('laundry_refresh_token', data.refreshToken);
      }
      onLoginSuccess(data);
    } else {
      setMessage(`Error: ${data.message || 'Invalid OTP'}`);
    }
  };

  return (
    <div className='min-h-[80vh] flex items-start justify-center px-6 pt-48'>
      <div className='w-full max-w-sm'>
        <h1 className='text-3xl font-bold mb-12 text-zinc-900 dark:text-white'>
          Login
        </h1>
        {step === 'email' && (
          <form onSubmit={handleRequestOtp} className='space-y-8'>
            <div className='space-y-2'>
              <label
                htmlFor='email'
                className='block text-sm font-medium text-zinc-600 dark:text-zinc-400'
              >
                Email Address
              </label>
              <input
                id='email'
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className='w-full px-5 py-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-zinc-800 transition-all'
              />
            </div>
            <button
              type='submit'
              disabled={isLoading}
              className='w-full px-5 py-4 bg-sky-400 hover:bg-sky-500 disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400 dark:disabled:text-zinc-600 disabled:cursor-not-allowed rounded-lg font-semibold text-white shadow-sm hover:shadow transition-all'
            >
              {isLoading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
        )}
        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className='space-y-8'>
            <div className='space-y-2'>
              <label
                htmlFor='otp'
                className='block text-sm font-medium text-zinc-600 dark:text-zinc-400'
              >
                OTP Code
              </label>
              <input
                id='otp'
                type='text'
                inputMode='numeric'
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                className='w-full px-5 py-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-zinc-800 transition-all'
              />
            </div>
            <button
              type='submit'
              disabled={isLoading}
              className='w-full px-5 py-4 bg-sky-400 hover:bg-sky-500 active:scale-[0.98] disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400 dark:disabled:text-zinc-600 disabled:cursor-not-allowed disabled:active:scale-100 rounded-lg font-semibold text-white shadow-sm hover:shadow transition-all'
            >
              {isLoading ? 'Verifying...' : 'Verify & Login'}
            </button>
          </form>
        )}
        {message && (
          <p className='text-center text-sm text-zinc-500 dark:text-zinc-400 mt-6'>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
