import { Model, DataTypes, Optional } from 'sequelize';
import sequelize from '../config/database';

export interface IUserWallet {
  id: string;
  userId: string;

  // Credit Currency Management
  totalCreditsAvailable: string;
  monthlyCreditQuota: string;
  dailyCreditBonusRemaining: string;
  lastDailyBonusReset?: Date;
  rolloverCredits: string;
  lastMonthlyReset?: Date;

  // Content Specific Limits (from your plan)
  castMembersCount: number;
  protocolsCount: number;

  // For price transition (Core Plan)
  oneTimeCreditGrantGiven: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

interface UserWalletCreationAttributes
  extends Optional<
    IUserWallet,
    | 'id'
    | 'createdAt'
    | 'updatedAt'
    | 'totalCreditsAvailable'
    | 'monthlyCreditQuota'
    | 'dailyCreditBonusRemaining'
    | 'lastDailyBonusReset'
    | 'rolloverCredits'
    | 'lastMonthlyReset'
    | 'castMembersCount'
    | 'protocolsCount'
    | 'oneTimeCreditGrantGiven'
  > {}

class UserWallet extends Model<IUserWallet, UserWalletCreationAttributes> implements IUserWallet {
  declare id: string;
  declare userId: string;
  declare totalCreditsAvailable: string;
  declare monthlyCreditQuota: string;
  declare dailyCreditBonusRemaining: string;
  declare lastDailyBonusReset?: Date;
  declare rolloverCredits: string;
  declare lastMonthlyReset?: Date;
  declare castMembersCount: number;
  declare protocolsCount: number;
  declare oneTimeCreditGrantGiven: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
}

UserWallet.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
      field: 'user_id',
    },
    totalCreditsAvailable: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false,
      field: 'total_credits_available',
    },
    monthlyCreditQuota: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false,
      field: 'monthly_credit_quota',
    },
    dailyCreditBonusRemaining: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false,
      field: 'daily_credit_bonus_remaining',
    },
    lastDailyBonusReset: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'last_daily_bonus_reset',
    },
    rolloverCredits: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false,
      field: 'rollover_credits',
    },
    lastMonthlyReset: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'last_monthly_reset',
    },
    castMembersCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      field: 'cast_members_count',
    },
    protocolsCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      field: 'protocols_count',
    },
    oneTimeCreditGrantGiven: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      field: 'one_time_credit_grant_given',
    },
  },
  {
    sequelize,
    modelName: 'UserWallet',
    tableName: 'user_wallets',
    timestamps: true,
    underscored: true,
  }
);

export default UserWallet;
