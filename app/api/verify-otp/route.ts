import { NextResponse } from 'next/server';

async function getFullUserProfile(refreshToken: string) {
  try {
    const tokenUrl =
      'https://api.mobileoffize.com/identity/api/account/token/v2';
    const tokenResponse = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: '45ed7a13-2a1e-4430-ae1b-5e8e1aae2483',
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        team_id: 'BPA9NWV7LD6FRYN',
        time_zone: 'Asia/Calcutta',
        user_agent: 'navigator.userAgent/1.0',
      }),
    });

    const tokenData = (await tokenResponse.json()) as {
      access_token: string;
      refresh_token: string;
      message?: string;
    };
    if (!tokenResponse.ok)
      throw new Error(tokenData.message || 'Failed to get access token');

    const payloadB64 = tokenData.access_token.split('.')[1];
    const payloadJson = atob(payloadB64);
    const userDetails = JSON.parse(payloadJson);

    return {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token || refreshToken,
      userProfile: {
        user_id: userDetails.uid,
        user_alias: userDetails.udn,
        desig_id: userDetails.did,
        desig_name: userDetails.usr.split('@')[0],
        s_email_id: userDetails.usr,
      },
    };
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw error;
  }
}

export async function POST(req: Request) {
  try {
    const { requestId, otp } = await req.json();

    if (!requestId || !otp) {
      return NextResponse.json(
        { message: 'Missing requestId or otp' },
        { status: 400 },
      );
    }

    const verifyUrl =
      'https://api.mobileoffize.com/identity/api/account/auth/passwordless/v2';
    const verifyResponse = await fetch(verifyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request_id: requestId, otp_code: otp }),
    });

    const verifyData = (await verifyResponse.json()) as {
      refresh_token: string;
      message?: string;
    };
    if (!verifyResponse.ok) {
      return NextResponse.json(verifyData, { status: verifyResponse.status });
    }

    const fullProfile = await getFullUserProfile(verifyData.refresh_token);

    return NextResponse.json(fullProfile, { status: 200 });
  } catch (error: unknown) {
    console.error('Verify OTP Error:', error);
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { message: 'Internal Server Error', error: errorMessage },
      { status: 500 },
    );
  }
}
