import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/** Core user table backing auth flow. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const leadSubmissions = mysqlTable("lead_submissions", {
  id: int("id").autoincrement().primaryKey(),
  requestType: mysqlEnum("requestType", ["quote", "visit"]).notNull(),
  projectType: text("projectType"),
  category: text("category"),
  location: text("location"),
  size: text("size"),
  plans: text("plans"),
  start: text("start"),
  budget: text("budget"),
  name: text("name").notNull(),
  contact: text("contact").notNull(),
  reason: text("reason"),
  preferredDate: text("preferredDate"),
  summary: text("summary"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LeadSubmission = typeof leadSubmissions.$inferSelect;
export type InsertLeadSubmission = typeof leadSubmissions.$inferInsert;
