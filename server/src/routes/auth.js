import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { AdminLoginSchema, AdminProfileUpdateSchema } from '@supermarket/shared';
import { db } from '../db/store.js';
import { validateBody } from '../middleware/validate.js';
import { generateAdminToken, requireAdminAuth } from '../middleware/auth.js';

export const authRouter = Router();

// POST /api/auth/login - Admin only login (username or email + password)
authRouter.post('/login', validateBody(AdminLoginSchema), async (req, res) => {
    const { identifier, password } = req.body;
    
    const admin = await db.getAdminByIdentifier(identifier);
    if (!admin) {
        return res.status(401).json({
            error: 'Invalid Credentials',
            details: { identifier: 'Invalid username/email or password' }
        });
    }
    
    const isValidPassword = await bcrypt.compare(password, admin.passwordHash);
    if (!isValidPassword) {
        return res.status(401).json({
            error: 'Invalid Credentials',
            details: { password: 'Invalid username/email or password' }
        });
    }
    
    const payload = {
        id: admin.id,
        username: admin.username,
        email: admin.email,
        name: admin.name,
        avatarUrl: admin.avatarUrl || '',
        role: 'admin'
    };
    
    const token = generateAdminToken(payload);
    await db.logActivity('ADMIN_LOGIN', 'auth', `Admin "${admin.username}" signed in`);
    
    return res.json({
        token,
        admin: payload
    });
});

// GET /api/auth/me - Verify active Admin session
authRouter.get('/me', requireAdminAuth, async (req, res) => {
    const admin = await db.getAdminById(req.admin.id);
    if (!admin) {
        return res.status(404).json({ error: 'Admin account not found' });
    }
    return res.json({ admin });
});

// PUT /api/auth/profile - Protected Admin profile & password update
authRouter.put('/profile', requireAdminAuth, validateBody(AdminProfileUpdateSchema), async (req, res) => {
    const result = await db.updateAdminProfile(req.admin.id, req.body);
    if (result.error || !result.admin) {
        return res.status(400).json({
            error: result.error || 'Failed to update profile',
            details: { currentPassword: result.error }
        });
    }
    const token = generateAdminToken(result.admin);
    return res.json({ admin: result.admin, token, message: 'Admin profile updated successfully' });
});

// POST /api/auth/logout - Audit logout event
authRouter.post('/logout', requireAdminAuth, async (req, res) => {
    await db.logActivity('ADMIN_LOGOUT', 'auth', `Admin "${req.admin.username}" signed out`);
    return res.json({ success: true });
});
