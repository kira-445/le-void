import Inquiry from '../models/Inquiry.js';
import Subscriber from '../models/Subscriber.js';
import { generateTicketId } from '../utils/pricing.js';
import { sendContactEmails, sendNewsletterEmail } from '../config/mailer.js';
import { notifyAdmin, notifyUser } from '../utils/notificationHub.js';

export const submitInquiry = async (req, res, next) => {
  try {
    const { name, email, topic, orderRef = '', message } = req.body;

    if (!name || !email || !topic || !message) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, topic, and message are required.',
      });
    }

    const inquiry = await Inquiry.create({
      ticketId: generateTicketId(),
      user: req.user?._id || null,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      topic: String(topic).trim(),
      orderRef: String(orderRef).trim(),
      message: String(message).trim(),
      status: 'Open',
      replies: [],
    });

    // Safe email dispatch (never crashes response)
    sendContactEmails(inquiry).catch(() => {});

    notifyAdmin({
      type: 'INQUIRY_NEW',
      title: `New Inquiry ${inquiry.ticketId}: ${inquiry.topic}`,
      message: `${inquiry.name} (${inquiry.email}): "${inquiry.message.slice(0, 140)}"`,
      link: 'inquiries',
      meta: { ticketId: inquiry.ticketId, topic: inquiry.topic },
      syncScope: 'inquiries',
    }).catch(() => {});

    if (inquiry.user || inquiry.email) {
      notifyUser({
        userId: inquiry.user,
        email: inquiry.email,
        type: 'INQUIRY_REPLY',
        title: `Ticket Logged: ${inquiry.ticketId}`,
        message: `We received your inquiry regarding "${inquiry.topic}". Our print desk will reply shortly.`,
        link: '/account?tab=inquiries',
        meta: { ticketId: inquiry.ticketId, status: inquiry.status },
        syncScope: 'inquiries',
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      inquiry,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyInquiries = async (req, res, next) => {
  try {
    const inquiries = await Inquiry.find({
      $or: [{ user: req.user._id }, { email: req.user.email.toLowerCase() }],
    }).sort({ updatedAt: -1, createdAt: -1 });

    res.json({
      success: true,
      count: inquiries.length,
      inquiries,
    });
  } catch (error) {
    next(error);
  }
};

export const replyToMyInquiry = async (req, res, next) => {
  try {
    const { message } = req.body || {};
    const replyText = String(message || '').trim();
    if (!replyText) {
      return res.status(400).json({ success: false, message: 'Reply message cannot be empty.' });
    }

    const inquiry = await Inquiry.findOne({
      _id: req.params.id,
      $or: [{ user: req.user._id }, { email: req.user.email.toLowerCase() }],
    });

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found.' });
    }

    inquiry.replies.push({
      sender: 'user',
      senderName: req.user.name || inquiry.name,
      message: replyText.slice(0, 2000),
    });

    if (inquiry.status === 'Resolved') {
      inquiry.status = 'Open';
    }

    await inquiry.save();

    notifyAdmin({
      type: 'INQUIRY_NEW',
      title: `Customer Reply on ${inquiry.ticketId}`,
      message: `${req.user.name || inquiry.name}: "${replyText.slice(0, 140)}"`,
      link: 'inquiries',
      meta: { ticketId: inquiry.ticketId, status: inquiry.status },
      syncScope: 'inquiries',
    }).catch(() => {});

    res.status(201).json({ success: true, inquiry });
  } catch (error) {
    next(error);
  }
};

export const subscribeNewsletter = async (req, res, next) => {
  try {
    const { email } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    let subscriber = await Subscriber.findOne({ email: normalizedEmail });
    const alreadySubscribed = Boolean(subscriber);

    if (!subscriber) {
      subscriber = await Subscriber.create({ email: normalizedEmail });
    }

    sendNewsletterEmail(normalizedEmail).catch(() => {});

    res.status(alreadySubscribed ? 200 : 201).json({
      success: true,
      alreadySubscribed,
      code: 'FIRST10',
      message: alreadySubscribed
        ? 'You are already on the Creative List! Reminder: use FIRST10 for 10% off.'
        : 'Welcome to the Creative List! Use code FIRST10 for 10% off your first print.',
    });
  } catch (error) {
    next(error);
  }
};
