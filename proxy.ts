import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken, signToken, TokenPayload } from './lib/auth/jwt';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.match(/\.(.*)$/)
  ) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('access_token')?.value;
  const refreshToken = request.cookies.get('refresh_token')?.value;

  let payload: TokenPayload | null = null;
  let newAccessToken: string | null = null;

  if (accessToken) {
    const verified = await verifyToken(accessToken);
    if (verified && verified.userId) {
      payload = verified;
    }
  }

  if (!payload && refreshToken) {
    const refreshPayload = await verifyToken(refreshToken, 'refresh');
    if (refreshPayload && refreshPayload.userId) {
      payload = refreshPayload;
      newAccessToken = await signToken({
        userId: refreshPayload.userId,
        role: refreshPayload.role,
        universityId: refreshPayload.universityId,
      }, '15m', 'access');
    }
  }

  const isAuthRoute = pathname === '/login' || pathname === '/signup';
  const isRootRoute = pathname === '/';
  const isStudentRoute = pathname.startsWith('/student');
  const isInstructorRoute = pathname.startsWith('/instructor');
  const isAdminRoute = pathname.startsWith('/admin');

  let response: NextResponse | null = null;

  if (payload) {
    if (isAuthRoute || isRootRoute) {
      // Redirect already-logged-in users to their correct dashboard
      if (payload.role === 'STUDENT') {
        response = NextResponse.redirect(new URL('/student', request.url));
      } else if (payload.role === 'SUPER_ADMIN') {
        response = NextResponse.redirect(new URL('/admin', request.url));
      } else {
        response = NextResponse.redirect(new URL('/instructor', request.url));
      }
    } else if (isStudentRoute && payload.role !== 'STUDENT') {
      // Non-students trying to access /student/* go to their dashboard
      response = NextResponse.redirect(new URL(
        payload.role === 'SUPER_ADMIN' ? '/admin' : '/instructor',
        request.url
      ));
    } else if (isInstructorRoute && payload.role !== 'INSTRUCTOR') {
      // Non-instructors trying to access /instructor/* go to their dashboard
      response = NextResponse.redirect(new URL(
        payload.role === 'SUPER_ADMIN' ? '/admin' : '/student',
        request.url
      ));
    } else if (isAdminRoute && payload.role !== 'SUPER_ADMIN') {
      // Non-admins trying to access /admin/* go to their dashboard
      response = NextResponse.redirect(new URL(
        payload.role === 'INSTRUCTOR' ? '/instructor' : '/student',
        request.url
      ));
    }
  } else {
    if (isStudentRoute || isInstructorRoute || isAdminRoute || isRootRoute) {
      response = NextResponse.redirect(new URL('/login', request.url));
    }
  }

  response = response || NextResponse.next();

  if (newAccessToken) {
    response.cookies.set('access_token', newAccessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60,
    });
  }

  return response;
}