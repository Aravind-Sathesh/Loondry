import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const token = req.headers.get('authorization');
    if (!token)
      return NextResponse.json(
        { message: 'Authorization header is missing' },
        { status: 401 },
      );

    const { instanceId, userProfile } = await req.json();

    if (!instanceId || !userProfile) {
      return NextResponse.json(
        { message: 'Missing instanceId or userProfile' },
        { status: 400 },
      );
    }

    const apiUrl = `https://api.mobileoffize.com/core/api/formdata/v2/templateid/648f3c962722d33dc35c8e37/instanceid/${instanceId}`;

    const now = Date.now();

    const payload = {
      meta: {
        template_id: '648f3c962722d33dc35c8e37',
        view_name: '_mo_pickup',
        team_id: 'BPA9NWV7LD6FRYN',
        user_profile: {
          user_id: userProfile.user_id,
          user_alias: userProfile.user_alias,
          desig_id: userProfile.desig_id,
          desig_name: userProfile.desig_name,
        },
        time_zone: 'Asia/Calcutta',
        user_agent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        status: 'PENDING',
      },
      payload: {
        pickup_date: now,
        pickup_conf: 'YES - Counted and Picked all Clothes',
        status: 'COLLECTED',
        _mo_start_time: now - 2000,
        _mo_recorded_at: now,
        _mo_end_time: now,
        _mo_instance_id: instanceId,
      },
    };

    const apiResponse = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await apiResponse.json();

    if (!apiResponse.ok) {
      return NextResponse.json(data, { status: apiResponse.status });
    }

    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error('Collect Order Error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error', error: error.message },
      { status: 500 },
    );
  }
}
