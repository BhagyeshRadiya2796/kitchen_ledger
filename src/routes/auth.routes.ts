import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { MOCK_USERS } from '../middlewares/auth';

const router = Router();

/**
 * POST /api/auth/login
 * Accepts { userId: string } and returns a JWT token
 */
router.post('/login', (req: Request, res: Response) => {
  const { userId } = req.body as { userId: string };

  if (!userId) {
    res.status(400).json({
      success: false,
      error: 'userId is required',
      requestId: req.requestId,
    });
    return;
  }

  const user = MOCK_USERS[userId];

  if (!user) {
    res.status(404).json({
      success: false,
      error: `User '${userId}' not found. Available users: ${Object.keys(MOCK_USERS).join(', ')}`,
      requestId: req.requestId,
    });
    return;
  }

  const token = jwt.sign(
    {
      id: user.id,
      name: user.name,
      role: user.role,
      storeId: user.storeId,
      branchId: user.branchId,
    },
    env.JWT_SECRET,
    { expiresIn: '24h' }
  );

  res.status(200).json({
    success: true,
    data: {
      token,
      user,
    },
    requestId: req.requestId,
  });
});

export default router;
