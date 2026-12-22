import nodemailer from 'nodemailer';

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  return transporter;
};

const getFromAddress = () => {
  const studioEmail = process.env.STUDIO_EMAIL || process.env.SMTP_USER || 'studio@levoidprint.in';
  return `"LE VOID Print Studio" <${studioEmail}>`;
};

const wrapBrutalistEmail = (title, bodyHtml) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:24px;background:#F5F2EB;font-family:'Helvetica Neue',Arial,sans-serif;color:#161412;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FDFBF7;border:2px solid #161412;">
    <tr>
      <td style="padding:18px 24px;background:#161412;color:#F5F2EB;border-bottom:2px solid #161412;">
        <span style="display:inline-block;background:#D64527;color:#FFFFFF;font-weight:900;font-size:12px;letter-spacing:2px;padding:4px 8px;margin-right:10px;border:1px solid #F5F2EB;">LV</span>
        <span style="font-weight:900;font-size:16px;letter-spacing:3px;text-transform:uppercase;">LE VOID</span>
        <span style="font-size:10px;letter-spacing:2px;color:#D4CEC0;margin-left:8px;text-transform:uppercase;">Print Studio</span>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 24px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background:#EAE5D9;border-top:2px solid #161412;font-size:11px;color:#4A4540;">
        LE VOID Print Studio · Made to Order · Printed in India<br/>
        Questions? Reply to this email or write to ${process.env.STUDIO_EMAIL || 'studio@levoidprint.in'}
      </td>
    </tr>
  </table>
</body>
</html>
`;

/**
 * Safely send an email via SMTP without ever crashing the calling API request.
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const client = getTransporter();
    if (!client) {
      console.warn(`[Mailer] SMTP credentials not configured — skipped email "${subject}" to ${to}`);
      return { sent: false, skipped: true };
    }

    const info = await client.sendMail({
      from: getFromAddress(),
      to,
      subject,
      text: text || subject,
      html,
    });

    console.log(`[Mailer] Email sent: "${subject}" -> ${to} (${info.messageId})`);
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[Mailer] Failed sending "${subject}" to ${to}: ${error.message}`);
    return { sent: false, error: error.message };
  }
};

export const sendWelcomeEmail = async ({ name, email }) => {
  const html = wrapBrutalistEmail(
    'Welcome to LE VOID Print Studio',
    `
      <div style="display:inline-block;background:#D64527;color:#fff;font-size:11px;font-weight:700;letter-spacing:1.5px;padding:3px 8px;text-transform:uppercase;margin-bottom:14px;">Welcome</div>
      <h1 style="margin:0 0 12px;font-size:24px;text-transform:uppercase;letter-spacing:0.5px;">Hello, ${name}.</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4A4540;">
        Your LE VOID Print Studio account is ready. Every piece is printed to order on archival paper and heavyweight cotton right here in India.
      </p>
      <div style="padding:14px 16px;background:#EBE6DA;border:2px solid #161412;margin-bottom:16px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#706A63;">First Order Code</div>
        <div style="font-size:22px;font-weight:900;color:#D64527;letter-spacing:2px;margin-top:4px;">FIRST10</div>
        <div style="font-size:12px;color:#4A4540;margin-top:4px;">Use at checkout for 10% off your subtotal. Free shipping above ₹1,499.</div>
      </div>
    `
  );

  return sendEmail({
    to: email,
    subject: 'Welcome to LE VOID Print Studio — 10% Off Inside',
    html,
    text: `Hello ${name}, welcome to LE VOID Print Studio! Use code FIRST10 for 10% off your first order.`,
  });
};

export const sendOrderConfirmationEmail = async (order) => {
  const itemsRows = (order.items || [])
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #D4CEC0;font-size:13px;">
            <strong>${item.name}</strong><br/>
            <span style="color:#706A63;font-size:11px;">${item.color || 'Default'} · ${item.size || 'Std'} · Qty ${item.qty}</span>
            ${item.customText ? `<br/><span style="color:#D64527;font-size:11px;">Custom Text: "${item.customText}"</span>` : ''}
            ${item.customArtUrl ? `<br/><span style="color:#D64527;font-size:11px;">Custom Artwork Attached</span>` : ''}
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #D4CEC0;font-size:13px;font-weight:700;text-align:right;">
            ₹${(Number(item.price) * Number(item.qty)).toLocaleString('en-IN')}
          </td>
        </tr>
      `
    )
    .join('');

  const recipientEmail = order.userEmail || order.shipping?.email;
  if (!recipientEmail) {
    return { sent: false, skipped: true };
  }

  const html = wrapBrutalistEmail(
    `Order Confirmed — ${order.orderId}`,
    `
      <div style="display:inline-block;background:#D64527;color:#fff;font-size:11px;font-weight:700;letter-spacing:1.5px;padding:3px 8px;text-transform:uppercase;margin-bottom:14px;">Order Confirmed</div>
      <h1 style="margin:0 0 8px;font-size:22px;text-transform:uppercase;">${order.orderId}</h1>
      <p style="margin:0 0 18px;font-size:13px;color:#4A4540;">
        Thank you, ${order.shipping?.name || 'Creator'}. We have queued your order for made-to-order printing (2–3 day studio dispatch).
      </p>
      <table width="100%" cellspacing="0" cellpadding="0" style="border-top:2px solid #161412;border-bottom:2px solid #161412;margin-bottom:16px;">
        ${itemsRows}
      </table>
      <table width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;margin-bottom:18px;">
        <tr><td style="padding:4px 0;color:#4A4540;">Subtotal</td><td style="text-align:right;">₹${Number(order.subtotal).toLocaleString('en-IN')}</td></tr>
        ${order.discount > 0 ? `<tr><td style="padding:4px 0;color:#D64527;">Discount (${order.promoCode || 'PROMO'})</td><td style="text-align:right;color:#D64527;">−₹${Number(order.discount).toLocaleString('en-IN')}</td></tr>` : ''}
        <tr><td style="padding:4px 0;color:#4A4540;">Shipping</td><td style="text-align:right;">${order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee}`}</td></tr>
        <tr><td style="padding:8px 0 0;font-weight:900;font-size:16px;border-top:2px solid #161412;">Total (${order.paymentMethod})</td><td style="padding:8px 0 0;text-align:right;font-weight:900;font-size:16px;border-top:2px solid #161412;">₹${Number(order.total).toLocaleString('en-IN')}</td></tr>
      </table>
      <div style="padding:12px;background:#EBE6DA;border:1px solid #161412;font-size:12px;color:#4A4540;">
        <strong style="color:#161412;text-transform:uppercase;letter-spacing:1px;">Ship To:</strong><br/>
        ${order.shipping?.name}<br/>
        ${order.shipping?.address}<br/>
        ${order.shipping?.city} — ${order.shipping?.pin}
      </div>
    `
  );

  return sendEmail({
    to: recipientEmail,
    subject: `Order Confirmed: ${order.orderId} — LE VOID Print Studio`,
    html,
    text: `Your order ${order.orderId} totaling ₹${order.total} (${order.paymentMethod}) is confirmed and in production.`,
  });
};

export const sendContactEmails = async (inquiry) => {
  const studioEmail = process.env.STUDIO_EMAIL || process.env.SMTP_USER;

  const customerHtml = wrapBrutalistEmail(
    `Inquiry Received — ${inquiry.ticketId}`,
    `
      <div style="display:inline-block;background:#D64527;color:#fff;font-size:11px;font-weight:700;letter-spacing:1.5px;padding:3px 8px;text-transform:uppercase;margin-bottom:14px;">Ticket Logged</div>
      <h1 style="margin:0 0 10px;font-size:22px;text-transform:uppercase;">${inquiry.ticketId}</h1>
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#4A4540;">
        Hi ${inquiry.name}, we received your message about <strong>${inquiry.topic}</strong>. Our Kolkata print desk typically responds within one business day.
      </p>
      <div style="padding:14px;background:#EBE6DA;border:2px solid #161412;font-size:13px;color:#161412;">
        ${inquiry.orderRef ? `<div style="margin-bottom:6px;font-size:11px;color:#706A63;"><strong>Order Ref:</strong> ${inquiry.orderRef}</div>` : ''}
        ${inquiry.message}
      </div>
    `
  );

  const customerResult = await sendEmail({
    to: inquiry.email,
    subject: `Ticket ${inquiry.ticketId} Received — LE VOID Print Studio`,
    html: customerHtml,
    text: `Hi ${inquiry.name}, your inquiry (${inquiry.ticketId}) has been received. Topic: ${inquiry.topic}.`,
  });

  let studioResult = { sent: false, skipped: true };
  if (studioEmail) {
    const studioHtml = wrapBrutalistEmail(
      `New Studio Inquiry — ${inquiry.ticketId}`,
      `
        <h2 style="margin:0 0 10px;font-size:18px;text-transform:uppercase;">New Inquiry: ${inquiry.ticketId}</h2>
        <p style="font-size:13px;margin:4px 0;"><strong>From:</strong> ${inquiry.name} (${inquiry.email})</p>
        <p style="font-size:13px;margin:4px 0;"><strong>Topic:</strong> ${inquiry.topic}</p>
        ${inquiry.orderRef ? `<p style="font-size:13px;margin:4px 0;"><strong>Order Ref:</strong> ${inquiry.orderRef}</p>` : ''}
        <div style="margin-top:12px;padding:12px;background:#EBE6DA;border:1px solid #161412;font-size:13px;">${inquiry.message}</div>
      `
    );

    studioResult = await sendEmail({
      to: studioEmail,
      subject: `[Studio Alert] ${inquiry.ticketId} — ${inquiry.topic} (${inquiry.name})`,
      html: studioHtml,
      text: `New inquiry ${inquiry.ticketId} from ${inquiry.name} (${inquiry.email}): ${inquiry.message}`,
    });
  }

  return { customerResult, studioResult };
};

export const sendNewsletterEmail = async (email) => {
  const html = wrapBrutalistEmail(
    'You Are on the Creative List',
    `
      <div style="display:inline-block;background:#D64527;color:#fff;font-size:11px;font-weight:700;letter-spacing:1.5px;padding:3px 8px;text-transform:uppercase;margin-bottom:14px;">Creative List</div>
      <h1 style="margin:0 0 10px;font-size:24px;text-transform:uppercase;">10% Off Your First Print.</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4A4540;">
        Thanks for joining LE VOID Print Studio. You will get early drops, limited studio editions, and zero clutter.
      </p>
      <div style="padding:16px;background:#161412;color:#F5F2EB;text-align:center;border:2px solid #D64527;">
        <div style="font-size:11px;letter-spacing:2px;color:#D4CEC0;text-transform:uppercase;">Use Code At Checkout</div>
        <div style="font-size:26px;font-weight:900;letter-spacing:4px;color:#D64527;margin-top:6px;">FIRST10</div>
      </div>
    `
  );

  return sendEmail({
    to: email,
    subject: 'Your FIRST10 Code — LE VOID Print Studio',
    html,
    text: 'Welcome to the LE VOID Creative List! Use code FIRST10 for 10% off your first order.',
  });
};

export const sendOrderStatusEmail = async (order) => {
  const recipientEmail = order.userEmail || order.shipping?.email;
  if (!recipientEmail) return { sent: false, skipped: true };

  const html = wrapBrutalistEmail(
    `Order Update — ${order.orderId}`,
    `
      <div style="display:inline-block;background:#D64527;color:#fff;font-size:11px;font-weight:700;letter-spacing:1.5px;padding:3px 8px;text-transform:uppercase;margin-bottom:14px;">Order Update</div>
      <h1 style="margin:0 0 8px;font-size:22px;text-transform:uppercase;">${order.orderId}</h1>
      <p style="margin:0 0 14px;font-size:14px;color:#4A4540;">
        Your order status has been updated to <strong style="color:#161412;">${order.status}</strong>.
      </p>
      ${order.trackingId ? `<div style="padding:12px;background:#EBE6DA;border:2px solid #161412;margin-bottom:12px;font-size:13px;"><strong>Tracking ID:</strong> ${order.trackingId}</div>` : ''}
      ${order.adminNote ? `<div style="padding:12px;background:#FDFBF7;border:1px solid #161412;font-size:13px;color:#4A4540;"><strong>Studio Note:</strong> ${order.adminNote}</div>` : ''}
    `
  );

  return sendEmail({
    to: recipientEmail,
    subject: `Order ${order.orderId} is now ${order.status} — LE VOID`,
    html,
    text: `Order ${order.orderId} status updated to ${order.status}.${order.trackingId ? ` Tracking: ${order.trackingId}.` : ''}`,
  });
};

export const sendInquiryReplyEmail = async (inquiry, replyMessage) => {
  if (!inquiry?.email) return { sent: false, skipped: true };

  const html = wrapBrutalistEmail(
    `Reply on ${inquiry.ticketId}`,
    `
      <div style="display:inline-block;background:#D64527;color:#fff;font-size:11px;font-weight:700;letter-spacing:1.5px;padding:3px 8px;text-transform:uppercase;margin-bottom:14px;">Studio Reply</div>
      <h1 style="margin:0 0 10px;font-size:20px;text-transform:uppercase;">${inquiry.ticketId} · ${inquiry.status}</h1>
      <p style="margin:0 0 12px;font-size:13px;color:#4A4540;">Hi ${inquiry.name}, our print desk replied to your inquiry about <strong>${inquiry.topic}</strong>:</p>
      <div style="padding:14px;background:#EBE6DA;border:2px solid #161412;font-size:13px;color:#161412;white-space:pre-wrap;">${replyMessage}</div>
    `
  );

  return sendEmail({
    to: inquiry.email,
    subject: `Reply on ${inquiry.ticketId} — LE VOID Print Studio`,
    html,
    text: `Studio reply on ${inquiry.ticketId} (${inquiry.status}): ${replyMessage}`,
  });
};
