function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value) {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function row(label, value) {
  return `
    <tr>
      <td style="padding:11px 0;color:#64748b;font-size:13px;vertical-align:top;width:34%;border-bottom:1px solid #edf2f7;">${escapeHtml(label)}</td>
      <td style="padding:11px 0;color:#0f172a;font-size:14px;font-weight:600;vertical-align:top;border-bottom:1px solid #edf2f7;">${escapeHtml(value || 'N/A')}</td>
    </tr>
  `;
}

function layout({ preheader, title, intro, rows = '', note = '', ctaText = '', ctaUrl = '' }) {
  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <style>
      body { margin:0; padding:0; background:#f3f7fc; font-family: Inter, Segoe UI, Arial, Helvetica, sans-serif; color:#0f172a; }
      .container { width:100%; padding:28px 12px; }
      .card { max-width:640px; margin:0 auto; background:#ffffff; border:1px solid #d9e5f3; border-radius:18px; overflow:hidden; box-shadow:0 18px 44px rgba(13, 33, 66, 0.12); }
      .hero { background:linear-gradient(132deg,#0b1d3a 0%, #13376b 52%, #0f5ea3 100%); padding:24px 26px; }
      .brand { margin:0; color:#c7ddff; font-size:12px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; }
      .hero-title { margin:10px 0 0; color:#ffffff; font-size:27px; line-height:1.25; font-weight:800; }
      .hero-sub { margin:8px 0 0; color:#d9e9ff; font-size:13px; line-height:1.45; }
      .content { padding:24px 26px 22px; }
      .intro { margin:0 0 16px; color:#1e293b; font-size:15px; line-height:1.65; }
      .summary { border:1px solid #dbe7f5; border-radius:12px; background:#f8fbff; padding:4px 14px; }
      .note { margin:14px 0 0; color:#475569; font-size:13px; line-height:1.65; background:#f8fafc; border:1px dashed #d3e0f1; border-radius:10px; padding:10px 12px; }
      .cta-wrap { margin-top:18px; }
      .cta { display:inline-block; background:linear-gradient(180deg,#1f88ff,#1266cc); color:#ffffff !important; text-decoration:none; padding:11px 16px; border-radius:9px; font-size:14px; font-weight:700; letter-spacing:.01em; }
      .cta:hover { background:linear-gradient(180deg,#1678e9,#0f57ac); }
      .tiny { margin:10px 0 0; color:#64748b; font-size:12px; }
      .footer { border-top:1px solid #e2ecf8; background:#f8fbff; padding:14px 26px; color:#64748b; font-size:12px; line-height:1.55; }
      @media (max-width: 600px) {
        .container { padding:12px 6px; }
        .hero, .content, .footer { padding:16px; }
        .hero-title { font-size:22px; }
      }
    </style>
  </head>
  <body>
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <div class="container">
      <div class="card">
        <div class="hero">
          <p class="brand">Minecraft Host</p>
          <h1 class="hero-title">${escapeHtml(title)}</h1>
          <p class="hero-sub">Manual provisioning. Better uptime. Reliable delivery.</p>
        </div>
        <div class="content">
          <p class="intro">${escapeHtml(intro)}</p>
          ${rows ? `<div class="summary"><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table></div>` : ''}
          ${note ? `<p class="note">${escapeHtml(note)}</p>` : ''}
          ${ctaText && ctaUrl ? `<div class="cta-wrap"><a class="cta" href="${escapeHtml(ctaUrl)}">${escapeHtml(ctaText)}</a><p class="tiny">If the button doesn't work, copy and paste this link:<br/>${escapeHtml(ctaUrl)}</p></div>` : ''}
        </div>
        <div class="footer">
          You are receiving this email because of activity on your Minecraft Host account.<br/>
          Need help? Reply to this email and our team will assist you.
        </div>
      </div>
    </div>
  </body>
</html>`;
}

function welcomeEmail({ name, dashboardUrl }) {
  return {
    subject: 'Welcome to Minecraft Host',
    html: layout({
      preheader: 'Your Minecraft Host account is ready.',
      title: 'Welcome to Minecraft Host',
      intro: `Hi ${name}, your account is now active. You can configure your first Minecraft server, track deployment progress, and manage renewals from your dashboard.`,
      rows: [row('Account Name', name), row('Access', 'Client Dashboard'), row('Status', 'Active')].join(''),
      note: 'Need help choosing a plan? Start with a small package and scale up anytime.',
      ctaText: 'Open Dashboard',
      ctaUrl: dashboardUrl,
    }),
  };
}

function paymentConfirmation({ name, serverName, amount, currency, transactionId, paymentDate, expiryDate, dashboardUrl }) {
  return {
    subject: `Payment Confirmed - ${serverName}`,
    html: layout({
      preheader: `Payment received for ${serverName}.`,
      title: 'Payment Confirmed',
      intro: `Hi ${name}, we received your payment and your request has entered the provisioning queue.`,
      rows: [
        row('Server', serverName),
        row('Amount', `${Number(amount).toFixed(2)} ${currency || 'USD'}`),
        row('Transaction ID', transactionId),
        row('Paid At', formatDate(paymentDate)),
        row('Estimated Expiry', formatDate(expiryDate)),
      ].join(''),
      note: 'You can monitor every setup stage in your dashboard in real time.',
      ctaText: 'Track Status',
      ctaUrl: dashboardUrl,
    }),
  };
}

function serverCompleted({ name, serverName, serverIP, port, panelURL, username, dashboardUrl }) {
  return {
    subject: `Server Ready - ${serverName}`,
    html: layout({
      preheader: `${serverName} is now ready.`,
      title: 'Your Server Is Ready',
      intro: `Hi ${name}, great news - ${serverName} has been fully provisioned and is ready to use.`,
      rows: [
        row('Server', serverName),
        row('IP Address', serverIP && port ? `${serverIP}:${port}` : serverIP),
        row('Panel URL', panelURL || 'Not provided'),
        row('Panel Username', username || 'Not provided'),
      ].join(''),
      note: 'For security reasons, credentials may be rotated after first login.',
      ctaText: 'Open Dashboard',
      ctaUrl: dashboardUrl,
    }),
  };
}

function expiryReminder({ name, serverName, days, expiryDate, dashboardUrl }) {
  return {
    subject: days <= 2 ? `Action Required: ${serverName} expires soon` : `Reminder: ${serverName} expires in ${days} days`,
    html: layout({
      preheader: `${serverName} expires in ${days} day(s).`,
      title: 'Renewal Reminder',
      intro: `Hi ${name}, your server ${serverName} is close to expiry. Renew now to avoid interruption.`,
      rows: [row('Server', serverName), row('Days Remaining', `${days}`), row('Expiry Date', formatDate(expiryDate))].join(''),
      note: 'Renew before expiry to keep your world and uptime intact.',
      ctaText: 'Renew from Dashboard',
      ctaUrl: dashboardUrl,
    }),
  };
}

function expiredNotice({ name, serverName, expiryDate, dashboardUrl }) {
  return {
    subject: `Server Expired - ${serverName}`,
    html: layout({
      preheader: `${serverName} has expired.`,
      title: 'Server Expired',
      intro: `Hi ${name}, your server ${serverName} has expired. You can reactivate it by renewing your plan.`,
      rows: [row('Server', serverName), row('Expired On', formatDate(expiryDate)), row('Status', 'Expired')].join(''),
      note: 'Reactivate promptly to reduce risk of data cleanup on long-expired services.',
      ctaText: 'Reactivate Server',
      ctaUrl: dashboardUrl,
    }),
  };
}

module.exports = { welcomeEmail, paymentConfirmation, serverCompleted, expiryReminder, expiredNotice };
