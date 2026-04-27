import { NextRequest, NextResponse } from 'next/server';
import { verifySignatureAppRouter } from '@upstash/qstash/dist/nextjs';
import { getQstash } from '@/app/lib/qstash';
import { sendOrderReadyEmail } from '@/app/lib/mail';

// The maximum number of times to poll (e.g. 24 times = 24 hours if polled hourly)
const MAX_POLLS = 48;

const isValidDateValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') return false;

  const normalized =
    typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number(value)
      : value;

  return !Number.isNaN(new Date(normalized as string | number).getTime());
};

const firstValidDate = (...values: unknown[]) =>
  values.find((value) => isValidDateValue(value));

const toTrimmedString = (value: unknown) => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
};

async function handler(req: NextRequest) {
  const requestId = `poll-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  try {
    const payload = await req.json();
    console.log(
      `[QStash][${requestId}] Webhook received for poll-order. Payload:`,
      JSON.stringify(payload),
    );
    const { instance_id, refresh_token, poll_count = 0 } = payload;
    console.log(
      `[QStash][${requestId}] Extracting parameters: instance_id=${instance_id}, poll_count=${poll_count}`,
    );

    if (!instance_id || !refresh_token) {
      console.error(
        `[QStash][${requestId}] Missing required parameters. Aborting.`,
      );
      return NextResponse.json(
        { message: 'Missing required payload parameters' },
        { status: 400 },
      );
    }

    if (poll_count >= MAX_POLLS) {
      console.log(
        `[QStash] Max polls reached for order ${instance_id}. Stopping.`,
      );
      return NextResponse.json({ message: 'Max polls reached' });
    }

    // 1. Refresh the token
    const tokenUrl =
      'https://api.mobileoffize.com/identity/api/account/token/v2';
    const tokenRes = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: '45ed7a13-2a1e-4430-ae1b-5e8e1aae2483',
        grant_type: 'refresh_token',
        refresh_token: refresh_token,
        team_id: 'BPA9NWV7LD6FRYN',
        time_zone: 'Asia/Calcutta',
        user_agent: 'navigator.userAgent/1.0',
      }),
    });

    if (!tokenRes.ok) {
      console.error(
        `[QStash][${requestId}] Token refresh failed`,
        await tokenRes.text(),
      );
      // Returning 500 will make QStash retry the request later based on its retry policy
      return NextResponse.json(
        { message: 'Token refresh failed' },
        { status: 500 },
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // 2. Poll the order status
    const pollRes = await fetch(
      'https://api.mobileoffize.com/core/api/formdata/inboxview/query/view/Participated/templateid/648f3c962722d33dc35c8e37',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          filter: '_mo_sub={{_MO_USER_DESIGNATION}}',
          page_number: 1,
          page_size: 100,
          sort: '_mo_updated_at',
        }),
      },
    );

    if (!pollRes.ok) {
      console.error(
        `[poll-order][${requestId}] Polling failed`,
        await pollRes.text(),
      );
      return NextResponse.json({ message: 'Polling failed' }, { status: 500 });
    }

    const pollData = await pollRes.json();
    console.log(
      `[poll-order][${requestId}] Response type=${Array.isArray(pollData) ? 'array' : typeof pollData}, length=${Array.isArray(pollData) ? pollData.length : 'N/A'}, hasDataProp=${!!pollData?.data}`,
    );

    // The API returns a top-level array: [{ data: { _mo_instance_id, status, ... }, ... }]
    // Normalize: if it's already an array, use it; if it's { data: [...] }, use .data
    const orderItems: Array<Record<string, unknown>> = Array.isArray(pollData)
      ? pollData
      : Array.isArray(pollData?.data)
        ? pollData.data
        : [];

    // Search for the order - check both item._mo_instance_id and item.data._mo_instance_id
    const order = orderItems.find((item) => {
      const itemData = (item.data || item) as Record<string, unknown>;
      return itemData._mo_instance_id === instance_id;
    });

    // Extract status from the matching order's data sub-object
    const orderData = order
      ? ((order.data || order) as Record<string, unknown>)
      : null;

    if (!order) {
      console.log(
        `[poll-order][${requestId}] Order ${instance_id} not found in ${orderItems.length} items. Retrying later.`,
      );
      if (orderItems.length > 0) {
        const sampleItem = orderItems[0];
        const sampleData = (sampleItem.data || sampleItem) as Record<
          string,
          unknown
        >;
        console.log(
          `[poll-order][${requestId}] Sample item keys: ${Object.keys(sampleItem).join(', ')}`,
        );
        console.log(
          `[poll-order][${requestId}] Sample item._mo_instance_id=${sampleData._mo_instance_id}`,
        );
      }
      // Enqueue next poll
      await enqueueNextPoll(payload);
      return NextResponse.json({
        message: 'Order not found, enqueued next poll',
      });
    }

    const status = orderData!.status as string | undefined;
    console.log(
      `[poll-order][${requestId}] Found order ${instance_id}, status=${status}`,
    );

    if (status === 'READY FOR PICKUP') {
      const orderRecord = orderData || {};
      const parentOrderRecord = order || {};
      const washNo = toTrimmedString(orderRecord.wash_no);
      const rack = toTrimmedString(orderRecord._mo_rack);
      const rowNo = toTrimmedString(orderRecord._mo_row_no);
      const token = toTrimmedString(orderRecord._mo_token_no);
      const rackDetails = `${rack || ''}${rowNo || ''}`.trim() || null;
      const readyDateTime = firstValidDate(
        orderRecord.received_date,
        orderRecord.receive_date,
        orderRecord.received_at,
        orderRecord.ready_for_pickup_date,
        orderRecord.ready_date,
        orderRecord.laundry_received_at,
        orderRecord._mo_updated_at,
        parentOrderRecord._mo_updated_at,
        orderRecord._mo_recorded_at,
        orderRecord.date_given,
      );

      console.log(
        `[poll-order][${requestId}] Preparing ready email payload: washNo=${washNo || 'N/A'}, rackDetails=${rackDetails || 'N/A'}, token=${token || 'N/A'}, readyDateType=${typeof readyDateTime}`,
      );

      // 3. Send order-ready email
      try {
        const result = await sendOrderReadyEmail({
          instanceId: instance_id,
          washNo,
          rackDetails,
          token,
          readyDateTime:
            typeof readyDateTime === 'string' ||
            typeof readyDateTime === 'number'
              ? readyDateTime
              : null,
        });
        console.log(
          `[poll-order][${requestId}] Ready email sent for order ${instance_id}. recipientUsed=${result.recipientUsed}, resendId=${result.resendId || 'N/A'}, fromUsed=${result.fromUsed}, attempts=${result.attempts}`,
        );
        return NextResponse.json({
          message: 'Order ready, email sent',
          requestId,
          resendId: result.resendId,
          recipientUsed: result.recipientUsed,
          fromUsed: result.fromUsed,
          attempts: result.attempts,
        });
      } catch (mailError) {
        console.error(
          `[poll-order][${requestId}] Email send failed:`,
          mailError,
        );
        return NextResponse.json(
          { message: 'Order is ready but email send failed', requestId },
          { status: 500 },
        );
      }
    } else if (status === 'COLLECTED') {
      console.log(
        `[poll-order][${requestId}] Order ${instance_id} is COLLECTED. Stopping poll loop.`,
      );
      return NextResponse.json({
        message: 'Order collected, poll loop terminated',
      });
    } else {
      // Order is still pending or washing, enqueue next poll
      console.log(
        `[poll-order][${requestId}] Order ${instance_id} status is ${status}. Enqueueing next poll.`,
      );
      await enqueueNextPoll(payload);
      return NextResponse.json({
        message: 'Order pending, enqueued next poll',
      });
    }
  } catch (error: Error | unknown) {
    console.error(`[QStash][${requestId}] Webhook error:`, error);
    return NextResponse.json(
      {
        message: 'Internal server error',
        error: error instanceof Error ? error.message : String(error),
        requestId,
      },
      { status: 500 },
    );
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function enqueueNextPoll(currentPayload: any) {
  const nextPollCount = (currentPayload.poll_count || 0) + 1;
  // Netlify sets URL automatically; SITE_URL is a custom env var; fallback to hardcoded domain
  const domain =
    process.env.SITE_URL ||
    process.env.URL ||
    'https://loondry-submitter.netlify.app';
  const qstash = getQstash();
  await qstash.publishJSON({
    url: `${domain}/api/poll-order`,
    body: {
      ...currentPayload,
      poll_count: nextPollCount,
    },
    // Delay the next poll by 1 hour
    delay: '1h',
    retries: 3,
  });
}

// Ensure the endpoint can only be called by QStash
export const POST = verifySignatureAppRouter(handler, {
  currentSigningKey:
    process.env.QSTASH_CURRENT_SIGNING_KEY || 'dummy_current_key',
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY || 'dummy_next_key',
});
