import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const token = req.headers.get('authorization');
    if (!token)
      return NextResponse.json(
        { message: 'Authorization header is missing' },
        { status: 401 },
      );

    const payload = await req.json();
    const apiUrl =
      'https://api.mobileoffize.com/core/api/formdata/v2/templateid/648f3c962722d33dc35c8e37';

    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token,
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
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
