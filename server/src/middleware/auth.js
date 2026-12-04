import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'retailmedium_admin_jwt_secret_2026';

export function generateAdminToken(admin) {
    return jwt.sign(admin, JWT_SECRET, { expiresIn: '24h' });
}

export function requireAdminAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Admin authentication token required' });
    }
    
    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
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
