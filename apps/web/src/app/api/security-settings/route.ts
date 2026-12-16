import { NextRequest, NextResponse } from "next/server";
import { API_URL, getToken } from "@/lib/api";
import { forwardJsonResponse } from "@/lib/proxy-json";

export async function GET() {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  const response = await fetch(`${API_URL}/security-settings`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  return forwardJsonResponse(response, "Security settings service");
}

export async function PATCH(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  const response = await fetch(`${API_URL}/security-settings`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: await request.text(),
    cache: "no-store",
  });
  return forwardJsonResponse(response, "Security settings service");
}
