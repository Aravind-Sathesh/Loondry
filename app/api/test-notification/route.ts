import { NextRequest, NextResponse } from 'next/server';
import { getQstash } from '@/app/lib/qstash';

const isLocalUrl = (value: string) => {
  try {
    const url = new URL(value);
    return (
      url.protocol !== 'https:' ||
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1' ||
      url.hostname === '[::1]'
    );
  } catch {
    return true;
  }
};

export async function POST(req: NextRequest) {
  const requestId = `test-worker-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  try {
    const body = await req.json();
    const instanceId = body.instance_id;
    const refreshToken = body.refresh_token;
    const workerUrl = process.env.ORDER_POLL_WORKER_URL?.trim();

    console.log(
      `[test-notification][${requestId}] Received deployed worker test request. workerUrl=${workerUrl || 'N/A'}, instanceId=${instanceId || 'N/A'}`,
    );

    if (!instanceId || !refreshToken) {
      console.error(
        `[test-notification][${requestId}] Missing required parameters.`,
      );
      return NextResponse.json(
        {
          message: 'Missing required parameters (instance_id, refresh_token).',
          requestId,
        },
        { status: 400 },
      );
    }

    if (!workerUrl) {
      console.error(
        `[test-notification][${requestId}] Missing ORDER_POLL_WORKER_URL.`,
      );
      return NextResponse.json(
        {
          message: 'Missing worker URL config. Set ORDER_POLL_WORKER_URL.',
          requestId,
        },
        { status: 400 },
      );
    }

    if (isLocalUrl(workerUrl)) {
      console.error(
        `[test-notification][${requestId}] Refusing to test non-deployed worker URL: ${workerUrl}`,
      );
      return NextResponse.json(
        {
          message:
            'ORDER_POLL_WORKER_URL must be a deployed https Worker URL for this test.',
          requestId,
        },
        { status: 400 },
      );
    }

    const qstash = getQstash();
    const result = await qstash.publishJSON({
      url: workerUrl,
      body: {
        instance_id: instanceId,
        refresh_token: refreshToken,
        poll_count: 0,
      },
      retries: 3,
    });

    console.log(
      `[test-notification][${requestId}] Deployed worker test enqueued. messageId=${JSON.stringify(result.messageId)}`,
    );

    return NextResponse.json({
      message: 'Deployed worker test enqueued',
      requestId,
      messageId: result.messageId,
      workerUrl,
    });
  } catch (error: Error | unknown) {
    console.error(
      `[test-notification][${requestId}] Deployed worker test error:`,
      error,
    );
    return NextResponse.json(
      {
        message: 'Failed to enqueue deployed worker test',
        error: error instanceof Error ? error.message : String(error),
        requestId,
      },
      { status: 500 },
    );
  }
}
