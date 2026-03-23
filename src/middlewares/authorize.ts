import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../types';
import { Item } from '../models';

/**
 * Role-based authorization middleware.
 * Checks that the authenticated user has one of the required roles.
 * Returns 403 Forbidden if the user's role is not in the allowed list.
 */
export function authorize(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
        requestId: req.requestId,
      });
      return;
    }

    if (!roles.includes(user.role)) {
      res.status(403).json({
        success: false,
        error: `Forbidden: role '${user.role}' is not authorized for this action. Required: ${roles.join(', ')}`,
        requestId: req.requestId,
      });
      return;
    }

    next();
  };
}

/**
 * Branch guard middleware for item routes.
 * Verifies the authenticated user has access to the branch specified in req.params.branchId.
 *
 * - ADMIN: always passes (full access to all branches).
 * - MANAGER / STAFF: must match user's assigned branchId.
 *
 * Returns 403 Forbidden if the user does not have access.
 */
export function branchGuard(req: Request, res: Response, next: NextFunction): void {
  const user = req.user;

  if (!user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      requestId: req.requestId,
    });
    return;
  }

  // ADMIN has access to all branches
  if (user.role === 'ADMIN') {
    next();
    return;
  }

  const branchId = req.params.branchId;

  if (!branchId) {
    // No branchId in params — skip guard (other middleware/service will handle)
    next();
    return;
  }

  if (user.branchId && user.branchId !== branchId) {
    res.status(403).json({
      success: false,
      error: `Forbidden: you do not have access to branch '${branchId}'`,
      requestId: req.requestId,
    });
    return;
  }

  next();
}

/**
 * Branch guard middleware for variant routes.
 * Variant routes do not have branchId in params directly — the branchId comes
 * from the parent item. This middleware looks up the item's branchId and checks
 * that the user has access.
 *
 * - ADMIN: always passes.
 * - MANAGER / STAFF: the item's branchId must match the user's branchId.
 */
export async function variantBranchGuard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const user = req.user;

  if (!user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      requestId: req.requestId,
    });
    return;
  }

  // ADMIN has access to all branches
  if (user.role === 'ADMIN') {
    next();
    return;
  }

  const itemId = req.params.itemId;

  if (!itemId) {
    next();
    return;
  }

  try {
    const item = await Item.findById(itemId);

    if (!item) {
      res.status(404).json({
        success: false,
        error: 'Item not found',
        requestId: req.requestId,
      });
      return;
    }

    const itemBranchId = item.branchId.toString();

    if (user.branchId && user.branchId !== itemBranchId) {
      res.status(403).json({
        success: false,
        error: `Forbidden: you do not have access to items in branch '${itemBranchId}'`,
        requestId: req.requestId,
      });
      return;
    }

    next();
  } catch (error) {
    next(error);
  }
}
