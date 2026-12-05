const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { env } = require('../config/env');
const logger = require('../utils/logger');

const LOG_PATH = path.join(process.cwd(), env.logging.dir, 'mpesa.log');

function ensureDir() {
  const dir = path.dirname(LOG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function mlog(label, data) {
  try {
    ensureDir();
    const body = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    fs.appendFileSync(LOG_PATH, `[${new Date().toISOString()}] ${label}\n${body}\n${'─'.repeat(60)}\n`, 'utf8');
  } catch {}
  if (env.logging.level === 'debug') console.log(`[MPESA] ${label}`, data ?? '');
}

function redact(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const clone = Array.isArray(obj) ? [...obj] : { ...obj };
  for (const k of ['Password', 'passkey', 'consumerSecret']) {
    if (k in clone) clone[k] = '***';
  }
  return clone;
}

let CONFIG = { ...env.mpesa };

let tokenCache = { token: null, expiresAt: 0 };

async function getAccessToken() {
  const now = Date.now();
  if (tokenCache.token && tokenCache.expiresAt > now + 60000) return tokenCache.token;
  if (!CONFIG.consumerKey || !CONFIG.consumerSecret) throw new Error('M-PESA credentials not configured');

  const auth = Buffer.from(`${CONFIG.consumerKey}:${CONFIG.consumerSecret}`).toString('base64');
  const url = `${CONFIG.baseUrl}/oauth/v1/generate?grant_type=client_credentials`;

  try {
    const { data } = await axios.get(url, { headers: { Authorization: `Basic ${auth}` }, timeout: 15000 });
    tokenCache = { token: data.access_token, expiresAt: now + Number(data.expires_in) * 1000 };
    mlog('OAUTH OK', { expires_in: data.expires_in });
    return data.access_token;
  } catch (err) {
    const e = err.response?.data || err.message;
    mlog('OAUTH ERROR', e);
    throw new Error(`M-PESA OAuth failed: ${typeof e === 'string' ? e : JSON.stringify(e)}`);
  }
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

function stkPassword(ts) {
  return Buffer.from(`${CONFIG.shortcode}${CONFIG.passkey}${ts}`).toString('base64');
}

function normalizePhone(phone) {
  let p = String(phone || '').replace(/\D/g, '');
  if (p.startsWith('0')) p = '254' + p.slice(1);
  else if (p.startsWith('7') || p.startsWith('1')) p = '254' + p;
  return p;
}

async function initiateSTKPush({ phone, amount, accountReference = 'Invoice', description = 'TvetGrid Payment' }) {
  const token = await getAccessToken();
  const ts = timestamp();
  const normalizedPhone = normalizePhone(phone);
  const partyB = CONFIG.tillNumber || CONFIG.shortcode;

  const payload = {
    BusinessShortCode: CONFIG.shortcode,
    Password: stkPassword(ts),
    Timestamp: ts,
    TransactionType: CONFIG.transactionType,
    Amount: Math.round(amount),
    PartyA: normalizedPhone,
    PartyB: partyB,
    PhoneNumber: normalizedPhone,
    CallBackURL: CONFIG.callbackUrl,
    AccountReference: accountReference,
    TransactionDesc: description,
  };

  mlog('STK REQUEST', redact(payload));

  try {
    const { data } = await axios.post(
      `${CONFIG.baseUrl}/mpesa/stkpush/v1/processrequest`,
      payload,
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, timeout: 30000 }
    );
    mlog('STK RESPONSE', data);
    return {
      success: true,
      merchantRequestId: data.MerchantRequestID,
      checkoutRequestId: data.CheckoutRequestID,
      responseCode: data.ResponseCode,
      responseDescription: data.ResponseDescription,
      customerMessage: data.CustomerMessage,
    };
  } catch (err) {
    const e = err.response?.data || err.message;
    mlog('STK ERROR', e);
    return { success: false, error: e };
  }
}

async function querySTKStatus(checkoutRequestId) {
  const token = await getAccessToken();
  const ts = timestamp();
  const payload = {
    BusinessShortCode: CONFIG.shortcode,
    Password: stkPassword(ts),
    Timestamp: ts,
    CheckoutRequestID: checkoutRequestId,
  };
  mlog('QUERY REQUEST', { checkoutRequestId });
  try {
    const { data } = await axios.post(
      `${CONFIG.baseUrl}/mpesa/stkpushquery/v1/query`,
      payload,
      { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, timeout: 30000 }
    );
    mlog('QUERY RESPONSE', data);
    return { success: true, resultCode: data.ResultCode, resultDesc: data.ResultDesc };
  } catch (err) {
    const e = err.response?.data || err.message;
    mlog('QUERY ERROR', { checkoutRequestId, error: e });
    return { success: false, error: e };
  }
}

function parseCallback(body) {
  const cb = body?.Body?.stkCallback;
  if (!cb) return { success: false, error: 'Invalid callback payload' };

  const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc } = cb;

  if (ResultCode !== 0) {
    return {
      success: false,
      merchantRequestId: MerchantRequestID,
      checkoutRequestId: CheckoutRequestID,
      resultCode: ResultCode,
      resultDesc: ResultDesc,
    };
  }

  const items = cb.CallbackMetadata?.Item || [];
  const get = (name) => items.find((i) => i.Name === name)?.Value;

  return {
    success: true,
    merchantRequestId: MerchantRequestID,
    checkoutRequestId: CheckoutRequestID,
    resultCode: ResultCode,
    resultDesc: ResultDesc,
    amount: get('Amount'),
    mpesaReceiptNumber: get('MpesaReceiptNumber'),
    transactionDate: get('TransactionDate'),
    phoneNumber: get('PhoneNumber'),
  };
}

const SAFARICOM_IPS = [
  '196.201.214.200', '196.201.214.206', '196.201.213.114',
  '196.201.214.207', '196.201.214.208', '196.201.213.44',
  '196.201.212.127', '196.201.212.138', '196.201.212.129',
  '196.201.212.136', '196.201.212.74', '196.201.212.69',
];

function isSafaricomIp(ip) {
  if (!ip) return false;
  const clean = String(ip).replace('::ffff:', '').split(',')[0].trim();
  return SAFARICOM_IPS.includes(clean);
}

module.exports = {
  getAccessToken,
  initiateSTKPush,
  querySTKStatus,
  parseCallback,
  normalizePhone,
  isSafaricomIp,
  getConfig: () => ({ ...CONFIG }),
  SAFARICOM_IPS,
};