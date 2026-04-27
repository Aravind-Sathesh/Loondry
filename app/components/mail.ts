import { Resend } from 'resend';

interface OrderReadyEmailParams {
  recipientEmail: string;
  instanceId: string;
  washNo?: string | null;
  rackDetails?: string | null;
  token?: string | null;
  readyDateTime?: string | number | null;
}

const getResendClient = () => {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error('RESEND_API_KEY is missing');
  }

  return new Resend(apiKey);
};

const getFromEmail = () =>
  process.env.RESEND_FROM_EMAIL || 'Loondry <onboarding@resend.dev>';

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
  recipientEmail,
  instanceId,
  washNo,
  rackDetails,
  token,
  readyDateTime,
}: OrderReadyEmailParams) {
  if (!recipientEmail) {
    throw new Error('Recipient email is missing');
  }

  const resend = getResendClient();
  const formattedReadyDateTime = formatReadyDateTime(readyDateTime);
  const washNoValue = asCellValue(washNo || instanceId);
  const rackValue = asCellValue(rackDetails);
  const tokenValue = asCellValue(token);

  const subject = `Loondry: Order ${washNoValue} is ready for pickup`;
  const text = [
    `Your laundry order ${washNoValue} is now ready for pickup.`,
    `Ready datetime: ${formattedReadyDateTime}`,
    `Wash no: ${washNoValue}`,
    `Rack details: ${rackValue}`,
    `Token: ${tokenValue}`,
  ].join('\n');

  await resend.emails.send({
    from: getFromEmail(),
    to: recipientEmail,
    subject,
    text,
    html: `
      <p>Your laundry order <strong>${washNoValue}</strong> is now ready for pickup.</p>
      <p><strong>Ready datetime:</strong> ${formattedReadyDateTime}</p>
      <table cellpadding="8" cellspacing="0" border="1" style="border-collapse: collapse; border-color: #d4d4d8; font-family: Arial, sans-serif; font-size: 14px;">
        <thead>
          <tr style="background-color: #f4f4f5;">
            <th align="left">Wash No</th>
            <th align="left">Rack Details</th>
            <th align="left">Token</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${washNoValue}</td>
            <td>${rackValue}</td>
            <td>${tokenValue}</td>
          </tr>
        </tbody>
      </table>
    `,
  });
}
