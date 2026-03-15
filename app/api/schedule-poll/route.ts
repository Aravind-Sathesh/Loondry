import { NextRequest, NextResponse } from 'next/server';
import { getQstash } from '@/app/lib/qstash';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log(
      '[QStash] Webhook received for schedule-poll. Payload:',
      JSON.stringify(body),
    );
    const { instance_id, refresh_token, fcm_token, delay = '36h' } = body;

    if (!instance_id || !refresh_token || !fcm_token) {
      console.error(
        '[QStash] Missing required parameters. Aborting schedule-poll.',
      );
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
    // Publish the initial message to QStash, requesting a delay (default 36-hour) before the first hit
    const response = await qstash.publishJSON({
      url: `${domain}/api/poll-order`,
      body: {
        instance_id,
        refresh_token,
        fcm_token,
        poll_count: 0,
      },
      delay: delay,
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
