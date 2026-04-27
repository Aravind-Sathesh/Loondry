import { NextRequest, NextResponse } from 'next/server';
import { getQstash } from '@/app/lib/qstash';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log('[schedule-poll] Payload:', JSON.stringify(body));
    const { instance_id, refresh_token, delay = '36h' } = body;
    const workerUrl = process.env.ORDER_POLL_WORKER_URL?.trim();

    if (!instance_id || !refresh_token) {
      console.error('[schedule-poll] Missing required parameters. Aborting.');
      return NextResponse.json(
        {
          message: 'Missing required parameters (instance_id, refresh_token)',
        },
        { status: 400 },
      );
    }

    if (!workerUrl) {
      console.error(
        '[schedule-poll] Missing worker URL config. Set ORDER_POLL_WORKER_URL.',
      );
      return NextResponse.json(
        {
          message: 'Missing worker URL config. Set ORDER_POLL_WORKER_URL.',
        },
        { status: 400 },
      );
    }

    const qstashToken = process.env.QSTASH_TOKEN;
    console.log(
      `[schedule-poll] targetUrl=${workerUrl}, delay=${delay}, tokenPresent=${!!qstashToken}, tokenPrefix=${qstashToken?.substring(0, 8)}...`,
    );

    const qstash = getQstash();
    console.log('[schedule-poll] Calling qstash.publishJSON...');

    const response = await qstash.publishJSON({
      url: workerUrl,
      body: {
        instance_id,
        refresh_token,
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
    console.error(
      '[schedule-poll] ERROR name:',
      error instanceof Error ? error.name : 'N/A',
    );
    console.error(
      '[schedule-poll] ERROR message:',
      error instanceof Error ? error.message : String(error),
    );
    console.error(
      '[schedule-poll] ERROR stack:',
      error instanceof Error ? error.stack : 'N/A',
    );
    return NextResponse.json(
      {
        message: 'Internal server error',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
