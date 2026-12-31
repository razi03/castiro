'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Change total_credits_available to DECIMAL(10,2)
    await queryInterface.changeColumn('user_wallets', 'total_credits_available', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });

    // Change daily_credit_bonus_remaining to DECIMAL(10,2) (to match model)
    await queryInterface.changeColumn('user_wallets', 'daily_credit_bonus_remaining', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });

    // Change monthly_credit_quota to DECIMAL(10,2) (to match model)
    await queryInterface.changeColumn('user_wallets', 'monthly_credit_quota', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });

    // Change rollover_credits to DECIMAL(10,2) (to match model)
    await queryInterface.changeColumn('user_wallets', 'rollover_credits', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Revert to FLOAT if needed
    await queryInterface.changeColumn('user_wallets', 'total_credits_available', {
      type: Sequelize.FLOAT,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.changeColumn('user_wallets', 'daily_credit_bonus_remaining', {
      type: Sequelize.FLOAT,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.changeColumn('user_wallets', 'monthly_credit_quota', {
      type: Sequelize.FLOAT,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.changeColumn('user_wallets', 'rollover_credits', {
      type: Sequelize.FLOAT,
      allowNull: false,
      defaultValue: 0,
    });
  },
};
