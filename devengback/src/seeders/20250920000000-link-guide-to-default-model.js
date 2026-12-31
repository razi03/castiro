'use strict';

/**
 * Permanent fix-up seeder for Guide's AI model linkage.
 *
 * Why this exists:
 * - The Guide seeder (`20250911140000-create-guide-cast-member.js`) runs FIRST
 *   and tries to look up `gpt-4o-mini` from `ai_models` to set Guide's FK.
 * - The AI-models seeder (`20250918151235-default-ai-models.js`) runs AFTER
 *   and does `DELETE FROM ai_models` followed by fresh INSERTs with new UUIDs.
 * - Net result: Guide's `ai_model_id` is either NULL (if it ran before models
 *   existed) or points at a stale UUID that no longer exists.
 *
 * This seeder runs LAST (timestamp 20250920) and re-links any Guide row with
 * a missing model to the canonical `gpt-4o-mini`. Idempotent — safe to run
 * on every reset.
 */

module.exports = {
  async up(queryInterface, Sequelize) {
    const [models] = await queryInterface.sequelize.query(
      `SELECT id FROM ai_models WHERE name = 'gpt-4o-mini' LIMIT 1;`
    );

    if (models.length === 0) {
      console.warn('⚠️  link-guide-to-default-model: gpt-4o-mini not found in ai_models, skipping.');
      return;
    }

    const modelId = models[0].id;

    const [result] = await queryInterface.sequelize.query(
      `UPDATE cast_members
       SET ai_model_id = :modelId
       WHERE name = 'Guide'
         AND is_system = true
         AND (ai_model_id IS NULL OR ai_model_id NOT IN (SELECT id FROM ai_models));`,
      { replacements: { modelId } }
    );

    console.log(`Linked Guide cast to gpt-4o-mini (model_id=${modelId}).`);
  },

  async down(queryInterface, Sequelize) {
    // Reverse: clear Guide's model FK.
    await queryInterface.sequelize.query(
      `UPDATE cast_members SET ai_model_id = NULL WHERE name = 'Guide' AND is_system = true;`
    );
  },
};
