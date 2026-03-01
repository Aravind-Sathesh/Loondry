import { NextRequest, NextResponse } from 'next/server';
import { getQstash } from '@/app/lib/qstash';

export async function POST(req: NextRequest) {
  try {
    const { instance_id, refresh_token, fcm_token } = await req.json();

    if (!instance_id || !refresh_token || !fcm_token) {
      return NextResponse.json(
        {
          message:
            'Missing required parameters (instance_id, refresh_token, fcm_token)',
        },
        { status: 400 },
      );
    }

    const host = req.headers.get('host');
    const protocol = host?.includes('localhost') ? 'http' : 'https';
    const domain = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : `${protocol}://${host}`;

    const qstash = getQstash();
    // Publish the initial message to QStash, requesting a 36-hour delay before the first hit
    const response = await qstash.publishJSON({
      url: `${domain}/api/poll-order`,
      body: {
        instance_id,
        refresh_token,
        fcm_token,
        poll_count: 0,
      },
      delay: '36h',
      retries: 3,
    });

    return NextResponse.json({
      message: 'Successfully scheduled poll',
      messageId: response.messageId,
    });
  } catch (error: Error | unknown) {
    console.error('Error scheduling poll:', error);
    return NextResponse.json(
      {
        message: 'Internal server error',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
