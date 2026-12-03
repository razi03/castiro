/**
 * teamChat.controller.ts — v1.2.0 Multi-Agent Collaboration
 *
 * Thin Node proxy in front of Django's `/api/team-chat/` endpoint. Looks up
 * the user's selected Cast Members from PostgreSQL, builds the `members[]`
 * payload Django expects, forwards the request with the shared API key, and
 * pipes Django's SSE response straight back to the browser.
 *
 * Uses node-fetch (same pattern as session.controller.ts addMessage) to keep
 * dependency footprint identical. Existing single-cast `addMessage` flow is
 * completely untouched.
 */

import { Request, Response } from 'express';
import fetch from 'node-fetch';
import logger from '../utils/logger';
import { Cast } from '../models';
import { IUser } from '../models/User';
import AIModel from '../models/AIModel';

interface TeamChatBody {
    castIds: string[];
    query: string;
}

export const streamTeamChat = async (req: Request, res: Response): Promise<void> => {
    const user = req.user as IUser | undefined;
    if (!user?.id) {
        res.status(401).json({ error: 'Unauthorized' });
        return;
    }

    const { castIds, query } = (req.body || {}) as TeamChatBody;

    if (!Array.isArray(castIds) || castIds.length < 2) {
        res.status(400).json({ error: 'Pick at least 2 cast members for team chat.' });
        return;
    }
    if (!query || !query.trim()) {
        res.status(400).json({ error: 'Query cannot be blank.' });
        return;
    }

    try {
        // Look up each selected cast — must belong to this user (ownership scope)
        const casts = await Cast.findAll({
            where: { userId: user.id, id: castIds },
        });

        if (casts.length < 2) {
            res.status(400).json({ error: 'Two valid cast members not found for this account.' });
            return;
        }

        // Resolve model name/provider for each cast (Cast has ai_model_id FK)
        const modelIds = casts.map((c: any) => c.aiModelId).filter(Boolean);
        const models = modelIds.length
            ? await AIModel.findAll({ where: { id: modelIds } })
            : [];
        const modelById = new Map(models.map((m: any) => [m.id, m]));

        const members = casts.map((c: any) => {
            const m: any = c.aiModelId ? modelById.get(c.aiModelId) : null;
            return {
                agent_id: c.id,
                agent_name: c.name,
                agent_role: c.functionalRole || 'AI Assistant',
                agent_description: c.description || '',
                agent_instructions: c.description || '',
                ai_model_name: m?.name || 'gpt-4o-mini',
                ai_model_provider: m?.provider || 'openai',
            };
        });

        const djangoUrl = `${process.env.PYTHON_API_URL || 'http://localhost:8000'}/api/team-chat/`;
        logger.info(
            `[TeamChat] user=${user.id} members=${members.map(m => m.agent_name).join('+')} forwarding to ${djangoUrl}`
        );

        // Forward to Django with the shared API key, stream the response back
        const djangoRes = await fetch(djangoUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-API-KEY': process.env.API_KEY!,
            },
            body: JSON.stringify({
                user_id: user.id,
                members,
                query,
            }),
        });

        if (!djangoRes.ok || !djangoRes.body) {
            const errText = await djangoRes.text().catch(() => '');
            logger.error(`[TeamChat] Django returned ${djangoRes.status}: ${errText.slice(0, 300)}`);
            res.status(502).json({
                error: 'Upstream team service error.',
                detail: errText.slice(0, 300),
            });
            return;
        }

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');

        // Stream Django's response straight back to the browser
        djangoRes.body.on('data', (chunk: Buffer) => {
            res.write(chunk);
        });
        djangoRes.body.on('end', () => {
            res.end();
        });
        djangoRes.body.on('error', (err: Error) => {
            logger.error('[TeamChat] Stream error from Django:', err);
            try { res.end(); } catch { /* ignore */ }
        });

    } catch (error: any) {
        logger.error('[TeamChat] Failed:', error?.message || error);
        if (!res.headersSent) {
            res.status(500).json({
                error: 'Team chat failed. Try single-cast chat as a fallback.',
                detail: error?.message || String(error),
            });
        } else {
            try { res.end(); } catch { /* ignore */ }
        }
    }
};
