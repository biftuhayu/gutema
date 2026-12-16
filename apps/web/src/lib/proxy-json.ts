import { NextResponse } from "next/server";

export async function forwardJsonResponse(response: Response, service: string) {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return NextResponse.json(
      { message: `${service} returned an empty or invalid response.` },
      { status: 502 },
    );
  }
  return NextResponse.json(body, { status: response.status });
}
