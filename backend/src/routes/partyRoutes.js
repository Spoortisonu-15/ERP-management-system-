const express = require('express');
const { body } = require('express-validator');
const createPartyController = require('../controllers/partyController');
const { protect, authorizeRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');

/**
 * Create Express router for Customer or Supplier CRUD endpoints.
 */
const createPartyRouter = (Model, entityName, writeRoles) => {
  const router = express.Router();
  const controller = createPartyController(Model, entityName);

  const partyValidation = [
    body('name').trim().notEmpty().withMessage(`${entityName} name is required`),
    body('contact').trim().notEmpty().withMessage('Contact is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('email').optional({ checkFalsy: true }).isEmail().withMessage('Valid email is required'),
    validate,
  ];

  router.use(protect);
  router.get('/', controller.getAll);
  router.get('/:id', controller.getById);
  router.post('/', authorizeRoles(...writeRoles), partyValidation, controller.create);
  router.put('/:id', authorizeRoles(...writeRoles), partyValidation, controller.update);
  router.delete('/:id', authorizeRoles('Admin'), controller.remove);

  return router;
};

module.exports = createPartyRouter;
