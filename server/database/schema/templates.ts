import { sql } from 'drizzle-orm'
import { boolean, check, index, integer, jsonb, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'

export const templates = pgTable(
  'templates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    /** Identitas katalog unik, mis. "aurelia" atau "florena-premium". */
    slug: varchar('slug', { length: 80 }).notNull().unique(),
    /** Key komponen registry frontend yang merender desain (mis. "aurelia"). */
    component: varchar('component', { length: 80 }).notNull().default('aurelia'),
    name: varchar('name', { length: 120 }).notNull(),
    category: varchar('category', { length: 60 }).notNull(),
    description: text('description').notNull(),
    /** Harga dasar dalam Rupiah (integer, tanpa desimal). */
    price: integer('price').notNull(),
    previewImage: varchar('preview_image', { length: 255 }).notNull(),
    defaultThemeConfig: jsonb('default_theme_config')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    isActive: boolean('is_active').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  table => [
    check('templates_price_non_negative', sql`${table.price} >= 0`),
    index('templates_category_idx').on(table.category),
    index('templates_component_idx').on(table.component),
    index('templates_active_sort_idx').on(table.isActive, table.sortOrder),
  ],
)

export type TemplateRecord = typeof templates.$inferSelect
export type NewTemplateRecord = typeof templates.$inferInsert
