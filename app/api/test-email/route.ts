import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import validator from 'validator';
import { brandPalette, branding } from '@/lib/branding';

export async function GET(req: NextRequest) {
  // Only allow this endpoint in development
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'This endpoint is only available in development mode' }, { status: 403 });
  }

  try {
    // Extract test email from query parameter
    const { searchParams } = new URL(req.url);
    const testEmail = searchParams.get('email');
    
    // Validation avec Validator.js
    if (!testEmail || !validator.isEmail(testEmail)) {
      console.error("Email invalide fourni:", testEmail);
      return NextResponse.json({ error: 'Email valide requis' }, { status: 400 });
    }

    // Create transporter with environment variables
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SERVER_HOST,
      port: Number(process.env.EMAIL_SERVER_PORT),
      secure: process.env.EMAIL_SERVER_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_SERVER_USER,
        pass: process.env.EMAIL_SERVER_PASSWORD,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    // Send test email
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: testEmail,
      subject: `Test Email from ${branding.workbookCreator}`,
      text: `This is a test email from ${branding.workbookCreator}. If you received this, your email configuration is working!`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 5px;">
          <h2 style="color: ${brandPalette.primary};">${branding.workbookCreator} Email Test</h2>
          <p>This is a test email from ${branding.workbookCreator}.</p>
          <p>If you received this, your email configuration is working correctly!</p>
          <p>Email configuration:</p>
          <ul>
            <li>SMTP Host: ${process.env.EMAIL_SERVER_HOST}</li>
            <li>SMTP Port: ${process.env.EMAIL_SERVER_PORT}</li>
            <li>From Address: ${process.env.EMAIL_FROM}</li>
          </ul>
          <p style="font-size: 12px; color: #666; margin-top: 30px;">
            This is an automated message, please do not reply.
          </p>
        </div>
      `,
    });

    return NextResponse.json({
      success: true,
      message: 'Test email sent successfully',
      details: {
        messageId: info.messageId,
        envelope: info.envelope,
      },
    });
  } catch (error) {
    console.error('Error sending test email:', error);
    return NextResponse.json({
      error: 'Failed to send test email',
      details: error instanceof Error ? error.message : String(error),
    }, { status: 500 });
  }
}
