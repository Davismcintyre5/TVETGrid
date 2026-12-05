const { complete, summarizeTranscript, answerFromContext, hdmaiStatus } = require('../config/hdmai');
const logger = require('../utils/logger');

async function chat({ message, systemPrompt, history = [], temperature, maxTokens }) {
  const messages = [...history, { role: 'user', content: message }];
  const res = await complete({
    message,
    systemPrompt,
    messages,
    temperature,
    maxTokens,
  });
  logger.info(`AI reply (${res.tokensUsed || 0} tokens, model ${res.model})`);
  return res;
}

async function summarize(transcript, options = {}) {
  return summarizeTranscript(transcript, options);
}

async function groundedAnswer(question, context) {
  return answerFromContext(question, context);
}

async function generateQuiz(topic, count = 5) {
  const systemPrompt = `You are a quiz generator for TVET students. Generate ${count} multiple-choice questions about "${topic}". Return strict JSON: {"questions":[{"question":"...","options":["A","B","C","D"],"answer":"A","explanation":"..."}]}`;
  const res = await complete({ message: topic, systemPrompt, temperature: 0.4 });
  try {
    return JSON.parse(res.reply);
  } catch {
    return { questions: [], raw: res.reply };
  }
}

function status() {
  return hdmaiStatus();
}

module.exports = { chat, summarize, groundedAnswer, generateQuiz, status };