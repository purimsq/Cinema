import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import { generateOtpEmailHtml } from './emailTemplates';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ success: false, error: 'Method not allowed' });
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { email, otp, type, name } = body;

    if (!email || !otp) {
      res.status(400).json({ success: false, error: 'Email and OTP are required' });
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS,
      },
    });

    const isRecovery = type === 'recovery';
    const subject = isRecovery
      ? `[Cinema] Your Account Recovery Passcode: ${otp}`
      : `[Cinema] Your Verification Passcode: ${otp}`;

    const logoPath = path.resolve(process.cwd(), 'public/favicon.png');
    const attachments = fs.existsSync(logoPath)
      ? [{ filename: 'cinema-logo.png', path: logoPath, cid: 'cinemalogo' }]
      : [];

    await transporter.sendMail({
      from: `"Cinema Streaming" <${process.env.GMAIL_USER || 'primemonexa@gmail.com'}>`,
      to: email,
      subject,
      html: generateOtpEmailHtml(otp, isRecovery, name),
      attachments,
    });

    res.status(200).json({ success: true, message: 'OTP sent successfully' });
  } catch (error: any) {
    console.error('[Vercel OTP Error]:', error?.message || error);
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to dispatch verification email',
    });
  }
}
