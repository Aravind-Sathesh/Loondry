import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const token = req.headers.get('authorization');
    if (!token)
      return NextResponse.json(
        { message: 'Authorization header is missing' },
        { status: 401 },
      );

    const apiUrl =
      'https://api.mobileoffize.com/core/api/formdata/inboxview/query/view/Participated/templateid/648f3c962722d33dc35c8e37';

    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        filter: '_mo_sub={{_MO_USER_DESIGNATION}}',
        page_number: 1,
        page_size: 100,
        sort: '_mo_updated_at',
      }),
    });

    const data = await apiResponse.json();
    return NextResponse.json(data, { status: apiResponse.status });
  } catch (error) {
    return NextResponse.json(
      { message: 'Internal Server Error', error: error.message },
      { status: 500 },
    );
  }
}
