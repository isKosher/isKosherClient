import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Server-side guard for every page in the (private) group — a second layer behind the middleware,
 * so a private page is never rendered for a request without the session cookie, even if the
 * middleware matcher changes. The backend still validates the token on every admin API call.
 */
export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  if (!cookieStore.get("access_token")) {
    redirect("/login");
  }
  return children;
}
