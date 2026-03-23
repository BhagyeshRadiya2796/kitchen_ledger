import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog.model';
import { IActivityFeedGroup, IActivityFeedAction } from '../types';
import { generateSummary } from '../utils/summaryGenerator';
import crypto from 'crypto';

interface FeedQueryOptions {
  branchId?: string;
  itemId?: string;
  userId?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

interface FeedResult {
  data: IActivityFeedGroup[];
  total: number;
  page: number;
  limit: number;
}

export const activityFeedService = {
  /**
   * Get grouped activity feed using MongoDB aggregation pipeline.
   * Groups by userId + itemId + 5-minute time bucket.
   */
  async getFeed(options: FeedQueryOptions): Promise<FeedResult> {
    const {
      branchId,
      itemId,
      userId,
      from,
      to,
      page = 1,
      limit = 20,
    } = options;

    const skip = (page - 1) * limit;

    // Build initial match stage
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const matchStage: Record<string, any> = {};

    if (branchId) {
      matchStage.branchId = branchId;
    }

    if (userId) {
      matchStage.userId = userId;
    }

    if (itemId) {
      // Match both items and their variants (where parentEntityId = itemId)
      matchStage.$or = [
        { entityId: itemId, entityType: 'ITEM' },
        { parentEntityId: itemId },
      ];
    }

    if (from || to) {
      const timestampFilter: Record<string, Date> = {};
      if (from) {
        timestampFilter.$gte = new Date(from);
      }
      if (to) {
        timestampFilter.$lte = new Date(to);
      }
      matchStage.timestamp = timestampFilter;
    }

    // Build the aggregation pipeline
    const pipeline: mongoose.PipelineStage[] = [];

    // Match stage
    if (Object.keys(matchStage).length > 0) {
      pipeline.push({ $match: matchStage });
    }

    // Sort by timestamp descending before grouping
    pipeline.push({ $sort: { timestamp: -1 as const } });

    // Group by userId + itemId + 5-minute bucket
    pipeline.push({
      $group: {
        _id: {
          userId: '$userId',
          itemId: { $ifNull: ['$parentEntityId', '$entityId'] },
          timeBucket: {
            $subtract: [
              '$timestamp',
              { $mod: [{ $toLong: '$timestamp' }, 300000] },
            ],
          },
        },
        userName: { $first: '$userName' },
        branchId: { $first: '$branchId' },
        actions: {
          $push: {
            action: '$action',
            entityType: '$entityType',
            entityId: '$entityId',
            entityName: '$entityName',
            changes: '$changes',
            timestamp: '$timestamp',
          },
        },
        actionCount: { $sum: 1 },
        startTime: { $min: '$timestamp' },
        endTime: { $max: '$timestamp' },
        itemName: {
          $first: {
            $cond: {
              if: { $eq: ['$entityType', 'ITEM'] },
              then: '$entityName',
              else: { $ifNull: ['$parentEntityName', '$entityName'] },
            },
          },
        },
      },
    });

    // Sort groups by most recent first
    pipeline.push({ $sort: { endTime: -1 as const } });

    // Count total groups for pagination
    const countPipeline: mongoose.PipelineStage[] = [...pipeline, { $count: 'total' as const }];
    const countResult = await AuditLog.aggregate(countPipeline);
    const total = countResult.length > 0 ? (countResult[0] as { total: number }).total : 0;

    // Paginate
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: limit });

    const results = await AuditLog.aggregate(pipeline);

    // Transform results into the response format
    const data: IActivityFeedGroup[] = (
      results as Array<{
        _id: { userId: string; itemId: string; timeBucket: Date };
        userName: string;
        branchId: string;
        itemName: string;
        actions: IActivityFeedAction[];
        actionCount: number;
        startTime: Date;
        endTime: Date;
      }>
    ).map((group) => {
      // Sort actions within group by timestamp descending
      const sortedActions = group.actions.sort(
        (a: IActivityFeedAction, b: IActivityFeedAction) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      const summary = generateSummary(
        group.userName,
        group.itemName || 'Unknown Item',
        sortedActions.map((a: IActivityFeedAction) => ({
          action: a.action,
          entityType: a.entityType,
          entityName: a.entityName,
          changes: a.changes,
        }))
      );

      return {
        groupId: crypto.randomUUID(),
        userId: group._id.userId,
        userName: group.userName,
        itemId: group._id.itemId,
        itemName: group.itemName || 'Unknown Item',
        branchId: group.branchId,
        summary,
        actions: sortedActions,
        actionCount: group.actionCount,
        timeWindow: {
          start: group.startTime,
          end: group.endTime,
        },
      };
    });

    return {
      data,
      total,
      page,
      limit,
    };
  },
};
