import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { conversationsTable } from "./conversations";

export const adminRolesTable = pgTable("admin_roles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull().default("viewer"),
  grantedBy: integer("granted_by").references(() => usersTable.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pagesTable = pgTable("pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  ogImageUrl: text("og_image_url"),
  isIndexed: boolean("is_indexed").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pageVersionsTable = pgTable("page_versions", {
  id: serial("id").primaryKey(),
  pageId: integer("page_id")
    .notNull()
    .references(() => pagesTable.id, { onDelete: "cascade" }),
  contentJson: jsonb("content_json").notNull().default([]),
  status: text("status").notNull().default("draft"),
  publishAt: timestamp("publish_at"),
  publishedBy: integer("published_by").references(() => usersTable.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pageComponentsTable = pgTable("page_components", {
  id: serial("id").primaryKey(),
  pageVersionId: integer("page_version_id")
    .notNull()
    .references(() => pageVersionsTable.id, { onDelete: "cascade" }),
  componentType: text("component_type").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  propsJson: jsonb("props_json").notNull().default({}),
});

export const siteSettingsTable = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedBy: integer("updated_by").references(() => usersTable.id),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const announcementsTable = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull().default("info"),
  isActive: boolean("is_active").notNull().default(true),
  startAt: timestamp("start_at"),
  endAt: timestamp("end_at"),
  createdBy: integer("created_by").references(() => usersTable.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const moderationFlagsTable = pgTable("moderation_flags", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id")
    .notNull()
    .references(() => conversationsTable.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  flaggedByUserId: integer("flagged_by_user_id").references(() => usersTable.id),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type AdminRole = typeof adminRolesTable.$inferSelect;
export type Page = typeof pagesTable.$inferSelect;
export type PageVersion = typeof pageVersionsTable.$inferSelect;
export type PageComponent = typeof pageComponentsTable.$inferSelect;
export type SiteSetting = typeof siteSettingsTable.$inferSelect;
export type Announcement = typeof announcementsTable.$inferSelect;
export type ModerationFlag = typeof moderationFlagsTable.$inferSelect;
