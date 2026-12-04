import { ZodError } from 'zod';
import { formatZodErrors } from '@supermarket/shared';

export function validateBody(schema) {
    return (req, res, next) => {
        try {
            req.body = schema.parse(req.body);
            next();
        }
        catch (err) {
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

export function validateQuery(schema) {
    return (req, res, next) => {
        try {
            req.query = schema.parse(req.query);
            next();
        }
        catch (err) {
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
