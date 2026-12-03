import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import fileService from '../services/file.service';
import logger from '../utils/logger';
import { IUser } from '../models/User';

/**
 * GET /files/me
 * Returns every file the authenticated user has ever attached, joined with
 * the parent chat session's title so the frontend can group by project.
 */
export const getMyFiles = async (req: Request, res: Response): Promise<void> => {
    const userId = (req.user as IUser)?.id;
    if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    try {
        const files = await fileService.getFilesByUserId(userId);
        res.status(200).json({ files });
    } catch (error) {
        logger.error('getMyFiles error:', error);
        res.status(500).json({ error: 'Failed to fetch files' });
    }
};

/**
 * GET /files/download/:uniqueName
 * Streams a previously-uploaded file back to the user, scoped to ownership:
 * the file must belong to one of the user's chat sessions.
 */
export const downloadFile = async (req: Request, res: Response): Promise<void> => {
    const userId = (req.user as IUser)?.id;
    if (!userId) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const { uniqueName } = req.params;
    if (!uniqueName || uniqueName.includes('..') || uniqueName.includes('/')) {
        res.status(400).json({ error: 'Invalid filename' });
        return;
    }

    try {
        const userFiles = await fileService.getFilesByUserId(userId);
        const match = userFiles.find(f => f.uniqueName === uniqueName);
        if (!match) {
            res.status(404).json({ error: 'File not found' });
            return;
        }

        const uploadsRoot = process.env.LOCAL_UPLOADS_DIR || 'public/uploads/chat-files';
        const absolutePath = path.isAbsolute(uploadsRoot)
            ? path.join(uploadsRoot, match.sessionId, match.uniqueName)
            : path.join(process.cwd(), uploadsRoot, match.sessionId, match.uniqueName);

        if (!fs.existsSync(absolutePath)) {
            logger.warn(`File row exists but disk path missing: ${absolutePath}`);
            res.status(410).json({ error: 'File no longer on disk' });
            return;
        }

        res.download(absolutePath, match.originalName);
    } catch (error) {
        logger.error('downloadFile error:', error);
        res.status(500).json({ error: 'Failed to download file' });
    }
};
