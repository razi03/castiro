'use strict';

const { v4: uuidv4 } = require('uuid');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const [existingGuide] = await queryInterface.sequelize.query(
      `SELECT id FROM cast_members WHERE name = 'Guide' LIMIT 1;`
    );

    if (existingGuide.length > 0) {
      console.log('Guide already exists. Skipping.');
      return;
    }

    // 👇 FETCH ADMIN USER ID DYNAMICALLY
    const [admins] = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE role = 'admin' LIMIT 1;`
    );

    if (admins.length === 0) {
      throw new Error('❌ No admin user found. Please run create-system-admin seeder first.');
    }

    const adminUserId = admins[0].id;
    const guideId = uuidv4();

    // Fetch default model (gpt-4o-mini) — without it, UI shows "Unknown"
    const [models] = await queryInterface.sequelize.query(
      `SELECT id FROM ai_models WHERE name = 'gpt-4o-mini' LIMIT 1;`
    );
    const aiModelId = models.length > 0 ? models[0].id : null;

    // Avatar URL points to the actual file served by Node's express.static('/public')
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000';
    const guideAvatar = `${backendUrl}/images/castmember/guide-avatar.png`;

    await queryInterface.bulkInsert('cast_members', [
      {
        id: guideId,
        user_id: adminUserId,
        name: 'Guide',
        functional_role: 'Platform Guide',
        description: 'Your go-to assistant for everything about this platform. Ask me anything!',
        default_tone: 'Friendly, helpful, clear',
        invocation_phrases: JSON.stringify(['Hey Guide', 'Hello Guide', 'Help me Guide']),
        priority: -100,
        avatar: guideAvatar,
        ai_model_id: aiModelId,
        is_system: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);

    console.log(' Guide created and assigned to admin user!');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('cast_members', { name: 'Guide' });
    console.log('Guide deleted.');
  },
};
