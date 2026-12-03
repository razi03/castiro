import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { ensureBillingAccess } from '../middleware/billing.middleware';
import { getMyFiles, downloadFile } from '../controllers/file.controller';

const router = Router();

router.use(requireAuth);

router.get('/me', ensureBillingAccess, getMyFiles);
router.get('/download/:uniqueName', ensureBillingAccess, downloadFile);

export default router;
