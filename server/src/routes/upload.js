import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { ImageFileMetaSchema, MAX_IMAGE_SIZE_BYTES, formatZodErrors } from '@supermarket/shared';
import { requireAdminAuth } from '../middleware/auth.js';

export const uploadRouter = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isServerless = Boolean(process.env.VERCEL);
const uploadsDir = path.resolve(__dirname, '../../uploads');

if (!isServerless) {
    try {
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }
    }
    catch {
        // Ignore directory creation errors on read-only filesystems
    }
}

const storage = isServerless
    ? multer.memoryStorage()
    : multer.diskStorage({
        destination: (_req, _file, cb) => {
            cb(null, uploadsDir);
        },
        filename: (_req, file, cb) => {
            const ext = path.extname(file.originalname).toLowerCase() || '.png';
            cb(null, `img-${uuidv4().slice(0, 12)}${ext}`);
        }
    });

const upload = multer({
    storage,
    limits: { fileSize: MAX_IMAGE_SIZE_BYTES }
});

// POST /api/upload - Admin image upload validated with shared ImageFileMetaSchema
uploadRouter.post('/', requireAdminAuth, (req, res) => {
    upload.single('image')(req, res, (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ error: 'Image file size must not exceed 2 MB' });
            }
            return res.status(400).json({ error: err.message || 'Image upload failed' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No image file provided' });
        }

        const parsed = ImageFileMetaSchema.safeParse({
            mimetype: req.file.mimetype,
            size: req.file.size
        });

        if (!parsed.success) {
            if (req.file.path) {
                fs.unlink(req.file.path, () => { });
            }
            return res.status(400).json({
                error: 'Validation Failed',
                details: formatZodErrors(parsed.error)
            });
        }

        if (isServerless && req.file.buffer) {
            const base64 = req.file.buffer.toString('base64');
            return res.status(201).json({
                success: true,
                imageUrl: `data:${req.file.mimetype};base64,${base64}`,
                filename: req.file.originalname || `img-${uuidv4().slice(0, 12)}.png`,
                mimetype: req.file.mimetype,
                size: req.file.size
            });
        }

        return res.status(201).json({
            success: true,
            imageUrl: `/uploads/${req.file.filename}`,
            filename: req.file.filename,
            mimetype: req.file.mimetype,
            size: req.file.size
        });
    });
});
