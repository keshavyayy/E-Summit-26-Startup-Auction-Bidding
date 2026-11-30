import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// Authenticated organizer accounts (Firebase Auth UID)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Local credential accounts (salted scrypt hashes only — never plaintext)
export const adminAccounts = pgTable('admin_accounts', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('admin'), // 'admin' | 'viewer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12 competing teams (Team 1 to Team 12), starting with ₹1,000 Lakh (₹10 Crore)
export const teams = pgTable('teams', {
  id: integer('id').primaryKey(),
  name: text('name').notNull(),
  walletLakhs: integer('wallet_lakhs').notNull().default(1000),
  penaltyLakhs: integer('penalty_lakhs').notNull().default(0),
});

// 122 startup lots (#001 to #122) with hidden credit_score
export const startups = pgTable('startups', {
  id: integer('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull(),
  description: text('description').notNull(),
  basePriceLakhs: integer('base_price_lakhs').notNull(),
  creditScore: integer('credit_score').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'sold' | 'skipped'
  soldToTeamId: integer('sold_to_team_id').references(() => teams.id),
  soldPriceLakhs: integer('sold_price_lakhs'),
});

// Audit log of every purchase and overbid penalty
export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  startupId: integer('startup_id')
    .references(() => startups.id)
    .notNull(),
  teamId: integer('team_id')
    .references(() => teams.id)
    .notNull(),
  bidAmountLakhs: integer('bid_amount_lakhs').notNull(),
  type: text('type').notNull(), // 'purchase' | 'overbid_penalty'
  amountDeductedLakhs: integer('amount_deducted_lakhs').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Audit log of Trade Round startup exchanges between two teams
export const trades = pgTable('trades', {
  id: serial('id').primaryKey(),
  teamAId: integer('team_a_id')
    .references(() => teams.id)
    .notNull(),
  startupAId: integer('startup_a_id')
    .references(() => startups.id)
    .notNull(),
  teamBId: integer('team_b_id')
    .references(() => teams.id)
    .notNull(),
  startupBId: integer('startup_b_id')
    .references(() => startups.id)
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const teamsRelations = relations(teams, ({ many }) => ({
  startups: many(startups),
  transactions: many(transactions),
}));

export const startupsRelations = relations(startups, ({ one, many }) => ({
  buyer: one(teams, {
    fields: [startups.soldToTeamId],
    references: [teams.id],
  }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  startup: one(startups, {
    fields: [transactions.startupId],
    references: [startups.id],
  }),
  team: one(teams, {
    fields: [transactions.teamId],
    references: [teams.id],
  }),
}));
