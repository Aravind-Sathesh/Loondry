'use client';

import { useState, useEffect } from 'react';
import { LogOut, Mail, Shield, BellRing, Loader2 } from 'lucide-react';

interface ProfileProps {
  auth: {
    accessToken: string;
    userProfile: {
      user_id: string;
      user_alias: string;
      desig_id: string;
      desig_name: string;
      s_email_id: string;
    };
  };
  onLogout: () => void;
}

export default function Profile({ auth, onLogout }: ProfileProps) {
  const { userProfile } = auth;
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);
  const [rollNumber, setRollNumber] = useState(userProfile.desig_name);
  const [isEditingRoll, setIsEditingRoll] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('custom_roll_number');
    if (saved) setRollNumber(saved);
  }, []);

  const handleSaveRollNumber = () => {
    localStorage.setItem('custom_roll_number', rollNumber);
    setIsEditingRoll(false);
  };

  const handleSendTestEmail = async () => {
    const refreshToken = localStorage.getItem('laundry_refresh_token');
    const latestInstanceId = localStorage.getItem('latest_order_instance_id');
    const instanceId =
      latestInstanceId ||
      window.prompt('Enter a real order instance id to test the deployed poller');

    if (!instanceId || !refreshToken) {
      alert(
        'Need a real order instance id and saved refresh token. Place an order or log in again, then retry.',
      );
      return;
    }

    setIsSendingTestEmail(true);
    try {
      const res = await fetch('/api/test-notification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instance_id: instanceId,
          refresh_token: refreshToken,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        alert(
          `Deployed poller test queued. Request ID: ${data.requestId || 'N/A'}. QStash message ID: ${data.messageId || 'N/A'}. Worker: ${data.workerUrl || 'N/A'}`,
        );
      } else {
        alert(
          `Failed: ${data.message || JSON.stringify(data)}. Request ID: ${data.requestId || 'N/A'}`,
        );
      }
    } catch (error) {
      console.error('Test email failed:', error);
      alert('Failed to queue deployed poller test. Check console for details.');
    } finally {
      setIsSendingTestEmail(false);
    }
  };

  return (
    <div className='min-h-dvh overflow-hidden pb-24 px-5 pt-[max(env(safe-area-inset-top),3rem)]'>
      {/* Header */}
      <div className='flex items-center justify-between mb-8'>
        <h1 className='text-3xl font-bold text-zinc-900 dark:text-white'>
          Profile
        </h1>
        <button
          onClick={onLogout}
          className='flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-full transition-colors'
        >
          <LogOut size={14} />
          Logout
        </button>
      </div>

      <div className='space-y-3'>
        {/* Name + ID */}
        <div className='px-1 mb-5'>
          <p className='text-lg font-semibold text-white'>
            {userProfile.user_alias}
          </p>
          <p className='text-xs text-zinc-500 mt-0.5'>{userProfile.user_id}</p>
        </div>

        {/* Info rows */}
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl divide-y divide-zinc-800'>
          {/* Email */}
          <div className='flex items-center gap-3 px-4 py-3.5'>
            <Mail size={16} className='text-zinc-500 shrink-0' />
            <p className='text-sm text-zinc-300'>{userProfile.s_email_id}</p>
          </div>

          {/* Roll number */}
          <div className='flex items-center gap-3 px-4 py-3'>
            <Shield size={16} className='text-zinc-500 shrink-0' />
            {isEditingRoll ? (
              <div className='flex gap-2 flex-1'>
                <input
                  type='text'
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className='flex-1 px-2.5 py-1 text-sm bg-zinc-800 border border-zinc-700 rounded-lg text-white focus:outline-none focus:border-blue-500'
                  autoFocus
                />
                <button
                  onClick={handleSaveRollNumber}
                  className='px-3 py-1 text-sm font-medium bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors'
                >
                  Save
                </button>
              </div>
            ) : (
              <div className='flex items-center justify-between flex-1'>
                <p className='text-sm text-zinc-300'>{rollNumber}</p>
                <button
                  onClick={() => setIsEditingRoll(true)}
                  className='text-xs text-blue-500 hover:text-blue-400 transition-colors'
                >
                  Edit
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Test Email */}
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl'>
          <button
            onClick={handleSendTestEmail}
            disabled={isSendingTestEmail}
            className='w-full flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-800/60 rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          >
            <BellRing size={16} className='text-sky-500 shrink-0' />
            <div className='text-left flex-1'>
              <p className='text-sm font-medium text-white'>
                Test Deployed Poller
              </p>
              <p className='text-xs text-zinc-500'>
                Queues QStash against the deployed Cloudflare Worker
              </p>
            </div>
            {isSendingTestEmail && (
              <Loader2 size={14} className='text-zinc-500 animate-spin' />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
