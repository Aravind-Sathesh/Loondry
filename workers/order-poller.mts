import { Client, Receiver } from '@upstash/qstash';

interface Env {
  QSTASH_TOKEN: string;
  QSTASH_CURRENT_SIGNING_KEY: string;
  QSTASH_NEXT_SIGNING_KEY: string;
  RESEND_API_KEY: string;
  RESEND_TO_EMAIL: string;
}

interface PollPayload {
  instance_id?: string;
  refresh_token?: string;
  poll_count?: number;
}

const MAX_POLLS = 48;
const WORKER_VERSION = '2026-04-27-qstash-signature-url-fallback';
const FROM_EMAIL = 'Loondry <onboarding@resend.dev>';
const MOBILEOFFIZE_APP_ID = '45ed7a13-2a1e-4430-ae1b-5e8e1aae2483';
const MOBILEOFFIZE_TEAM_ID = 'BPA9NWV7LD6FRYN';
const MOBILEOFFIZE_TOKEN_URL =
  'https://api.mobileoffize.com/identity/api/account/token/v2';
const MOBILEOFFIZE_ORDER_URL =
  'https://api.mobileoffize.com/core/api/formdata/inboxview/query/view/Participated/templateid/648f3c962722d33dc35c8e37';

const json = (body: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(body), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

const normalizeEnvValue = (value: string | undefined) => {
  if (!value) return '';

  const trimmed = value.trim();
  if (trimmed.length < 2) return trimmed;

  const startsWithQuote = trimmed.startsWith('"') || trimmed.startsWith("'");
  const endsWithQuote = trimmed.endsWith('"') || trimmed.endsWith("'");
  if (startsWithQuote && endsWithQuote) {
    return trimmed.slice(1, -1).trim();
  }

  return trimmed;
};

const requiredEnv = (env: Env, key: keyof Env) => {
  const value = normalizeEnvValue(env[key]);

  if (!value) {
    throw new Error(`${key} is missing`);
  }

  return value;
};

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

const asCellValue = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : '-';
};

const formatReadyDateTime = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') {
    return '-';
  }

  const normalized =
    typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number(value)
      : value;
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  });
};

const buildReadyEmailPayload = ({
  recipient,
  instanceId,
  washNo,
  rackDetails,
  token,
  readyDateTime,
}: {
  recipient: string;
  instanceId: string;
  washNo?: string | null;
  rackDetails?: string | null;
  token?: string | null;
  readyDateTime?: string | number | null;
}) => {
  const formattedReadyDateTime = formatReadyDateTime(readyDateTime);
  const washNoValue = asCellValue(washNo || instanceId);
  const rackValue = asCellValue(rackDetails);
  const tokenValue = asCellValue(token);
  const subject = `Loondry: Order ${washNoValue} is ready for pickup`;

  return {
    from: FROM_EMAIL,
    to: recipient,
    subject,
    text: [
      `Your laundry order ${washNoValue} is now ready for pickup.`,
      `Ready: ${formattedReadyDateTime}`,
      '',
      'Details:',
      `- Wash no: ${washNoValue}`,
      `- Rack details: ${rackValue}`,
      `- Token: ${tokenValue}`,
    ].join('\n'),
    html: `
      <div style="max-width: 520px; margin: 0 auto; padding: 20px; background: #ffffff; border: 1px solid #e4e4e7; border-radius: 12px; font-family: Arial, sans-serif; color: #18181b; line-height: 1.45;">
        <h2 style="margin: 0 0 10px 0; font-size: 20px;">Loondry Update</h2>
        <p style="margin: 0 0 14px 0;">Your laundry order <strong>${washNoValue}</strong> is now ready for pickup.</p>
        <p style="margin: 0 0 14px 0;"><strong>Ready datetime:</strong> ${formattedReadyDateTime}</p>
        <div style="background: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; padding: 12px 14px;">
          <p style="margin: 0 0 8px 0; font-weight: 600;">Details</p>
          <ul style="margin: 0; padding-left: 18px;">
            <li><strong>Wash no:</strong> ${washNoValue}</li>
            <li><strong>Rack details:</strong> ${rackValue}</li>
            <li><strong>Token:</strong> ${tokenValue}</li>
          </ul>
        </div>
      </div>
    `,
  };
};

const makeQstash = (env: Env) =>
  new Client({
    token: requiredEnv(env, 'QSTASH_TOKEN'),
  });

async function enqueueNextPoll(env: Env, requestUrl: string, payload: PollPayload) {
  const qstash = makeQstash(env);
  const nextPollCount = (payload.poll_count || 0) + 1;

  return qstash.publishJSON({
    url: requestUrl,
    body: {
      ...payload,
      poll_count: nextPollCount,
    },
    delay: '1h',
    retries: 3,
  });
}

async function enqueueReadyEmail(
  env: Env,
  details: {
    instanceId: string;
    washNo?: string | null;
    rackDetails?: string | null;
    token?: string | null;
    readyDateTime?: string | number | null;
  },
) {
  const qstash = makeQstash(env);
  const resendApiKey = requiredEnv(env, 'RESEND_API_KEY');
  const recipient = requiredEnv(env, 'RESEND_TO_EMAIL');

  return qstash.publishJSON({
    url: 'https://api.resend.com/emails',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
    },
    body: buildReadyEmailPayload({
      recipient,
      ...details,
    }),
    retries: 3,
  });
}

async function verifyQstashRequest(request: Request, env: Env, body: string) {
  const signature = request.headers.get('upstash-signature');

  if (!signature) {
    return false;
  }

  const receiver = new Receiver({
    currentSigningKey: requiredEnv(env, 'QSTASH_CURRENT_SIGNING_KEY'),
    nextSigningKey: requiredEnv(env, 'QSTASH_NEXT_SIGNING_KEY'),
  });

  const url = new URL(request.url);
  const urlCandidates = [
    request.url,
    url.pathname === '/' && !url.search ? request.url.replace(/\/$/, '') : null,
  ].filter((candidate): candidate is string => !!candidate);

  for (const candidate of urlCandidates) {
    try {
      const verified = await receiver.verify({
        signature,
        body,
        url: candidate,
        upstashRegion: request.headers.get('upstash-region') || undefined,
        clockTolerance: 30,
      });

      if (verified) {
        return true;
      }
    } catch (error) {
      console.warn(
        `[order-poller] QStash signature verification failed for url=${candidate}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  try {
    const verifiedWithoutUrl = await receiver.verify({
      signature,
      body,
      upstashRegion: request.headers.get('upstash-region') || undefined,
      clockTolerance: 30,
    });

    if (verifiedWithoutUrl) {
      console.warn(
        '[order-poller] QStash signature verified without URL check after URL candidates failed.',
      );
      return true;
    }
  } catch (error) {
    console.warn(
      `[order-poller] QStash signature verification failed without URL check: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  return false;
}

async function handlePoll(request: Request, env: Env) {
  const requestId = `worker-poll-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  console.log(`[order-poller] version=${WORKER_VERSION}`);
  const rawBody = await request.text();
  const verified = await verifyQstashRequest(request, env, rawBody);

  if (!verified) {
    return json(
      {
        message: 'Invalid QStash signature',
        requestId,
        version: WORKER_VERSION,
      },
      { status: 401 },
    );
  }

  const payload = JSON.parse(rawBody) as PollPayload;
  const { instance_id, refresh_token, poll_count = 0 } = payload;

  if (!instance_id || !refresh_token) {
    return json(
      { message: 'Missing required payload parameters', requestId },
      { status: 400 },
    );
  }

  if (poll_count >= MAX_POLLS) {
    return json({ message: 'Max polls reached', requestId });
  }

  const tokenRes = await fetch(MOBILEOFFIZE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: MOBILEOFFIZE_APP_ID,
      grant_type: 'refresh_token',
      refresh_token,
      team_id: MOBILEOFFIZE_TEAM_ID,
      time_zone: 'Asia/Calcutta',
      user_agent: 'navigator.userAgent/1.0',
    }),
  });

  if (!tokenRes.ok) {
    const errorText = await tokenRes.text();
    console.error(`[${requestId}] Token refresh failed`, errorText);
    return json({ message: 'Token refresh failed', requestId }, { status: 500 });
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  const accessToken = tokenData.access_token;

  if (!accessToken) {
    return json({ message: 'Missing access token', requestId }, { status: 500 });
  }

  const pollRes = await fetch(MOBILEOFFIZE_ORDER_URL, {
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
  });

  if (!pollRes.ok) {
    const errorText = await pollRes.text();
    console.error(`[${requestId}] Polling failed`, errorText);
    return json({ message: 'Polling failed', requestId }, { status: 500 });
  }

  const pollData = await pollRes.json();
  const orderItems: Array<Record<string, unknown>> = Array.isArray(pollData)
    ? pollData
    : Array.isArray((pollData as { data?: unknown[] })?.data)
      ? ((pollData as { data: Array<Record<string, unknown>> }).data)
      : [];

  const order = orderItems.find((item) => {
    const itemData = (item.data || item) as Record<string, unknown>;
    return itemData._mo_instance_id === instance_id;
  });

  if (!order) {
    const response = await enqueueNextPoll(env, request.url, payload);
    return json({
      message: 'Order not found, enqueued next poll',
      requestId,
      messageId: response.messageId,
    });
  }

  const orderRecord = (order.data || order) as Record<string, unknown>;
  const status = orderRecord.status as string | undefined;

  if (status === 'READY FOR PICKUP') {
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
      (parentOrderRecord as Record<string, unknown>)._mo_updated_at,
      orderRecord._mo_recorded_at,
      orderRecord.date_given,
    );
    const response = await enqueueReadyEmail(env, {
      instanceId: instance_id,
      washNo,
      rackDetails,
      token,
      readyDateTime:
        typeof readyDateTime === 'string' || typeof readyDateTime === 'number'
          ? readyDateTime
          : null,
    });

    return json({
      message: 'Order ready, queued direct Resend email through QStash',
      requestId,
      messageId: response.messageId,
    });
  }

  if (status === 'COLLECTED') {
    return json({ message: 'Order collected, poll loop terminated', requestId });
  }

  const response = await enqueueNextPoll(env, request.url, payload);
  return json({
    message: 'Order pending, enqueued next poll',
    status,
    requestId,
    messageId: response.messageId,
  });
}

const orderPoller = {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return json({ message: 'Method not allowed' }, { status: 405 });
    }

    try {
      return await handlePoll(request, env);
    } catch (error) {
      console.error('[order-poller] Unhandled error', error);
      return json(
        {
          message: 'Internal server error',
          error: error instanceof Error ? error.message : String(error),
          version: WORKER_VERSION,
        },
        { status: 500 },
      );
    }
  },
};

export default orderPoller;
