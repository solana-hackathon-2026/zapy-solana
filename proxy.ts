// Sends visitors without a session away from the panel and keeps sessions fresh.
import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { sessionCookieOptions } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let signedIn = false;
  if (url && key) {
    try {
      const supabase = createServerClient(url, key, {
        cookieOptions: sessionCookieOptions,
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(cookiesToSet, headers) {
            for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
            response = NextResponse.next({ request });
            for (const { name, value, options } of cookiesToSet) {
              response.cookies.set(name, value, options);
            }
            for (const [name, value] of Object.entries(headers)) {
              response.headers.set(name, value);
            }
          },
        },
      });
      const { data } = await supabase.auth.getClaims();
      signedIn = Boolean(data?.claims.sub);
    } catch {
      signedIn = false;
    }
  }
  if (signedIn) return response;

  // Also the answer when Supabase is not configured: the panel stays closed.
  const redirect = NextResponse.redirect(new URL("/login", request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

// Every folder in app/(freelancer) must be listed here; a test checks it.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/invoices/:path*",
    "/clients/:path*",
    "/reminders/:path*",
    "/taxes/:path*",
    "/settings/:path*",
  ],
};
