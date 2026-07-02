import { NextRequest, NextResponse } from 'next/server';
import { sendHtmlEmail } from '@/lib/email';

// Ensure this route runs on the Node.js runtime (not Edge)
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const { to, subject, body, type } = await request.json();

    if (!to || !subject || !body) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const result = await sendHtmlEmail(to, subject, body);

    if (result.success) {
      return NextResponse.json({ 
        success: true, 
        message: 'Email notification sent successfully' 
      });
    } else if (result.skipped) {
      return NextResponse.json({ 
        success: true, 
        message: 'Email notification skipped - Email service not configured',
        skipped: true
      });
    } else {
      return NextResponse.json(
        { error: 'Failed to send notification' },
        { status: 500 }
      );
    }
  } catch (error: any) {
    console.error('Error sending notification:', error);
    return NextResponse.json(
      {
        error: 'Failed to send notification',
        details: process.env.NODE_ENV === 'development' ? { message: error?.message || 'Unknown error' } : undefined,
      },
      { status: 500 }
    );
  }
}

