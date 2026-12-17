import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from 'express';

import { HttpError } from './httpError';

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    const body: Record<string, unknown> = { error: error.message };

    if (error.details !== undefined) {
      body.details = error.details;
    }

    res.status(error.status).json(body);
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
};
