import { NextRequest, NextResponse } from 'next/server';
import { getMessaging } from '@/app/lib/firebase-admin';

export async function POST(req: NextRequest) {
  try {
    const { fcm_token } = await req.json();

    if (!fcm_token) {
      return NextResponse.json(
        { message: 'Missing FCM token' },
        { status: 400 },
      );
    }

    const messaging = getMessaging();
    await messaging.send({
      token: fcm_token,
      notification: {
        title: 'Test Notification',
        body: 'If you see this, push notifications are working!',
      },
      webpush: {
        notification: {
          icon: '/icon-192x192.png',
        },
      },
    });

    return NextResponse.json({ message: 'Test notification sent' });
  } catch (error: Error | unknown) {
    console.error('Test notification error:', error);
    return NextResponse.json(
      {
        message: 'Failed to send test notification',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
