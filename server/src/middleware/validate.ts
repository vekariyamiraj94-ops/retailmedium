import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { formatZodErrors } from '@supermarket/shared';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          error: 'Validation Failed',
          details: formatZodErrors(err),
          raw: err.errors
        });
      }
      return res.status(400).json({ error: 'Invalid request body' });
    }
  };
}

export function validateQuery<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      req.query = schema.parse(req.query) as any;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return res.status(400).json({
          error: 'Query Validation Failed',
          details: formatZodErrors(err),
          raw: err.errors
        });
      }
      return res.status(400).json({ error: 'Invalid query parameters' });
    }
  };
}
