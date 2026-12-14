import { Router } from 'express';
import {
  create,
  getAll,
  remove,
  seed,
  update,
} from '../controllers/departmentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/dbMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  validateDepartmentInput,
  validateObjectIdParam,
} from '../middleware/validationMiddleware.js';

const router = Router();

router.use(requireAuth, requireDatabase, authorizeRoles('admin'));

router.get('/', getAll);
router.post('/seed', seed);
router.post('/', validateDepartmentInput, create);
router.patch('/:id', validateObjectIdParam('id'), update);
router.delete('/:id', validateObjectIdParam('id'), remove);

export default router;
