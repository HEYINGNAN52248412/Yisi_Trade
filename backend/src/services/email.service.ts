import { Resend } from "resend";
import { env } from "../config/env";

const resend = new Resend(env.RESEND_API_KEY);

// During development before verifying a domain in Resend, use "onboarding@resend.dev"
// as the from address — you can only send to your own email in that mode.
// After setting up domain verification in Resend, change to your own domain.
const FROM_ADDRESS = "Yisi Trade <onboarding@resend.dev>";

export async function sendVerificationEmail(to: string, token: string) {
  const verifyUrl = `${env.FRONTEND_URL}/verify-email?token=${token}`;

  await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: "Verify your Yisi Trade account",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #1a1a1a; margin-bottom: 16px;">Verify your email</h2>
        <p style="color: #555; line-height: 1.6;">
          Thanks for signing up for Yisi Trade. Please verify your email address by clicking the button below.
        </p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${verifyUrl}" style="background: #1677ff; color: #fff; padding: 12px 32px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
            Verify Email
          </a>
        </div>
        <p style="color: #999; font-size: 13px;">
          If the button doesn't work, copy and paste this link into your browser:<br/>
          <a href="${verifyUrl}" style="color: #1677ff;">${verifyUrl}</a>
        </p>
      </div>
    `,
    text: `Verify your Yisi Trade account: ${verifyUrl}`,
  });
}

export async function sendPasswordResetEmail(to: string, token: string) {
  const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${token}`;

  await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: "Reset your Yisi Trade password",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px;">
        <h2 style="color: #1a1a1a; margin-bottom: 16px;">Reset your password</h2>
        <p style="color: #555; line-height: 1.6;">
          We received a request to reset your Yisi Trade password. Click the button below to set a new password.
        </p>
        <div style="text-align: center; margin: 32px 0;">
          <a href="${resetUrl}" style="background: #1677ff; color: #fff; padding: 12px 32px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
        </div>
        <p style="color: #999; font-size: 13px;">
          This link expires in 1 hour. If you didn't request this, ignore this email.<br/><br/>
          If the button doesn't work, copy and paste this link into your browser:<br/>
          <a href="${resetUrl}" style="color: #1677ff;">${resetUrl}</a>
        </p>
      </div>
    `,
    text: `Reset your Yisi Trade password: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`,
  });
}
