import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { ensureBillingAccess } from '../middleware/billing.middleware';
import { streamTeamChat } from '../controllers/teamChat.controller';

const router = Router();

router.use(requireAuth);

// POST /team-chat — multi-agent collaboration via Agno Teams (v1.2.0)
// Body: { castIds: string[] (>=2), query: string }
// Streams SSE proxy of Django's /api/team-chat/ response.
router.post('/', ensureBillingAccess, streamTeamChat);

export default router;
