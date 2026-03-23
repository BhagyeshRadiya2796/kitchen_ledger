import { Response, Request } from 'express';
import { IApiResponse, IPaginatedResponse } from '../types';

export function sendSuccess<T>(
  res: Response,
  req: Request,
  data: T,
  statusCode = 200,
  message?: string
): void {
  const response: IApiResponse<T> = {
    success: true,
    data,
    requestId: req.requestId,
  };
  if (message) {
    response.message = message;
  }
  res.status(statusCode).json(response);
}

export function sendError(
  res: Response,
  req: Request,
  error: string,
  statusCode = 400
): void {
  const response: IApiResponse = {
    success: false,
    error,
    requestId: req.requestId,
  };
  res.status(statusCode).json(response);
}

export function sendPaginated<T>(
  res: Response,
  req: Request,
  data: T[],
  total: number,
  page: number,
  limit: number
): void {
  const paginatedResponse: IPaginatedResponse<T> = {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };

  const response: IApiResponse<IPaginatedResponse<T>> = {
    success: true,
    data: paginatedResponse,
    requestId: req.requestId,
  };

  res.status(200).json(response);
}
