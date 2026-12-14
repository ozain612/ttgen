import { auth } from "@/auth";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAdmin =
    pathname.startsWith("/admin") || pathname.startsWith("/api/admin");
  if (isAdmin && !req.auth) {
    return Response.redirect(new URL("/login", req.url));
  }
});

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
