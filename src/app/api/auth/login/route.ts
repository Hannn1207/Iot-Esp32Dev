import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { createSession } from '@/lib/session';
import bcrypt from 'bcryptjs';

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Auto-seed default admin if database contains zero users
    const userCount = await prisma.user.count();
    const defaultEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@server.local';
    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'adminpassword123';

    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash(defaultPassword, 10);
      await prisma.user.create({
        data: {
          name: 'Administrator',
          email: defaultEmail,
          password: hashedPassword,
          role: 'admin',
        },
      });
    }

    // Retrieve user from database
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Verify hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Respond with user details and establish session cookie
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

    await createSession(response, {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    return response;
  } catch (error) {
    console.error('Login API error:', error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: 'An internal server error occurred.' },
      { status: 500 }
    );
  }
}
