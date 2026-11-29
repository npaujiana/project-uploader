import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date());

export const members = sqliteTable("members", {
  id: text().primaryKey(),
  username: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  label: text(),
  createdAt: createdAt(),
  usedAt: integer("used_at", { mode: "timestamp" }),
});

export const submissions = sqliteTable("submissions", {
  id: text().primaryKey(),
  // unique = DB guarantees one submission per User ID, even under concurrent requests
  memberId: text("member_id")
    .notNull()
    .unique()
    .references(() => members.id),
  fullName: text("full_name").notNull(),
  phone: text().notNull(),
  note: text(),
  images: text({ mode: "json" }).$type<string[]>().notNull(),
  createdAt: createdAt(),
});
