const AiConversation = require('../../models/client/AiConversation');
const AiMessage = require('../../models/client/AiMessage');
const Paper = require('../../models/client/Paper');
const Note = require('../../models/client/Note');
const aiService = require('../../services/aiService');
const { incrUsage, getUsage } = require('../../middleware/client/checkLimit');
const { getIO } = require('../../config/socket');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const conversations = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const { items, meta } = await paginate(AiConversation, { user: req.user.id }, { page, limit });
  return res.status(200).json(ApiResponse.ok(items, 'Conversations', meta));
});

const messages = asyncHandler(async (req, res) => {
  const conv = await AiConversation.findOne({ _id: req.params.id, user: req.user.id }).lean();
  if (!conv) throw ApiError.notFound('Conversation not found');
  const items = await AiMessage.find({ conversation: conv._id }).sort({ createdAt: 1 }).lean();
  return res.status(200).json(ApiResponse.ok(items, 'Messages'));
});

const ask = asyncHandler(async (req, res) => {
  const { message, conversationId, contextType, contextId } = req.body;
  if (!message) throw ApiError.badRequest('message required');

  let conv;
  if (conversationId) {
    conv = await AiConversation.findOne({ _id: conversationId, user: req.user.id });
    if (!conv) throw ApiError.notFound('Conversation not found');
  } else {
    conv = await AiConversation.create({
      user: req.user.id,
      title: String(message).slice(0, 60),
      contextType: contextType || 'none',
      contextId: contextId || null,
    });
  }

  let context = '';
  if (contextType === 'paper' && contextId) {
    const p = await Paper.findById(contextId).lean();
    if (p) context = `Paper: ${p.title} (${p.year || ''})`;
  } else if (contextType === 'note' && contextId) {
    const n = await Note.findById(contextId).lean();
    if (n) context = `Note: ${n.title}\n${n.content || ''}`.slice(0, 4000);
  }

  const history = await AiMessage.find({ conversation: conv._id }).sort({ createdAt: 1 }).limit(10).lean();
  const historyMessages = history.map((m) => ({ role: m.role, content: m.content }));

  await AiMessage.create({ conversation: conv._id, role: 'user', content: message });

  const systemPrompt = context
    ? `You are a TVET study assistant. Use the context below when relevant.\n\n${context}`
    : 'You are a TVET study assistant. Answer clearly and concisely.';

  const result = await aiService.chat({
    message,
    systemPrompt,
    history: historyMessages,
  });

  const assistantMsg = await AiMessage.create({
    conversation: conv._id,
    role: 'assistant',
    content: result.reply,
    tokens: result.tokensUsed || 0,
    model: result.model || '',
  });

  conv.lastMessageAt = new Date();
  await conv.save();

  await incrUsage(req.user.id, 'ai', 1);
  const used = await getUsage(req.user.id, 'ai');

  const io = getIO();
  if (io) {
    io.of('/ai').to(`user:${req.user.id}`).emit('ai:done', {
      conversationId: conv._id,
      message: assistantMsg,
      used,
    });
  }

  return res.status(200).json(ApiResponse.ok({
    conversationId: conv._id,
    message: assistantMsg,
    used,
  }, 'AI reply'));
});

const remove = asyncHandler(async (req, res) => {
  const conv = await AiConversation.findOne({ _id: req.params.id, user: req.user.id });
  if (!conv) throw ApiError.notFound('Conversation not found');
  await AiMessage.deleteMany({ conversation: conv._id });
  await conv.deleteOne();
  return res.status(200).json(ApiResponse.ok(null, 'Conversation deleted'));
});

module.exports = { conversations, messages, ask, remove };