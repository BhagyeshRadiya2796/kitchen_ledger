import { IAuthUser } from '../types';

/**
 * Adds branch-level filtering to a query object based on the user's role and branch assignment.
 *
 * - ADMIN: no filtering applied (access to all branches).
 * - MANAGER / STAFF: adds branchId filter to restrict results to their assigned branch.
 *
 * This utility enforces branch isolation at the service layer as a defense-in-depth measure.
 */
export function withBranchScope(query: Record<string, unknown>, user: IAuthUser): Record<string, unknown> {
  if (user.role !== 'ADMIN' && user.branchId) {
    query.branchId = user.branchId;
  }
  return query;
}
