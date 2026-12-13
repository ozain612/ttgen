import { redirect } from "next/navigation";
import { auth } from "@/auth";

export async function getAccessToken(): Promise<string> {
  const session = await auth();
  if (!session?.accessToken) {
    throw new Error("Not signed in to Google. Please sign in again.");
  }
  return session.accessToken;
}

/** For server components / actions: require a signed-in admin session. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session;
}
