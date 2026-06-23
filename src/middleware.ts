import { NextRequest, NextResponse } from 'next/server';
import { decrypt, COOKIE_NAME } from './lib/session';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // Skip static assets, favicon, and auth API routes
  if (
    path.startsWith('/_next') ||
    path.startsWith('/favicon.ico') ||
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/logout')
  ) {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get(COOKIE_NAME)?.value;
  const session = sessionToken ? await decrypt(sessionToken) : null;

  const isProtectedRoute = path.startsWith('/dashboard');
  const isLoginRoute = path === '/login';

  // If visiting the root route, redirect based on authentication status
  if (path === '/') {
    if (session) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Redirect unauthenticated requests to login page
  if (isProtectedRoute && !session) {
    const loginUrl = new URL('/login', request.url);
    // Optional: save search params to redirect back after login
    return NextResponse.redirect(loginUrl);
  }

  // Redirect authenticated requests away from login page to dashboard
  if (isLoginRoute && session) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (handled explicitly or open)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
