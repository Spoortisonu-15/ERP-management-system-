/**
 * Parse page, limit, and search query parameters consistently across list endpoints.
 */
const getPaginationParams = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;
  const search = (query.search || '').trim();
  return { page, limit, skip, search };
};

/**
 * Execute a paginated Mongoose query and return standardized metadata.
 */
const paginateQuery = async (Model, filter, { page, limit, skip }, options = {}) => {
  const { sort = { createdAt: -1 }, populate = '', select = '' } = options;

  let query = Model.find(filter).sort(sort).skip(skip).limit(limit);
  if (select) query = query.select(select);
  if (populate) {
    if (Array.isArray(populate)) {
      populate.forEach((p) => {
        query = query.populate(p);
      });
    } else {
      query = query.populate(populate);
    }
  }

  const [data, total] = await Promise.all([query.exec(), Model.countDocuments(filter)]);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1,
    },
  };
};

module.exports = { getPaginationParams, paginateQuery };
