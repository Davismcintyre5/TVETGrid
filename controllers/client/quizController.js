const Quiz = require('../../models/client/Quiz');
const ApiError = require('../../utils/apiError');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');
const { getPagination, paginate } = require('../../utils/paginate');

const list = asyncHandler(async (req, res) => {
  const { page, limit } = getPagination(req.query);
  const filter = { published: true };
  if (req.query.course) filter.course = req.query.course;
  const { items, meta } = await paginate(Quiz, filter, {
    page, limit, select: 'title course topic questions',
  });
  const safe = items.map((q) => ({
    id: q._id,
    title: q.title,
    course: q.course,
    topic: q.topic,
    questionCount: (q.questions || []).length,
  }));
  return res.status(200).json(ApiResponse.ok(safe, 'Quizzes', meta));
});

const detail = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id).lean();
  if (!quiz || !quiz.published) throw ApiError.notFound('Quiz not found');
  const questions = (quiz.questions || []).map((q) => ({
    id: q._id,
    question: q.question,
    options: q.options,
  }));
  return res.status(200).json(ApiResponse.ok({
    id: quiz._id, title: quiz.title, course: quiz.course, topic: quiz.topic, questions,
  }, 'Quiz'));
});

const submit = asyncHandler(async (req, res) => {
  const { answers } = req.body;
  if (!Array.isArray(answers)) throw ApiError.badRequest('answers array required');

  const quiz = await Quiz.findById(req.params.id);
  if (!quiz || !quiz.published) throw ApiError.notFound('Quiz not found');

  let score = 0;
  const results = quiz.questions.map((q, i) => {
    const correct = String(q.answer) === String(answers[i] || '');
    if (correct) score += 1;
    return { questionId: q._id, correct, correctAnswer: q.answer, explanation: q.explanation || '' };
  });

  quiz.attempts.push({
    user: req.user.id,
    score,
    total: quiz.questions.length,
    answers,
    completedAt: new Date(),
  });
  await quiz.save();

  return res.status(200).json(ApiResponse.ok({
    score,
    total: quiz.questions.length,
    results,
  }, 'Quiz submitted'));
});

module.exports = { list, detail, submit };