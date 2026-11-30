import express from 'express';
import { register, login, getMe, logout } from '../controllers/authController.js';

const router = express.Router();

// Unified Registration with Account Type Selection (Customer vs Shopkeeper)
router.post('/register', register);

// Unified Login with Single Form & Dynamic Role Routing
router.post('/login', login);

// Identity & Role introspection
router.get('/me', getMe);

// Session invalidation
router.post('/logout', logout);

export default router;

