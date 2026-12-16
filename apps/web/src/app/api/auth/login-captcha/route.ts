import { NextResponse } from "next/server";
import { API_URL } from "@/lib/api";
import { forwardJsonResponse } from "@/lib/proxy-json";

export async function GET() {
  const response = await fetch(`${API_URL}/auth/login-captcha`, {
    cache: "no-store",
  }).catch(() => null);
  if (!response) {
    return NextResponse.json(
      { message: "Cannot reach the verification code service." },
      { status: 502 },
    );
  }
  return forwardJsonResponse(response, "Verification code service");
}
