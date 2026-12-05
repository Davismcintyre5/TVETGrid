const Settings = require('../models/admin/Setting');
const { env } = require('../config/env');
const logger = require('./logger');

const TTL_MS = 60 * 1000;
let cache = null;
let cacheAt = 0;

function defaults() {
  return {
    app: {
      name: env.app.name,
      url: env.app.appUrl,
      apiUrl: env.app.apiUrl,
      adminUrl: env.app.adminUrl,
      timezone: env.app.timezone,
      logoUrl: env.app.logoUrl,
    },
    support: {
      email: '',
      phone: '',
      whatsapp: '',
      hours: '',
    },
    contact: {
      email: '',
      phone: '',
      address: '',
      city: '',
      country: '',
    },
    admin: {
      email: '',
      name: '',
    },
  };
}

function pick(obj, key, fallback) {
  if (obj && obj[key] !== undefined && obj[key] !== null && obj[key] !== '') return obj[key];
  return fallback;
}

async function load() {
  if (cache && Date.now() - cacheAt < TTL_MS) return cache;

  const d = defaults();
  let doc = null;
  try {
    doc = await Settings.findOne().lean();
  } catch (err) {
    logger.warn(`settingsLoader read failed: ${err.message}`);
  }

  const s = doc || {};
  const appS = s.app || {};
  const supportS = s.support || {};
  const contactS = s.contact || {};
  const adminS = s.admin || {};

  cache = {
    app: {
      name: pick(appS, 'name', d.app.name),
      url: pick(appS, 'url', d.app.url),
      apiUrl: pick(appS, 'apiUrl', d.app.apiUrl),
      adminUrl: pick(appS, 'adminUrl', d.app.adminUrl),
      timezone: pick(appS, 'timezone', d.app.timezone),
      logoUrl: pick(appS, 'logoUrl', d.app.logoUrl),
    },
    support: {
      email: pick(supportS, 'email', d.support.email),
      phone: pick(supportS, 'phone', d.support.phone),
      whatsapp: pick(supportS, 'whatsapp', d.support.whatsapp),
      hours: pick(supportS, 'hours', d.support.hours),
    },
    contact: {
      email: pick(contactS, 'email', d.contact.email),
      phone: pick(contactS, 'phone', d.contact.phone),
      address: pick(contactS, 'address', d.contact.address),
      city: pick(contactS, 'city', d.contact.city),
      country: pick(contactS, 'country', d.contact.country),
    },
    admin: {
      email: pick(adminS, 'email', d.admin.email),
      name: pick(adminS, 'name', d.admin.name),
    },
  };

  cacheAt = Date.now();
  return cache;
}

async function getSettings() {
  return load();
}

async function getTemplateVars(extra = {}) {
  const s = await load();
  return {
    appName: s.app.name,
    appUrl: s.app.url,
    apiUrl: s.app.apiUrl,
    adminUrl: s.app.adminUrl,
    logoUrl: s.app.logoUrl,
    supportEmail: s.support.email,
    supportPhone: s.support.phone,
    supportWhatsapp: s.support.whatsapp,
    supportHours: s.support.hours,
    contactEmail: s.contact.email,
    contactPhone: s.contact.phone,
    contactAddress: s.contact.address,
    contactCity: s.contact.city,
    contactCountry: s.contact.country,
    adminEmail: s.admin.email,
    adminName: s.admin.name,
    year: new Date().getFullYear(),
    ...extra,
  };
}

function invalidate() {
  cache = null;
  cacheAt = 0;
}

module.exports = { getSettings, getTemplateVars, invalidate };