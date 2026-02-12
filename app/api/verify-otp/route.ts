import { NextResponse } from 'next/server';

async function getFullUserProfile(refreshToken: string) {
  const tokenUrl = 'https://api.mobileoffize.com/identity/api/account/token/v2';
  const tokenResponse = await fetch(tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: '45ed7a13-2a1e-4430-ae1b-5e8e1aae2483',
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      team_id: 'BPA9NWV7LD6FRYN',
      time_zone: 'Asia/Calcutta',
      user_agent: 'Laundry-Next-App/1.0',
    }),
  });

  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok)
    throw new Error(tokenData.message || 'Failed to get access token');

  const payloadB64 = tokenData.access_token.split('.')[1];
  const payloadJson = Buffer.from(payloadB64, 'base64').toString('utf8');
  const userDetails = JSON.parse(payloadJson);

  return {
    accessToken: tokenData.access_token,
    userProfile: {
      user_id: userDetails.uid,
      user_alias: userDetails.udn,
      desig_id: userDetails.did,
      desig_name: userDetails.usr.split('@')[0],
      s_email_id: userDetails.usr,
    },
  };
}

export async function POST(req: Request) {
  try {
    const { requestId, otp } = await req.json();

    const verifyUrl =
      'https://api.mobileoffize.com/identity/api/account/auth/passwordless/v2';
    const verifyResponse = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: requestId, otp_code: otp }),
    });

    const verifyData = await verifyResponse.json();
    if (!verifyResponse.ok) {
      return NextResponse.json(verifyData, { status: verifyResponse.status });
    }

    const fullProfile = await getFullUserProfile(verifyData.refresh_token);

    return NextResponse.json(fullProfile, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { message: 'Internal Server Error', error: error.message },
      { status: 500 },
    );
  }
}
