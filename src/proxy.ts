import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Single-owner mode: there is no login screen. If APP_OWNER_EMAIL / APP_OWNER_PASSWORD are set,
 * the server signs the owner in automatically so Row Level Security still applies to every query.
 * DO NOT deploy publicly with these set unless the site itself is protected (VPN, basic auth, SSO).
 */
const PUBLIC_PATHS = /^\/(?:about|services|work|process|contact|characters|for)?(?:\/[^/]+)?\/?$/;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // The public company pages never read the database, so they skip the auth round-trip entirely.
  // (Without this, every page waited on the Supabase call, which was the main cause of slow loads.)
  if (PUBLIC_PATHS.test(pathname)) return NextResponse.next();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    // The public website runs without the private library: visitors get the normal "not found" page, not the notes for developers.
    if (process.env.NODE_ENV === "production") return NextResponse.rewrite(new URL("/not-here", request.url));
    return pathname === "/setup" ? NextResponse.next() : NextResponse.redirect(new URL("/setup", request.url));
  }
  if (pathname === "/login") return NextResponse.redirect(new URL("/", request.url));

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data: { user } } = await supabase.auth.getUser(); // validates the JWT; never trust getSession()
  if (!user && process.env.APP_OWNER_EMAIL && process.env.APP_OWNER_PASSWORD) {
    await supabase.auth.signInWithPassword({
      email: process.env.APP_OWNER_EMAIL,
      password: process.env.APP_OWNER_PASSWORD,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
