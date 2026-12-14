import { Router } from 'express';
import {
  adminCheck,
  getMe,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireDatabase } from '../middleware/dbMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import {
  validateLoginInput,
  validateRegisterInput,
} from '../middleware/validationMiddleware.js';

const router = Router();

router.post('/register', requireDatabase, validateRegisterInput, register);
router.post('/login', requireDatabase, validateLoginInput, login);
router.get('/me', requireAuth, requireDatabase, getMe);
router.post('/logout', logout);
router.get('/admin-check', requireAuth, authorizeRoles('admin'), adminCheck);

export default router;
