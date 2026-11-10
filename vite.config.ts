import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import nodemailer from 'nodemailer';
import path from 'path';
import fs from 'fs';
import { generateOtpEmailHtml, generateWelcomeEmailHtml } from './src/services/emailTemplates.ts';

function otpApiPlugin(): Plugin {
  return {
    name: 'otp-email-api',
    configureServer(server) {
      const logoPath = path.resolve(process.cwd(), 'public/favicon.png');
      const getAttachments = () =>
        fs.existsSync(logoPath)
          ? [
              {
                filename: 'cinema-logo.png',
                path: logoPath,
                cid: 'cinemalogo',
              },
            ]
          : [];

      server.middlewares.use(async (req, res, next) => {
        // 1. Handle Send OTP
        if (req.url === '/api/send-otp' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', async () => {
            try {
              const { email, otp, type, name } = JSON.parse(body || '{}');
              if (!email || !otp) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Email and OTP are required' }));
                return;
              }

              const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                  user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
                  pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
                },
              });

              const isRecovery = type === 'recovery';
              const subject = isRecovery
                ? `[Cinema] Your Account Recovery Passcode: ${otp}`
                : `[Cinema] Your Verification Passcode: ${otp}`;

              await transporter.sendMail({
                from: `"Cinema Streaming" <${process.env.GMAIL_USER || 'primemonexa@gmail.com'}>`,
                to: email,
                subject,
                html: generateOtpEmailHtml(otp, isRecovery, name),
                attachments: getAttachments(),
              });

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, message: 'OTP sent successfully' }));
            } catch (err: any) {
              console.error('[OTP Mailer Error]:', err?.message || err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: err?.message || 'Failed to dispatch OTP email',
                })
              );
            }
          });
        }
        // 2. Handle Send Welcome / Onboarding Email
        else if (req.url === '/api/send-welcome' && req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', async () => {
            try {
              const { email, name } = JSON.parse(body || '{}');
              if (!email) {
                res.statusCode = 400;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Email is required' }));
                return;
              }

              const transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                  user: process.env.GMAIL_USER || 'primemonexa@gmail.com',
                  pass: process.env.GMAIL_PASS || 'isxw gvsv pivk skcg',
                },
              });

              await transporter.sendMail({
                from: `"Cinema Streaming" <${process.env.GMAIL_USER || 'primemonexa@gmail.com'}>`,
                to: email,
                subject: 'Welcome to Cinema — Your Ad-Free Streaming Hub is Ready',
                html: generateWelcomeEmailHtml(name, email),
                attachments: getAttachments(),
              });

              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: true, message: 'Welcome email sent successfully' }));
            } catch (err: any) {
              console.error('[Welcome Mailer Error]:', err?.message || err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  error: err?.message || 'Failed to dispatch welcome email',
                })
              );
            }
          });
        } else {
          next();
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    otpApiPlugin(),
  ],
  server: {
    port: 5174,
  },
});
