import { NextResponse } from 'next/server';
import fetch from 'node-fetch';

async function getFullUserProfile(accessToken: string) {
  const payloadB64 = accessToken.split('.')[1];
  const payloadJson = Buffer.from(payloadB64, 'base64').toString('utf8');
  const userDetails = JSON.parse(payloadJson);

  return {
    user_id: userDetails.uid,
    user_alias: userDetails.udn,
    desig_id: userDetails.did,
    desig_name: userDetails.usr.split('@')[0],
    s_email_id: userDetails.usr,
  };
}

export async function POST(req: Request) {
  try {
    const { refreshToken } = await req.json();

    if (!refreshToken) {
      return NextResponse.json(
        { message: 'Refresh token missing' },
        { status: 400 },
      );
    }

    // Exchange the Refresh Token for a new Access Token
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
      refresh_token?: string;
      message?: string;
    };

    if (!tokenResponse.ok) {
      return NextResponse.json(tokenData, { status: tokenResponse.status });
    }

    // Parse user details from the new access token
    const userProfile = await getFullUserProfile(tokenData.access_token);

    // Return everything needed to resume the session
    return NextResponse.json(
      {
        accessToken: tokenData.access_token,
        // The API usually returns a NEW refresh token, we should update it
        refreshToken: tokenData.refresh_token || refreshToken,
        userProfile,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      { message: 'Internal Server Error', error: errorMessage },
      { status: 500 },
    );
  }
}
