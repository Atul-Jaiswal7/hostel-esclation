import { NextResponse } from "next/server";
import { sendHtmlEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function GET() {
  try {
    const to = "atuljaiswalmanit@gmail.com";
    const subject = "Test Email from MANIT Hostel Escalation API";
    const html = `
      <div style="font-family: sans-serif; padding: 20px; color: #333;">
        <h2 style="color: #30475E;">MANIT Hostel Escalation System</h2>
        <p>Hello,</p>
        <p>This is a test email sent to verify that the Nodemailer/SMTP configuration is working properly.</p>
        <p style="margin-top: 20px; font-size: 0.8em; color: #666;">Sent from the test-email API endpoint.</p>
      </div>
    `;

    const result = await sendHtmlEmail(to, subject, html);

    if (result.success) {
      return NextResponse.json({
        success: true,
        message: `Test email sent successfully to ${to}`,
      });
    } else {
      return NextResponse.json(
        {
          success: false,
          message: "Failed to send email. Nodemailer might be unconfigured or skipped.",
          skipped: (result as any).skipped,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}
