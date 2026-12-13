import { NextResponse } from "next/server";
import { API_URL, getToken } from "@/lib/api";

export async function POST() {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/session/activity`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch (error) {
    console.error("Session activity API request failed:", error);
    return NextResponse.json(
      { message: "Session activity service is unavailable." },
      { status: 503 },
    );
  }

  return NextResponse.json(
    response.ok ? { ok: true } : { message: "Session activity update failed." },
    { status: response.status },
  );
}
