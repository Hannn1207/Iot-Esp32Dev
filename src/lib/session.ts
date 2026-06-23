import { SignJWT, jwtVerify } from 'jose';
import { NextRequest, NextResponse } from 'next/server';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'iot-super-secret-jwt-key-2026-server-room'
);

export const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'iot_session';
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export async function encrypt(payload: Record<string, unknown>) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(JWT_SECRET);
}

export async function decrypt(input: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(input, JWT_SECRET, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch {
    return null;
  }
}

export async function getSession(req: NextRequest) {
  const session = req.cookies.get(COOKIE_NAME)?.value;
  if (!session) return null;
  return await decrypt(session);
}

export async function createSession(
  response: NextResponse,
  user: { id: string; name: string; email: string; role: string }
) {
  const encrypted = await encrypt(user);
  response.cookies.set({
    name: COOKIE_NAME,
    value: encrypted,
    httpOnly: true,
    expires: new Date(Date.now() + SESSION_DURATION),
    path: '/',
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export function destroySession(response: NextResponse) {
  response.cookies.set({
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    expires: new Date(0),
    path: '/',
  });
}
