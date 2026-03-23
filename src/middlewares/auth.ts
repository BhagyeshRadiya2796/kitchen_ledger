import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { IAuthUser } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: IAuthUser;
    }
  }
}

// Mock users for development and testing
export const MOCK_USERS: Record<string, IAuthUser> = {
  admin1: {
    id: 'admin1',
    name: 'Charlie Admin',
    role: 'ADMIN',
    storeId: 'store1',
    // ADMIN has no branchId — full access to all branches
  },
  manager1: {
    id: 'manager1',
    name: 'Alice Manager',
    role: 'MANAGER',
    storeId: 'store1',
    branchId: 'branch1', // Downtown
  },
  manager2: {
    id: 'manager2',
    name: 'Diana Manager',
    role: 'MANAGER',
    storeId: 'store1',
    branchId: 'branch2', // Mall Location
  },
  staff1: {
    id: 'staff1',
    name: 'Bob Staff',
    role: 'STAFF',
    storeId: 'store1',
    branchId: 'branch1', // Downtown
  },
};

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Authorization header missing or malformed. Expected: Bearer <token>',
      requestId: req.requestId,
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as IAuthUser;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token',
      requestId: req.requestId,
    });
  }
}
