import { NextRequest, NextResponse } from "next/server";
import { API_URL, getToken } from "@/lib/api";
import { forwardJsonResponse } from "@/lib/proxy-json";

const actions = new Set(["enroll", "confirm", "disable"]);

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ action: string }> },
) {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  const { action } = await context.params;
  if (!actions.has(action)) {
    return NextResponse.json({ message: "Unknown MFA action." }, { status: 404 });
  }

  const response = await fetch(`${API_URL}/auth/me/mfa/${action}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: await request.text(),
    cache: "no-store",
  });
  return forwardJsonResponse(response, "Authenticator service");
}
