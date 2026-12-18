// Account email delivery. Supports SMTP (nodemailer), the Resend HTTPS API, or
// an operator-configured HTTPS webhook. No credentials, codes or tokens are logged.
const nodemailer = require('nodemailer');

function mailConfig() {
    return {
        smtpHost: (process.env.SMTP_HOST || '').trim(),
        smtpPort: Number(process.env.SMTP_PORT || 587),
        smtpSecure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
        smtpUser: (process.env.SMTP_USER || '').trim(),
        smtpPass: process.env.SMTP_PASS || '',
        resendKey: (process.env.RESEND_API_KEY || '').trim(),
        webhook: (process.env.ACCOUNT_MAIL_WEBHOOK || '').trim(),
        webhookKey: (process.env.ACCOUNT_MAIL_KEY || '').trim(),
        from: (process.env.MAIL_FROM || process.env.SMTP_USER || 'Learnio <no-reply@learnio.local>').trim()
    };
}

function mailProvider() {
    const c = mailConfig();
    if (c.smtpHost) return 'smtp';
    if (c.resendKey) return 'resend';
    if (c.webhook && c.webhook.startsWith('https://') && c.webhookKey) return 'webhook';
    return null;
}

function isMailConfigured() {
    return Boolean(mailProvider());
}

function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

async function deliver({ to, subject, text, html, purpose, code, link }) {
    const c = mailConfig();
    const provider = mailProvider();
    if (!provider) throw Object.assign(new Error('Account email delivery is not configured.'), { status: 503 });
    if (provider === 'smtp') {
        const transport = nodemailer.createTransport({
            host: c.smtpHost,
            port: c.smtpPort,
            secure: c.smtpSecure,
            auth: c.smtpUser ? { user: c.smtpUser, pass: c.smtpPass } : undefined,
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
        });
        try {
            await transport.sendMail({ from: c.from, to, subject, text, html });
        } finally {
            transport.close();
        }
        return;
    }
    if (provider === 'resend') {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${c.resendKey}` },
            body: JSON.stringify({ from: c.from, to: [to], subject, text, html }),
            signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw Object.assign(new Error('Account email delivery failed.'), { status: 503 });
        return;
    }
    const response = await fetch(c.webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${c.webhookKey}` },
        body: JSON.stringify({ to, subject, text, html, purpose, code, link }),
        signal: AbortSignal.timeout(10000),
        redirect: 'error'
    });
    if (!response.ok) throw Object.assign(new Error('Account email delivery failed.'), { status: 503 });
}

function verificationEmailHtml(code) {
    return `<!doctype html><html><body style="margin:0;padding:24px;background:#0b1020;font-family:Arial,Helvetica,sans-serif;color:#f2f5fc">
<div style="max-width:480px;margin:0 auto;background:#121a2e;border:1px solid #26334e;border-radius:16px;padding:28px">
<div style="font-size:22px;font-weight:800;letter-spacing:.3px;margin-bottom:6px">learn<span style="color:#8b72ff">io.</span></div>
<p style="color:#9aa8c2;margin:0 0 18px">Email verification</p>
<p style="line-height:1.6;margin:0 0 16px">Use this code to verify your Learnio account email address:</p>
<div style="font-size:34px;font-weight:800;letter-spacing:10px;text-align:center;padding:16px 8px;border-radius:12px;background:linear-gradient(135deg,#8b72ff,#51d6d0);color:#ffffff">${escapeHtml(code)}</div>
<p style="color:#9aa8c2;font-size:13px;line-height:1.6;margin:18px 0 0">The code expires in 15 minutes. If you did not create a Learnio account, ignore this email.</p>
</div></body></html>`;
}

async function sendVerificationCode({ email, code, name }) {
    const subject = 'Your Learnio verification code';
    const text = `Hello ${name || 'Learner'},\n\nYour Learnio verification code is ${code}.\nIt expires in 15 minutes.\n\nIf you did not create a Learnio account, ignore this email.`;
    await deliver({ to: email, subject, text, html: verificationEmailHtml(code), purpose: 'verify', code });
}

async function sendAccountLink({ email, purpose, token }) {
    const origin = process.env.APP_ORIGIN;
    if (!origin) throw Object.assign(new Error('Account email delivery is not configured.'), { status: 503 });
    const link = new URL('/', origin);
    link.hash = `account-${purpose}=${encodeURIComponent(token)}`;
    const reset = purpose === 'reset';
    const subject = reset ? 'Reset your Learnio password' : 'Verify your Learnio email';
    const text = reset
        ? `Use this link to reset your Learnio password: ${link.href}\nThe link expires in 30 minutes.`
        : `Use this link to verify your Learnio email: ${link.href}`;
    const html = `<p>${escapeHtml(reset ? 'Use this link to reset your Learnio password:' : 'Use this link to verify your Learnio email:')}</p><p><a href="${escapeHtml(link.href)}">${escapeHtml(link.href)}</a></p>${reset ? '<p>The link expires in 30 minutes.</p>' : ''}`;
    await deliver({ to: email, subject, text, html, purpose, link: link.href });
}

module.exports = { isMailConfigured, mailProvider, sendVerificationCode, sendAccountLink };
