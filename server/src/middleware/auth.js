import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/env.js';

export function generateAdminToken(admin) {
    return jwt.sign(admin, getJwtSecret(), { expiresIn: '24h' });
}

export function requireAdminAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Admin authentication token required' });
    }
    
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, getJwtSecret());
        if (!decoded || decoded.role !== 'admin') {
            return res.status(403).json({ error: 'Access denied: Admin privileges required' });
        }
        req.admin = decoded;
        next();
    }
    catch {
        return res.status(401).json({ error: 'Invalid or expired admin session token' });
    }
}
