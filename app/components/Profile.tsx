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
  const [isTestingPush, setIsTestingPush] = useState(false);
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

  const handleTestNotification = async () => {
    setIsTestingPush(true);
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
          await fetch('/api/test-notification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fcm_token: fcmToken }),
          });
          alert('Test notification sent! You should receive it shortly.');
        } else {
          alert('Could not get FCM token. Please check your Firebase config.');
        }
      } else {
        alert('Notification permission denied.');
      }
    } catch (error) {
      console.error('Test notification failed:', error);
      alert('Failed to send test notification. Check console for details.');
    } finally {
      setIsTestingPush(false);
    }
  };

  return (
    <div className='h-screen overflow-auto pb-24 px-5 pt-8'>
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

        {/* Test notification */}
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl'>
          <button
            onClick={handleTestNotification}
            disabled={isTestingPush}
            className='w-full flex items-center gap-3 px-4 py-3.5 hover:bg-zinc-800/60 rounded-2xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          >
            <BellRing size={16} className='text-blue-500 shrink-0' />
            <div className='text-left flex-1'>
              <p className='text-sm font-medium text-white'>
                Test Push Notifications
              </p>
              <p className='text-xs text-zinc-500'>
                Send a test to this device
              </p>
            </div>
            {isTestingPush && (
              <Loader2 size={14} className='text-zinc-500 animate-spin' />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
