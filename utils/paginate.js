function getPagination(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

async function paginate(model, filter = {}, { page = 1, limit = 20, sort = { createdAt: -1 }, select, populate } = {}) {
  const skip = (Math.max(1, page) - 1) * Math.min(100, Math.max(1, limit));
  const safeLimit = Math.min(100, Math.max(1, limit));

  let q = model.find(filter).sort(sort).skip(skip).limit(safeLimit);
  if (select) q = q.select(select);
  if (populate) q = q.populate(populate);

  const [items, total] = await Promise.all([q.lean(), model.countDocuments(filter)]);

  return {
    items,
    meta: {
      page: Math.max(1, page),
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
      hasNext: skip + items.length < total,
      hasPrev: page > 1,
    },
  };
}

module.exports = { getPagination, paginate };