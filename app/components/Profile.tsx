'use client';

import { useState } from 'react';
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
          alert(
            'Test notification sent! You should receive it shortly. Note: This requires active Firebase credentials in .env',
          );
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
    <div className='h-screen overflow-auto overflow-x-hidden pb-24 px-6 pt-8 bg-black'>
      <div className='flex items-center justify-between mb-8'>
        <h1 className='text-3xl font-bold text-zinc-900 dark:text-white'>
          Profile
        </h1>
        <button
          onClick={onLogout}
          className='flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-500 bg-red-500/10 hover:bg-red-500/20 rounded-full transition-colors'
        >
          <LogOut size={16} />
          Logout
        </button>
      </div>

      <div className='space-y-6'>
        {/* Profile Card */}
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl p-6'>
          <div className='flex items-center gap-4 mb-6'>
            <div className='h-16 w-16 bg-blue-500/20 text-blue-500 rounded-full flex items-center justify-center text-2xl font-bold'>
              {userProfile.user_alias.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className='text-xl font-semibold text-white'>
                {userProfile.user_alias}
              </h2>
              <p className='text-sm text-zinc-400'>ID: {userProfile.user_id}</p>
            </div>
          </div>

          <div className='space-y-4'>
            <div className='flex items-center gap-3 p-3 bg-zinc-950/50 rounded-xl'>
              <Mail className='text-zinc-500' size={20} />
              <div>
                <p className='text-xs text-zinc-500'>Email Address</p>
                <p className='text-sm text-zinc-300'>
                  {userProfile.s_email_id}
                </p>
              </div>
            </div>

            <div className='flex items-center gap-3 p-3 bg-zinc-950/50 rounded-xl'>
              <Shield className='text-zinc-500' size={20} />
              <div>
                <p className='text-xs text-zinc-500'>Designation</p>
                <p className='text-sm text-zinc-300'>
                  {userProfile.desig_name}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Settings / Actions */}
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl p-6'>
          <h3 className='text-sm font-medium text-zinc-400 mb-4'>
            Settings & Actions
          </h3>
          <button
            onClick={handleTestNotification}
            disabled={isTestingPush}
            className='w-full flex items-center justify-between p-4 bg-zinc-950/50 hover:bg-zinc-800/50 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
          >
            <div className='flex items-center gap-3'>
              <BellRing className='text-blue-500' size={20} />
              <div className='text-left'>
                <p className='text-sm font-medium text-white'>
                  Test Push Notifications
                </p>
                <p className='text-xs text-zinc-500'>
                  Send a test notification to your device
                </p>
              </div>
            </div>
            {isTestingPush && (
              <Loader2 className='text-zinc-500 animate-spin' size={16} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
