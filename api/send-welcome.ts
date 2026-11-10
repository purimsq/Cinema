import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import { generateWelcomeEmailHtml } from './emailTemplates';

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
    const { email, name } = body;

    if (!email) {
      res.status(400).json({ success: false, error: 'Email is required' });
      return;
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
        pass: process.env.GMAIL_PASS,
      },
    });

    const logoPath = path.resolve(process.cwd(), 'public/favicon.png');
    const attachments = fs.existsSync(logoPath)
      ? [{ filename: 'cinema-logo.png', path: logoPath, cid: 'cinemalogo' }]
      : [];

    await transporter.sendMail({
      from: `"Cinema Streaming" <${process.env.GMAIL_USER || 'primemonexa@gmail.com'}>`,
      to: email,
      subject: 'Welcome to Cinema — Your Ad-Free Streaming Hub is Ready',
      html: generateWelcomeEmailHtml(name, email),
      attachments,
    });

    res.status(200).json({ success: true, message: 'Welcome email sent successfully' });
  } catch (error: any) {
    console.error('[Welcome Email Error]:', error?.message || error);
    res.status(500).json({
      success: false,
      error: error?.message || 'Failed to dispatch welcome email',
    });
  }
}
