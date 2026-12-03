import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { IUser } from '../models/User';
import logger from '../utils/logger';
import ChatSession from '../models/ChatSession';

/**
 * Local-disk replacement for the S3 chat-file upload path used during the local demo.
 *
 * Files are written under `<devengback>/<LOCAL_UPLOADS_DIR>/<sessionId>/<uuid>-<sanitized-name>`.
 * The `uniqueName` returned to the client is the relative path under `LOCAL_UPLOADS_DIR`,
 * which the Python service combines with its own `LOCAL_UPLOADS_DIR` env var to read the
 * file when forwarding the chat to Agno (`agno.media.File(filepath=...)`).
 *
 * Both `LOCAL_UPLOADS_DIR` env vars must resolve to the same physical directory.
 */

const UPLOADS_DIR = process.env.LOCAL_UPLOADS_DIR || 'public/uploads/chat-files';
const ABS_UPLOADS_DIR = path.isAbsolute(UPLOADS_DIR)
  ? UPLOADS_DIR
  : path.resolve(process.cwd(), UPLOADS_DIR);

const ensureSessionDir = (sessionId: string): string => {
  const dir = path.join(ABS_UPLOADS_DIR, sessionId);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const sanitize = (name: string): string => name.replace(/[^a-zA-Z0-9._-]+/g, '_');

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const sessionId = req.params.id;
    if (!sessionId) {
      cb(new Error('Missing session id in upload URL'), '');
      return;
    }
    try {
      cb(null, ensureSessionDir(sessionId));
    } catch (err) {
      cb(err as Error, '');
    }
  },
  filename: (_req, file, cb) => {
    const original = sanitize(file.originalname);
    cb(null, `${uuidv4()}-${original}`);
  },
});

export const chatFileUpload = multer({
  storage,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB per file
  },
}).single('file');

export const uploadChatFile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const user = req.user as IUser | undefined;
  const sessionId = req.params.id;
  const file = req.file;

  if (!user?.id) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }
  if (!sessionId) {
    res.status(400).json({ error: 'Missing session id' });
    return;
  }
  if (!file) {
    res.status(400).json({ error: 'No file uploaded (expected field "file")' });
    return;
  }

  try {
    const session = await ChatSession.findOne({ where: { id: sessionId, userId: user.id } });
    if (!session) {
      // Clean up the orphan file
      fs.unlink(file.path, () => undefined);
      res.status(404).json({ error: 'Chat session not found' });
      return;
    }

    const uniqueName = path.relative(ABS_UPLOADS_DIR, file.path);
    logger.info(
      `[chat-file] saved: session=${sessionId} user=${user.id} file=${file.originalname} → ${uniqueName}`
    );

    res.status(201).json({
      uniqueName,
      originalName: file.originalname,
      sizeBytes: file.size,
    });
  } catch (err) {
    if (file?.path) fs.unlink(file.path, () => undefined);
    next(err);
  }
};
