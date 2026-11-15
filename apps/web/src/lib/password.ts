import { API_URL, getMe } from "@/lib/api";
import type { FormState } from "@/lib/types";

export async function verifyCurrentPassword(
  formData: FormData,
  fieldName = "currentPassword",
): Promise<FormState | undefined> {
  const password = String(formData.get(fieldName) ?? "");
  if (!password) return { error: "Enter your current password to confirm this change." };

  const me = await getMe();
  let response: Response;
  try {
    response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: me.email, password }),
    });
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Password verification failed.",
    };
  }

  if (response.status === 401) {
    return { error: "Incorrect password. Please try again." };
  }
  if (!response.ok) {
    return { error: `Password verification failed (${response.status}).` };
  }
}
