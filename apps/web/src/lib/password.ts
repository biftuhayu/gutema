import { API_URL, getToken } from "@/lib/api";
import type { FormState } from "@app/types";

export async function verifyCurrentPassword(
  formData: FormData,
  fieldName = "currentPassword",
): Promise<FormState | undefined> {
  const password = String(formData.get(fieldName) ?? "");
  if (!password) return { error: "Enter your current password to confirm this change." };

  const token = await getToken();
  if (!token) return { error: "Please sign in again." };

  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/me/verify-password`, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password }),
    });
  } catch (error) {
    console.error("Could not reach the API for password verification:", error);
    return {
      error: "Cannot reach the server to verify your password. Check that the API is running, then try again.",
    };
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (
      response.status === 401 &&
      body?.message === "Incorrect password. Please try again."
    ) {
      return { error: body.message };
    }
    if (response.status === 401) return { error: "Please sign in again." };
    return { error: `Password verification failed (${response.status}).` };
  }
}
