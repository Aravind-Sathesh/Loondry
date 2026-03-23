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
  const [isTestingQStash, setIsTestingQStash] = useState(false);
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

  const handleTestQStashPipeline = async () => {
    setIsTestingQStash(true);
    try {
      const { getToken } = await import('firebase/messaging');
      const { messaging } = await import('@/app/lib/firebase-client');
      const msg = await messaging();
      if (!msg) throw new Error('Messaging not supported');
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const fcmToken = await getToken(msg, {
          vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
        });
        if (fcmToken) {
          const histRes = await fetch('/api/get-history', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${auth.accessToken}`,
            },
          });
          const historyData = await histRes.json();
          if (!histRes.ok || !historyData || historyData.length === 0) {
            alert('No recent orders found to test with.');
            setIsTestingQStash(false);
            return;
          }
          const actualInstanceId = historyData[0].data._mo_instance_id;

          const res = await fetch('/api/schedule-poll', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              instance_id: actualInstanceId,
              refresh_token:
                localStorage.getItem('laundry_refresh_token') || 'dummy_token',
              fcm_token: fcmToken,
              delay: '5m',
            }),
          });
          const data = await res.json();
          if (res.ok) {
            alert(
              `Tracking scheduled! Will check order ${actualInstanceId} in 5m. Msg: ${data.messageId}`,
            );
          } else {
            alert(`Failed: ${data.message || JSON.stringify(data)}`);
          }
        } else {
          alert('Could not get FCM token. Please check your Firebase config.');
        }
      } else {
        alert('Notification permission denied.');
      }
    } catch (error) {
      console.error('Test QStash failed:', error);
      alert('Failed to schedule QStash test. Check console for details.');
    } finally {
      setIsTestingQStash(false);
    }
  };

  return (
    <div className='min-h-[100dvh] overflow-hidden pb-24 px-5 pt-[max(env(safe-area-inset-top),3rem)]'>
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

        {/* Test QStash Auto-Notifier Pipeline */}
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl'>
          <button
            onClick={handleTestQStashPipeline}
            disabled={isTestingQStash}
            className='w-full flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-800/60 rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          >
            <BellRing size={16} className='text-sky-500 shrink-0' />
            <div className='text-left flex-1'>
              <p className='text-sm font-medium text-white'>
                Test QStash Auto-Notifier (5m)
              </p>
              <p className='text-xs text-zinc-500'>
                Schedules a mock poll for 5 minutes from now
              </p>
            </div>
            {isTestingQStash && (
              <Loader2 size={14} className='text-zinc-500 animate-spin' />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
