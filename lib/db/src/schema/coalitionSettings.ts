import { pgTable, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

export const coalitionSettingsTable = pgTable("coalition_settings", {
  id: integer("id").primaryKey().default(1),
  settings: jsonb("settings").notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type CoalitionSettingsRow = typeof coalitionSettingsTable.$inferSelect;
