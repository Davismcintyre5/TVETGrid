const Meeting = require('../../models/client/Meeting');
const MeetingSession = require('../../models/client/MeetingSession');
const Payment = require('../../models/admin/Payment');
const Invoice = require('../../models/admin/Invoice');
const Subscription = require('../../models/client/Subscription');
const User = require('../../models/client/User');
const Plan = require('../../models/admin/Plan');
const mpesaService = require('../../services/mpesaService');
const liveService = require('../../services/liveService');
const { dispatchEmail, dispatchEmailToAdmins } = require('../../utils/dispatch');
const { getIO } = require('../../config/socket');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const logger = require('../../utils/logger');

async function handleParticipant(evt) {
  const room = evt.room && (evt.room.name || evt.room);
  if (!room) return;
  const meeting = await Meeting.findOne({ room }).lean();
  if (!meeting) return;

  const identity = evt.participant && evt.participant.identity;
  if (!identity) return;

  if (evt.event === 'participant_joined') {
    const exists = await MeetingSession.findOne({ meeting: meeting._id, identity, leftAt: null });
    if (!exists) {
      await MeetingSession.create({
        meeting: meeting._id,
        identity,
        displayName: evt.participant.name || identity,
        joinedAt: new Date(),
        user: /^user_/.test(identity) ? identity.replace('user_', '') : null,
      });
    }
    if (meeting.masterMuted && identity !== `user_${meeting.host}`) {
      try {
        await liveService.updateParticipantPermission(room, identity, {
          canPublish: false,
          canSubscribe: true,
          canPublishData: true,
        });
      } catch (err) {
        logger.warn(`master-mute on join failed for ${identity}: ${err.message}`);
      }
    }
    const io = getIO();
    if (io) io.of('/meetings').to(`meeting:${meeting._id}`).emit('participant:joined', {
      meetingId: meeting._id, identity, name: evt.participant.name,
    });
    return;
  }

  if (evt.event === 'participant_left') {
    const open = await MeetingSession.findOne({ meeting: meeting._id, identity, leftAt: null });
    if (!open) return;
    const now = new Date();
    const seconds = Math.max(0, Math.floor((now - new Date(open.joinedAt)) / 1000));
    open.leftAt = now;
    open.durationSeconds = seconds;
    await open.save();

    const result = await liveService.meterMinutes({ meetingId: meeting._id, identity, seconds });

    const io = getIO();
    if (io) io.of('/meetings').to(`meeting:${meeting._id}`).emit('participant:left', {
      meetingId: meeting._id, identity, durationSeconds: seconds,
    });

    if (result.exceeded) {
      try { await liveService.kick(meeting.room, identity); } catch {}
      if (result.host) {
        dispatchEmail('minutesWarning', result.host.email, {
          name: result.host.name,
          used: Math.floor(result.used / 60),
          limit: Math.floor(result.limit / 60),
        });
      }
    }
  }
}

async function handleEgressComplete(evt) {
  const meetingId = evt.egressInfo?.roomName || evt.roomName;
  if (!meetingId) return;
  const meeting = await Meeting.findOne({ room: meetingId });
  if (!meeting) return;
  if (!meeting.recordingAllowed) return;

  try {
    const url = evt.egressInfo?.file?.location || evt.file?.location;
    if (!url) throw new Error('No egress file location');

    const axios = require('axios');
    const audio = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });

    const result = await liveService.buildSummaryFromAudio({
      audioBuffer: Buffer.from(audio.data),
      mimeType: 'audio/ogg',
      meetingId: meeting._id.toString(),
      title: meeting.title,
    });

    meeting.summaryStatus = 'ready';
    meeting.summaryUrl = result.summaryUrl;
    meeting.summaryPublicId = result.summaryPublicId;
    meeting.summaryFormat = result.format;
    await meeting.save();

    const host = await User.findById(meeting.host).lean();
    if (host) {
      dispatchEmail('meetingSummaryReady', host.email, {
        name: host.name, title: meeting.title, summaryUrl: result.summaryUrl, format: result.format,
      });
    }
    const io = getIO();
    if (io) io.of('/meetings').to(`meeting:${meeting._id}`).emit('summary:ready', { meetingId: meeting._id, url: result.summaryUrl });
  } catch (err) {
    meeting.summaryStatus = 'failed';
    await meeting.save();
    logger.error(`summary pipeline failed: ${err.message}`);
    const host = await User.findById(meeting.host).lean();
    if (host) dispatchEmail('meetingSummaryFailed', host.email, { name: host.name, title: meeting.title });
  }
}

const livekit = asyncHandler(async (req, res) => {
  const secret = process.env.LIVEKIT_WEBHOOK_SECRET;
  let body = req.body;

  if (secret) {
    try {
      const { WebhookReceiver } = require('livekit-server-sdk');
      const receiver = new WebhookReceiver(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);
      const raw = req.rawBody || Buffer.from(JSON.stringify(req.body));
      body = await receiver.receive(raw, req.headers.authorization || '');
    } catch (err) {
      logger.warn(`LiveKit signature invalid: ${err.message}`);
      throw ApiError.forbidden('Invalid LiveKit signature');
    }
  }

  const event = body.event || body;
  const kind = event.event || body.event;

  if (kind === 'participant_joined' || kind === 'participant_left') {
    await handleParticipant({ ...event, event: kind });
  } else if (kind === 'egress_ended' || kind === 'egress_complete' || event.egressInfo || body.egressInfo) {
    await handleEgressComplete({ ...body, ...event });
  }

  return res.status(200).json({ ok: true });
});

const mpesa = asyncHandler(async (req, res) => {
  const ip = req.ip;
  if (!mpesaService.isSafaricomIp(ip)) {
    logger.warn(`M-Pesa callback from non-Safaricom IP: ${ip}`);
  }

  const parsed = mpesaService.parseCallback(req.body);
  if (!parsed.success) {
    const payment = await Payment.findOne({ checkoutRequestId: parsed.checkoutRequestId });
    if (payment) {
      payment.status = 'failed';
      payment.resultCode = parsed.resultCode;
      payment.resultDesc = parsed.resultDesc;
      payment.rawCallback = req.body;
      await payment.save();
      const user = await User.findById(payment.user).lean();
      if (user) {
        dispatchEmail('paymentFailed', user.email, {
          name: user.name, invoiceNumber: payment.reference, amount: payment.amount,
          currency: payment.currency, reason: parsed.resultDesc || 'Payment failed',
        });
      }
      dispatchEmailToAdmins('paymentFailed', {
        invoiceNumber: payment.reference, amount: payment.amount,
        currency: payment.currency, reason: parsed.resultDesc || 'Payment failed',
      });
    }
    return res.status(200).json({ ok: true });
  }

  const payment = await Payment.findOne({ checkoutRequestId: parsed.checkoutRequestId });
  if (!payment) {
    logger.warn(`M-Pesa callback with no matching payment: ${parsed.checkoutRequestId}`);
    return res.status(200).json({ ok: true });
  }
  if (payment.status === 'success') return res.status(200).json({ ok: true });

  payment.status = 'success';
  payment.receipt = parsed.mpesaReceiptNumber || '';
  payment.paidAt = new Date();
  payment.resultCode = parsed.resultCode;
  payment.resultDesc = parsed.resultDesc;
  payment.rawCallback = req.body;
  await payment.save();

  const invoice = await Invoice.findById(payment.invoice);
  if (!invoice) {
    payment.status = 'failed';
    payment.resultDesc = 'Invoice not found';
    await payment.save();
    logger.warn(`M-Pesa callback: invoice missing for payment ${payment._id}`);
    return res.status(200).json({ ok: true });
  }

  const expected = Number(invoice.total || 0);
  const received = Number(parsed.amount || 0);
  if (Math.abs(expected - received) > 1) {
    payment.status = 'failed';
    payment.resultDesc = `Amount mismatch: expected ${expected}, received ${received}`;
    await payment.save();
    logger.warn(`M-Pesa amount mismatch payment=${payment._id} expected=${expected} received=${received}`);
    return res.status(200).json({ ok: true });
  }

  if (invoice.status !== 'paid') {
    invoice.status = 'paid';
    invoice.amountPaid = payment.amount;
    invoice.amountDue = 0;
    invoice.paidAt = new Date();
    await invoice.save();
  }

  const user = await User.findById(payment.user).lean();
  if (user && invoice) {
    const plan = await Plan.findOne({ name: invoice.plan }).lean();
    const now = new Date();
    const days = invoice.planInterval === 'year' ? 365 : 30;
    const expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    const sub = await Subscription.create({
      user: user._id,
      plan: invoice.plan,
      planRef: plan ? plan._id : null,
      status: 'active',
      startedAt: now,
      expiresAt,
      lastPayment: payment._id,
    });
    await User.updateOne({ _id: user._id }, { $set: { plan: invoice.plan, subscription: sub._id } });

    dispatchEmail('paymentReceipt', user.email, {
      name: user.name, invoiceNumber: invoice.invoiceNumber, amount: payment.amount,
      currency: payment.currency, method: 'M-Pesa', receipt: payment.receipt, paidAt: payment.paidAt,
    });
    dispatchEmail('subscriptionActivated', user.email, {
      name: user.name, plan: invoice.plan, interval: invoice.planInterval,
      amount: payment.amount, currency: payment.currency,
    });
    dispatchEmailToAdmins('paymentReceipt', {
      name: 'Admin', invoiceNumber: invoice.invoiceNumber, amount: payment.amount,
      currency: payment.currency, method: 'M-Pesa', receipt: payment.receipt, paidAt: payment.paidAt,
    });

    const io = getIO();
    if (io) io.of('/payments').to(`user:${user._id}`).emit('payment:confirmed', { payment, subscription: sub });
  }

  return res.status(200).json({ ok: true });
});

const hdmBridge = asyncHandler(async (req, res) => {
  logger.info(`hdmBridge webhook: ${JSON.stringify(req.body || {}).slice(0, 200)}`);
  return res.status(200).json({ ok: true });
});

module.exports = { livekit, mpesa, hdmBridge };