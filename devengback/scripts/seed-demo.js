/**
 * seed-demo.js
 *
 * Creates a fully populated demo account for the demo.
 * Safe to run multiple times — deletes and recreates the demo user each run.
 *
 * Demo credentials:
 *   Email:    demo@example.com
 *   Password: Demo1234!
 *
 * Usage:
 *   node scripts/seed-demo.js
 */

require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

// ---------------------------------------------------------------------------
// DB connection (reads from .env)
// ---------------------------------------------------------------------------
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false,
    dialectOptions: process.env.DB_SSL === 'true'
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : {},
  }
);

// ---------------------------------------------------------------------------
// Minimal model definitions (only the fields we need)
// ---------------------------------------------------------------------------
const User = sequelize.define('User', {
  id:                { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  email:             { type: DataTypes.STRING, unique: true },
  password:          { type: DataTypes.STRING },
  display_name:      { type: DataTypes.STRING },
  first_name:        { type: DataTypes.STRING },
  last_name:         { type: DataTypes.STRING },
  is_verified:       { type: DataTypes.BOOLEAN, defaultValue: false },
  is_first_login:    { type: DataTypes.BOOLEAN, defaultValue: true },
  role:              { type: DataTypes.STRING, defaultValue: 'user' },
  verification_token:{ type: DataTypes.TEXT, allowNull: true },
  google_id:         { type: DataTypes.STRING, allowNull: true },
  image:             { type: DataTypes.STRING, allowNull: true },
  active_operator:   { type: DataTypes.UUID, allowNull: true },
}, { tableName: 'users', underscored: true, timestamps: true });

const UserSubscription = sequelize.define('UserSubscription', {
  id:                     { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id:                { type: DataTypes.UUID },
  tier:                   { type: DataTypes.STRING, defaultValue: 'trial' },
  status:                 { type: DataTypes.STRING, defaultValue: 'active' },
  stripe_customer_id:     { type: DataTypes.STRING, allowNull: true },
  stripe_subscription_id: { type: DataTypes.STRING, allowNull: true },
  stripe_price_id:        { type: DataTypes.STRING, allowNull: true },
  current_period_start:   { type: DataTypes.DATE, allowNull: true },
  current_period_end:     { type: DataTypes.DATE, allowNull: true },
  cancel_at_period_end:   { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'user_subscriptions', underscored: true, timestamps: true });

const UserWallet = sequelize.define('UserWallet', {
  id:                        { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id:                   { type: DataTypes.UUID },
  total_credits_available:     { type: DataTypes.FLOAT, defaultValue: 5000 },
  monthly_credit_quota:        { type: DataTypes.FLOAT, defaultValue: 5000 },
  daily_credit_bonus_remaining:{ type: DataTypes.FLOAT, defaultValue: 0 },
  rollover_credits:            { type: DataTypes.FLOAT, defaultValue: 0 },
  cast_members_count:        { type: DataTypes.INTEGER, defaultValue: 0 },
  protocols_count:           { type: DataTypes.INTEGER, defaultValue: 0 },
  one_time_credit_grant_given: { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'user_wallets', underscored: true, timestamps: true });

const Cast = sequelize.define('Cast', {
  id:                { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id:           { type: DataTypes.UUID },
  name:              { type: DataTypes.STRING },
  functional_role:   { type: DataTypes.STRING },
  description:       { type: DataTypes.STRING },
  default_tone:      { type: DataTypes.STRING },
  invocation_phrases:{ type: DataTypes.JSONB, defaultValue: [] },
  priority:          { type: DataTypes.INTEGER, defaultValue: 0 },
  avatar:            { type: DataTypes.STRING, allowNull: true },
  ai_model_id:       { type: DataTypes.UUID },
  is_system:         { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'cast_members', underscored: true, timestamps: true });

const ChatSession = sequelize.define('ChatSession', {
  id:       { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id:  { type: DataTypes.UUID },
  title:    { type: DataTypes.STRING },
  meta:     { type: DataTypes.JSONB, defaultValue: {} },
  avatar:   { type: DataTypes.STRING, allowNull: true },
  parent_id:{ type: DataTypes.UUID, allowNull: true },
  root_id:  { type: DataTypes.UUID, allowNull: true },
}, { tableName: 'chat_sessions', underscored: true, timestamps: true });

const Protocol = sequelize.define('Protocol', {
  id:               { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id:          { type: DataTypes.UUID, allowNull: true },
  name:             { type: DataTypes.STRING },
  description:      { type: DataTypes.STRING, allowNull: true },
  level:            { type: DataTypes.INTEGER },
  type:             { type: DataTypes.STRING },
  prompt_template:  { type: DataTypes.TEXT },
  inputs:           { type: DataTypes.JSONB, defaultValue: [] },
  modifiers:        { type: DataTypes.JSONB, defaultValue: [] },
  logic:            { type: DataTypes.JSONB, defaultValue: {} },
  delivered_by:     { type: DataTypes.STRING, allowNull: true },
  category:         { type: DataTypes.STRING, allowNull: true },
  ai_model_id:      { type: DataTypes.UUID, allowNull: true },
  is_active:        { type: DataTypes.BOOLEAN, defaultValue: true },
}, { tableName: 'protocols', underscored: true, timestamps: true });

const Operator = sequelize.define('Operator', {
  id:      { type: DataTypes.UUID, primaryKey: true, defaultValue: DataTypes.UUIDV4 },
  user_id: { type: DataTypes.UUID, allowNull: false },
  label:   { type: DataTypes.STRING, allowNull: false },
  profile: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
}, { tableName: 'operators', underscored: true, timestamps: true });

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------
const DEMO_EMAIL    = 'demo@example.com';
const DEMO_PASSWORD = 'Demo1234!';

// Avatar URLs — point to the static files served by Node's express.static('/public')
// (matches the convention used by avatar.middleware.ts when no upload is provided)
const BACKEND_URL          = process.env.BACKEND_URL || 'http://localhost:3000';
const DEFAULT_CAST_AVATAR  = `${BACKEND_URL}/images/castmember/default-avatar.webp`;
const DEFAULT_PROJECT_AVATAR = `${BACKEND_URL}/images/default-session-avatar.png`;

async function seed() {
  await sequelize.authenticate();
  console.log('✅  Connected to database');

  // Look up gpt-4o-mini ID dynamically (re-seeded IDs change every reset)
  const [[modelRow]] = await sequelize.query(
    `SELECT id FROM ai_models WHERE name = 'gpt-4o-mini' LIMIT 1`
  );
  if (!modelRow) throw new Error('gpt-4o-mini not found in ai_models — run db:seed first');
  const GPT_MODEL_ID = modelRow.id;
  console.log(`🤖  Using model: gpt-4o-mini (${GPT_MODEL_ID})`);


  // 1. Remove existing demo user (cascade handled manually below)
  const existing = await User.findOne({ where: { email: DEMO_EMAIL } });
  if (existing) {
    const uid = existing.id;
    await Protocol.destroy({ where: { user_id: uid } });
    await Cast.destroy({ where: { user_id: uid, is_system: false } });
    await ChatSession.destroy({ where: { user_id: uid } });
    await UserWallet.destroy({ where: { user_id: uid } });
    await UserSubscription.destroy({ where: { user_id: uid } });
    await User.destroy({ where: { id: uid } });
    console.log('🗑   Removed previous demo user');
  }

  // 2. Create user
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const userId = uuidv4();
  await User.create({
    id:           userId,
    email:        DEMO_EMAIL,
    password:     passwordHash,
    display_name: 'Razi ur Rehman',
    first_name:   'Razi',
    last_name:    'ur Rehman',
    is_verified:  true,
    is_first_login: false,
    role:         'user',
  });
  console.log(`👤  Created user: ${DEMO_EMAIL}`);

  // 3. Subscription (trial, 3 days from now)
  const now   = new Date();
  const end   = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
  await UserSubscription.create({
    user_id:              userId,
    tier:                 'trial',
    status:               'active',
    current_period_start: now,
    current_period_end:   end,
  });
  console.log('💳  Created trial subscription');

  // 4. Wallet — use direct SQL to avoid Sequelize attribute-name quirks
  // (the production UserWallet model uses camelCase JS names mapped to snake_case columns,
  //  so the lightweight definition above doesn't always populate correctly via .create)
  await sequelize.query(
    `INSERT INTO user_wallets
       (id, user_id, total_credits_available, monthly_credit_quota,
        daily_credit_bonus_remaining, rollover_credits,
        last_daily_bonus_reset, last_monthly_reset,
        cast_members_count, protocols_count, one_time_credit_grant_given,
        created_at, updated_at)
     VALUES
       (gen_random_uuid(), :userId, 5000, 5000, 0, 0,
        NOW(), NOW(), 10, 10, true, NOW(), NOW())`,
    { replacements: { userId } }
  );
  console.log('Created wallet (5000 Credits)');

  // 5. Cast Members
  const alexId = uuidv4();
  const mayaId = uuidv4();

  await Cast.create({
    id:              alexId,
    user_id:         userId,
    name:            'Alex',
    functional_role: 'Senior Software Engineer',
    description:     'You are Alex, a senior software engineer. Expert in backend systems, code review, and architecture decisions. Always reason step by step. Never mention you are an AI.',
    default_tone:    'Professional but direct',
    ai_model_id:     GPT_MODEL_ID,
    priority:        1,
    avatar:          DEFAULT_CAST_AVATAR,
  });

  await Cast.create({
    id:              mayaId,
    user_id:         userId,
    name:            'Maya',
    functional_role: 'Client Communication Specialist',
    description:     'You are Maya, a client communication specialist. You respond conversationally in normal chat. When explicitly asked to draft, write, or prepare an email, letter, or formal communication, you produce it in professional format with a clear next step or call to action. Never mention you are an AI.',
    default_tone:    'Warm, professional, persuasive',
    ai_model_id:     GPT_MODEL_ID,
    priority:        2,
    avatar:          DEFAULT_CAST_AVATAR,
  });
  console.log('🎭  Created cast members: Alex, Maya');

  // 6. Project
  const sessionId = uuidv4();
  await ChatSession.create({
    id:      sessionId,
    user_id: userId,
    title:   'TechCorp Dashboard Project',
    meta:    { activeCastId: alexId, enabledCastIds: null },
    avatar:  DEFAULT_PROJECT_AVATAR,
  });
  console.log('📁  Created project: TechCorp Dashboard Project');

  // 7. Protocols
  await Protocol.create({
    user_id:         userId,
    name:            'Quick Code Review',
    description:     'Instantly review the last piece of code discussed',
    level:           1,
    type:            'static',
    prompt_template: 'Review the last piece of code we discussed. List: (1) any bugs or edge cases, (2) performance concerns, (3) one specific improvement with a code example.',
    ai_model_id:     GPT_MODEL_ID,
  });

  await Protocol.create({
    user_id:         userId,
    name:            'Client Status Update',
    description:     'Draft a professional project status email with variable inputs',
    level:           2,
    type:            'semi-dynamic',
    prompt_template: 'Draft a project status email for {{client_name}}. Current milestone: {{milestone}}. Next steps: {{next_steps}}. Keep the tone professional and reassuring.',
    inputs: [
      { name: 'client_name', label: 'Client Name',      type: 'text',   required: true  },
      { name: 'milestone',   label: 'Current Milestone', type: 'text',   required: true  },
      { name: 'next_steps',  label: 'Next Steps',        type: 'text',   required: true  },
    ],
    ai_model_id: GPT_MODEL_ID,
  });

  await Protocol.create({
    user_id:         userId,
    name:            'Project Kickoff Package',
    description:     'Generate a project scope then derive a risk register from it',
    level:           3,
    type:            'compositional',
    prompt_template: 'Generate a project scope document for a new software project.',
    logic: {
      chaining: {
        steps: [
          {
            step:     1,
            prompt:   'Generate a concise project scope document for the following project. Include objectives, deliverables, and success criteria.',
            useInput: true,
          },
          {
            step:       2,
            prompt:     'Based on the project scope above, generate a risk register. For each risk include: description, likelihood (High/Medium/Low), impact (High/Medium/Low), and a mitigation strategy.',
            usePrevious: true,
          },
        ],
      },
    },
    ai_model_id: GPT_MODEL_ID,
  });
  console.log('⚡  Created 3 protocols (Level 1, 2, 3)');

  // 8. Operator Profile — pre-seed the "Lead Consultant" persona AND mark it active
  //    so STEP 11 of the demo guide works even if the presenter forgets to click
  //    "Add rule" when creating one live. The rule below is what makes Alex's
  //    response start with "Assumptions: ..." — proving the operator-profile
  //    integration end-to-end.
  const operator = await Operator.create({
    user_id: userId,
    label:   'Lead Consultant',
    profile: {
      name:                'Engineering Lead',
      traits:              'analytical, structured, async-first',
      languagePreferences: 'direct, concise, bullet points',
      failureStates:       ['distracted by new ideas'],
      successTriggers:     ['clear outcomes and deadlines'],
      rules:               [
        'Always start your response by listing your assumptions in one line before answering',
      ],
      settings:            { recursiveProcessing: true },
    },
  });

  // Mark the operator as the user's active one
  await sequelize.query(
    `UPDATE users SET active_operator = :opId WHERE id = :userId`,
    { replacements: { opId: operator.id, userId } }
  );
  console.log(`🧠  Created + activated Operator Profile: "${operator.label}"`);

  console.log('\n────────────────────────────────────────');
  console.log('✅  Demo seed complete');
  console.log(`   Email:    ${DEMO_EMAIL}`);
  console.log(`   Password: ${DEMO_PASSWORD}`);
  console.log(`   Project:  TechCorp Dashboard Project`);
  console.log(`   Casts:    Alex (Engineer), Maya (Comms)`);
  console.log(`   Protocols: Quick Code Review (L1), Client Status Update (L2), Project Kickoff Package (L3)`);
  console.log('────────────────────────────────────────\n');

  await sequelize.close();
}

seed().catch(err => {
  console.error('❌  Seed failed:', err.message);
  process.exit(1);
});
