const axios = require('axios');
const { env } = require('./env');
const logger = require('../utils/logger');

const client = axios.create({
  baseURL: env.hdmai.apiUrl,
  timeout: 60000,
  headers: {
    Authorization: `Bearer ${env.hdmai.apiKey}`,
    'Content-Type': 'application/json',
  },
});

async function complete({ message, systemPrompt, messages, temperature, maxTokens }) {
  if (!env.hdmai.apiKey) throw new Error('HDMAI_API_KEY is not set');
  const payload = {
    message,
    system_prompt: systemPrompt,
  };
  if (messages) payload.messages = messages;
  if (temperature != null) payload.temperature = temperature;
  if (maxTokens != null) payload.max_tokens = maxTokens;
  const { data } = await client.post('/completion', payload);
  if (!data || data.success !== true) {
    throw new Error(`HDM AI error: ${data && data.error ? data.error : 'unknown'}`);
  }
  return {
    reply: data.data.reply,
    model: data.data.model,
    tokensUsed: data.data.tokens_used,
    provider: data.data.provider,
  };
}

async function summarizeTranscript(transcript, { systemPrompt, maxTokens } = {}) {
  const sys = systemPrompt || 'You are a meeting summarizer. Produce concise bullet-point summaries with decisions and action items.';
  return complete({
    message: transcript,
    systemPrompt: sys,
    temperature: 0.3,
    maxTokens: maxTokens || env.hdmai.maxTokens,
  });
}

async function answerFromContext(question, context) {
  const sys = `Answer the user using only the following context. If the answer is not in the context, say you do not know.\n\nContext:\n${context}`;
  return complete({
    message: question,
    systemPrompt: sys,
    temperature: env.hdmai.temperature,
    maxTokens: env.hdmai.maxTokens,
  });
}

function hdmaiStatus() {
  const ok = Boolean(env.hdmai.apiKey);
  return {
    status: ok ? 'configured' : 'missing',
    apiUrl: env.hdmai.apiUrl,
    model: env.hdmai.model,
    embeddingModel: env.hdmai.embeddingModel || null,
  };
}

module.exports = { client, complete, summarizeTranscript, answerFromContext, hdmaiStatus };