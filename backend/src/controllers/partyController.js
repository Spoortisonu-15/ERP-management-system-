const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { getPaginationParams, paginateQuery } = require('../utils/pagination');

/**
 * Shared CRUD controller factory for party entities (Customers & Suppliers).
 */
const createPartyController = (Model, entityName) => ({
  getAll: asyncHandler(async (req, res) => {
    const { page, limit, skip, search } = getPaginationParams(req.query);
    const filter = {};
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { contact: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }
    const result = await paginateQuery(Model, filter, { page, limit, skip });
    res.json({ success: true, ...result });
  }),

  getById: asyncHandler(async (req, res) => {
    const item = await Model.findById(req.params.id);
    if (!item) throw new ApiError(`${entityName} not found.`, 404);
    res.json({ success: true, data: item });
  }),

  create: asyncHandler(async (req, res) => {
    const item = await Model.create(req.body);
    res.status(201).json({
      success: true,
      message: `${entityName} created successfully`,
      data: item,
    });
  }),

  update: asyncHandler(async (req, res) => {
    const item = await Model.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!item) throw new ApiError(`${entityName} not found.`, 404);
    res.json({
      success: true,
      message: `${entityName} updated successfully`,
      data: item,
    });
  }),

  remove: asyncHandler(async (req, res) => {
    const item = await Model.findByIdAndDelete(req.params.id);
    if (!item) throw new ApiError(`${entityName} not found.`, 404);
    res.json({ success: true, message: `${entityName} deleted successfully` });
  }),
});

module.exports = createPartyController;
