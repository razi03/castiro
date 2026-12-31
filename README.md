# Castiro

Castiro is a full-stack workspace where users build their own team of AI agents. Each agent has a role, a tone and a model, and every agent shares one persistent memory of the user. Agents can answer alone or work together on one question in team chat.

Maintained by [Razi ur Rehman](https://razi.systems) · [GitHub](https://github.com/razi03) · [X](https://x.com/razisystems) · [LinkedIn](https://www.linkedin.com/in/razi03/)

---

## What it does

- **Custom agents ("cast members").** Users create agents with a persona, functional role, default tone and model, or start from templates.
- **Shared long-term memory.** After each conversation an LLM pass extracts durable facts about the user and stores them in PostgreSQL through the Agno framework. Every agent reads the same memory, so nothing has to be repeated.
- **Team chat.** Several agents answer one question together in Agno's coordinate mode, and the answers are merged into one reply.
- **Protocols in three levels.** Level 1 sends a fixed prompt, Level 2 fills a template from input fields, Level 3 adds modifiers, conditional logic and chained steps.
- **Projects and forked tasks.** Conversations live inside projects, and any message can be forked into a sub-task shown as a tree.
- **Operator profile.** Standing rules about the user that are injected into every chat.
- **File ingestion and a documents library.** Uploaded files are passed to the model and listed per project.
- **Usage metering.** Token usage is converted to credits and checked by a billing gate in the API, with Stripe checkout wired in (test mode).
- **Voice input** through the browser's Web Speech API.

## Architecture

```
Browser (React + Vite)          :8080
    │  Axios with HttpOnly cookies
    ▼
Node API (Express + TypeScript) :3000   auth, billing gate, agents, protocols, projects
    │  forwards chat with a shared API key
    ▼
AI service (Django + Agno)      :8000   model routing, memory extraction, context, streaming
    │
    └─▶ OpenAI (gpt-4o-mini, gpt-4o)

PostgreSQL :5432                         shared by the Node API and the AI service
```

| Service | Folder | Stack |
|---|---|---|
| Frontend | `DevEngFront/` | React, TypeScript, Vite, Tailwind, shadcn/ui |
| Backend API | `devengback/` | Node.js, Express, TypeScript, Sequelize |
| AI service | `agent_api/` | Django, Python, Agno, OpenAI |
| Datastore | | PostgreSQL 14+ |

## Where the core ideas live

| Concept | Implementation |
|---|---|
| Agents | `cast_members` table, built into Agno agents in `agent_api/api/services/memory_manager.py` |
| Shared memory | per-user memory table through Agno's `PostgresMemoryDb` |
| Fact extraction | `_extract_user_information` in `memory_manager.py` (gpt-4o-mini) |
| Protocol engine | `devengback/src/services/protocolExecution.service.ts` |
| Forked tasks | `chat_sessions.parent_id` self-reference, rendered by `SessionTree` |
| Team chat | Agno Teams in coordinate mode, `/dashboard/team-chat` (behind `VITE_ENABLE_TEAMS`) |
| Billing gate | `devengback/src/middleware` (402 when credits run out) |

## Tests

29 automated tests run offline: Vitest for the Node API (`devengback/tests`) and pytest for the AI service (`agent_api/tests`).

```bash
cd devengback && npx vitest run
cd agent_api && pip install pytest pytest-django pytest-asyncio && pytest
```

## Running it locally

Prerequisites: Node.js 18+, Python 3.11+, PostgreSQL 14+, an OpenAI API key.

```bash
# Install
cd devengback && npm install
cd ../DevEngFront && npm install
cd ../agent_api && python3.11 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt

# Database
createdb castiro_local
cd ../devengback
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all --seeders-path src/seeders
node scripts/seed-demo.js
```

If you created the database before the credits rename, drop it and run the migrations again.

Each service ships an `.env.example`. Copy it to `.env` and fill in the OpenAI key, database settings, a shared `API_KEY` for Node to Django calls, and random secrets for sessions and JWTs. Then start the three services (`npm run dev` in `devengback/` and `DevEngFront/`, `python manage.py runserver 8000` in `agent_api/`).

The seed script creates a demo account (`demo@example.com` / `Demo1234!`) with a sample project, two agents and three protocols. Any email containing "demo" logs its one-time code to the Node terminal instead of sending email.

## Next steps

- Vector search over memory (Qdrant)
- True provider-level streaming
- Provider abstraction for Claude and Gemini routing
- More controller and component test coverage
- Route and collaborate modes for team chat
