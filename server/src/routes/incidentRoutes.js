import { Router } from 'express';
import * as controller from '../controllers/incidentController.js';
import { validate } from '../middleware/validate.js';
import {
  commentSchema,
  createIncidentSchema,
  idParamSchema,
  listQuerySchema,
  statusChangeSchema,
  updateIncidentSchema,
} from '../validators/incidentSchemas.js';

const router = Router();

// Collection routes
router.get('/', validate({ query: listQuerySchema }), controller.list);
router.post('/', validate({ body: createIncidentSchema }), controller.create);
// Must be declared before '/:id', otherwise "stats" would be treated as an id.
router.get('/stats', controller.stats);

// Single-incident routes
router.get('/:id', validate({ params: idParamSchema }), controller.getById);
router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateIncidentSchema }),
  controller.update,
);
router.delete('/:id', validate({ params: idParamSchema }), controller.remove);

// Workflow routes
router.patch(
  '/:id/status',
  validate({ params: idParamSchema, body: statusChangeSchema }),
  controller.changeStatus,
);
router.post(
  '/:id/comments',
  validate({ params: idParamSchema, body: commentSchema }),
  controller.addComment,
);

export default router;
