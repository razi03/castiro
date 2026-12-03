import { Router } from 'express';
import * as sessionController from '../controllers/session.controller';
import { requireAuth } from '../middleware/auth.middleware';
import { ensureBillingAccess } from '../middleware/billing.middleware';
import { processAvatar } from '../middleware/avatar.middleware';
import { chatFileUpload, uploadChatFile } from '../controllers/chatFile.controller';

export const router = Router();

// All routes require authentication
router.use(requireAuth);

// Create a new chat session
router.post('/', ensureBillingAccess, processAvatar, sessionController.createSession);

// List user's chat sessions
router.get('/',ensureBillingAccess, sessionController.listSessions);

// Upload a chat file attachment to the local disk (replaces direct-to-S3 upload).
// The returned uniqueName is later forwarded as part of the message payload to Django,
// which reads the file via `agno.media.File(filepath=<LOCAL_UPLOADS_DIR>/<uniqueName>)`.
router.post('/:id/files/upload', ensureBillingAccess, chatFileUpload, uploadChatFile);

// Send a message to a chat session (with streaming response)
router.post('/:id/messages', ensureBillingAccess, sessionController.addMessage);

// Get paginated message history for a chat session
router.get('/:id/messages',ensureBillingAccess, sessionController.getMessages);

// Fork/branch a chat session
router.post('/:id/fork', ensureBillingAccess, sessionController.forkSession);

// Get a single chat session
router.get('/:id', ensureBillingAccess,sessionController.getSession);

// Update a chat session
router.put('/:id', ensureBillingAccess, processAvatar, sessionController.updateSession);

// Delete a chat session
router.delete('/:id', ensureBillingAccess, sessionController.deleteSession);

export default router;
