import { NextRequest, NextResponse } from 'next/server';
import { getQstash } from '@/app/lib/qstash';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log(
      '[schedule-poll] Payload:',
      JSON.stringify(body),
    );
    const { instance_id, refresh_token, fcm_token, delay = '36h' } = body;

    if (!instance_id || !refresh_token || !fcm_token) {
      console.error(
        '[schedule-poll] Missing required parameters. Aborting.',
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

    const targetUrl = `${domain}/api/poll-order`;
    const qstashToken = process.env.QSTASH_TOKEN;
    console.log(
      `[schedule-poll] domain=${domain}, targetUrl=${targetUrl}, delay=${delay}, tokenPresent=${!!qstashToken}, tokenPrefix=${qstashToken?.substring(0, 8)}...`,
    );

    const qstash = getQstash();
    console.log('[schedule-poll] Calling qstash.publishJSON...');

    const response = await qstash.publishJSON({
      url: targetUrl,
      body: {
        instance_id,
        refresh_token,
        fcm_token,
        poll_count: 0,
      },
      delay: delay,
      retries: 3,
    });

    console.log(
      '[schedule-poll] QStash publish succeeded:',
      JSON.stringify(response),
    );

    return NextResponse.json({
      message: 'Successfully scheduled poll',
      messageId: response.messageId,
    });
  } catch (error: Error | unknown) {
    console.error('[schedule-poll] ERROR name:', error instanceof Error ? error.name : 'N/A');
    console.error('[schedule-poll] ERROR message:', error instanceof Error ? error.message : String(error));
    console.error('[schedule-poll] ERROR stack:', error instanceof Error ? error.stack : 'N/A');
    return NextResponse.json(
      {
        message: 'Internal server error',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
