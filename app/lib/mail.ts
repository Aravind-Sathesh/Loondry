import { Resend } from 'resend';

interface OrderReadyEmailParams {
  instanceId: string;
  washNo?: string | null;
  rackDetails?: string | null;
  token?: string | null;
  readyDateTime?: string | number | null;
}

interface SendOrderReadyEmailResult {
  resendId: string | null;
  recipientUsed: string;
  fromUsed: string;
  attempts: number;
}

const FROM_EMAIL = 'Loondry <onboarding@resend.dev>';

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

const getResendClient = () => {
  const rawApiKey = process.env.RESEND_API_KEY;
  const apiKey = normalizeEnvValue(rawApiKey);

  if (!apiKey) {
    throw new Error('RESEND_API_KEY is missing');
  }

  if (rawApiKey && rawApiKey !== apiKey) {
    console.warn(
      '[mail] RESEND_API_KEY appears quoted or padded. Using normalized value.',
    );
  }

  console.log(
    `[mail] Resend client initialized. keyPrefix=${apiKey.slice(0, 6)}, keyLength=${apiKey.length}`,
  );

  return new Resend(apiKey);
};

const getFromEmail = () => FROM_EMAIL;

const getRecipientFromEnv = () => {
  const recipient = normalizeEnvValue(process.env.RESEND_TO_EMAIL);

  if (recipient) {
    return recipient;
  }

  throw new Error('Missing recipient configuration. Set RESEND_TO_EMAIL.');
};

const maskEmail = (email: string) => {
  const [localPart, domain] = email.split('@');
  if (!localPart || !domain) return email;

  if (localPart.length <= 2) {
    return `${localPart[0] || '*'}*@${domain}`;
  }

  return `${localPart[0]}***${localPart[localPart.length - 1]}@${domain}`;
};

const getErrorMessage = (error: unknown) => {
  if (!error) return 'Unknown error';
  if (typeof error === 'string') return error;

  if (typeof error === 'object') {
    const asRecord = error as Record<string, unknown>;
    const message = asRecord.message;
    if (typeof message === 'string' && message.trim().length > 0) {
      return message;
    }
  }

  return JSON.stringify(error);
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

export async function sendOrderReadyEmail({
  instanceId,
  washNo,
  rackDetails,
  token,
  readyDateTime,
}: OrderReadyEmailParams): Promise<SendOrderReadyEmailResult> {
  const resend = getResendClient();
  const recipientUsed = getRecipientFromEnv();

  const fromEmail = getFromEmail();
  const formattedReadyDateTime = formatReadyDateTime(readyDateTime);
  const washNoValue = asCellValue(washNo || instanceId);
  const rackValue = asCellValue(rackDetails);
  const tokenValue = asCellValue(token);

  const subject = `Loondry: Order ${washNoValue} is ready for pickup`;
  const text = [
    `Your laundry order ${washNoValue} is now ready for pickup.`,
    `Ready: ${formattedReadyDateTime}`,
    '',
    'Details:',
    `- Wash no: ${washNoValue}`,
    `- Rack details: ${rackValue}`,
    `- Token: ${tokenValue}`,
  ].join('\n');

  const basePayload = {
    to: recipientUsed,
    subject,
    text,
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

  let attempts = 1;
  let fromUsed = fromEmail;

  console.log(
    `[mail] Attempt 1 sending ready email. to=${maskEmail(recipientUsed)}, from=${fromUsed}, instanceId=${instanceId}, washNo=${washNoValue}`,
  );
  let resendResponse = await resend.emails.send({
    from: fromUsed,
    ...basePayload,
  });

  if (resendResponse.error && fromUsed !== FROM_EMAIL) {
    const firstErrorMessage = getErrorMessage(resendResponse.error);
    attempts = 2;
    fromUsed = FROM_EMAIL;
    console.warn(
      `[mail] Attempt 1 failed. Retrying with fallback sender ${FROM_EMAIL}. firstError=${firstErrorMessage}`,
    );

    resendResponse = await resend.emails.send({
      from: fromUsed,
      ...basePayload,
    });
  }

  if (resendResponse.error) {
    const providerMessage = getErrorMessage(resendResponse.error);
    console.error(
      `[mail] Resend rejected email after ${attempts} attempt(s). to=${maskEmail(recipientUsed)}, from=${fromUsed}, instanceId=${instanceId}, error=${providerMessage}`,
      resendResponse.error,
    );
    throw new Error(
      `Resend rejected email: ${providerMessage}. Diagnostics: from=${fromUsed}, attempts=${attempts}, keyPrefix=${normalizeEnvValue(process.env.RESEND_API_KEY).slice(0, 6)}, keyLength=${normalizeEnvValue(process.env.RESEND_API_KEY).length}. Hint: verify RESEND_API_KEY, use onboarding@resend.dev for testing, and ensure sandbox recipient constraints are satisfied.`,
    );
  }

  const resendId = resendResponse.data?.id || null;
  console.log(
    `[mail] Email accepted by Resend. to=${maskEmail(recipientUsed)}, from=${fromUsed}, instanceId=${instanceId}, resendId=${resendId || 'N/A'}, attempts=${attempts}`,
  );

  return { resendId, recipientUsed, fromUsed, attempts };
}
