import { NextRequest, NextResponse } from "next/server";
import { API_URL, getToken } from "@/lib/api";
import { forwardJsonResponse } from "@/lib/proxy-json";

export async function GET(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  const query = request.nextUrl.searchParams.toString();
  const response = await fetch(
    `${API_URL}/security-settings/audit${query ? `?${query}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  return forwardJsonResponse(response, "Security audit service");
}

export async function DELETE(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ message: "Sign in required." }, { status: 401 });

  const id = request.nextUrl.searchParams.get("id");
  const query = new URLSearchParams(request.nextUrl.searchParams);
  query.delete("id");
  const endpoint = id
    ? `${API_URL}/security-settings/audit/${encodeURIComponent(id)}`
    : `${API_URL}/security-settings/audit`;
  const queryString = query.toString();
  const response = await fetch(
    `${endpoint}${queryString ? `?${queryString}` : ""}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  return forwardJsonResponse(response, "Security audit service");
}
