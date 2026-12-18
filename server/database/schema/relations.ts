import { relations } from 'drizzle-orm'
import { emailTokens } from './email-tokens'
import { invitations } from './invitations'
import { mediaAssets } from './media-assets'
import { orders } from './orders'
import { invitationRsvps } from './rsvps'
import { sessions } from './sessions'
import { templates } from './templates'
import { users } from './users'

export const usersRelations = relations(users, ({ many }) => ({
  invitations: many(invitations),
  orders: many(orders),
  sessions: many(sessions),
  mediaAssets: many(mediaAssets),
  emailTokens: many(emailTokens),
}))

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  uploadedByUser: one(users, {
    fields: [mediaAssets.uploadedBy],
    references: [users.id],
  }),
  invitation: one(invitations, {
    fields: [mediaAssets.invitationId],
    references: [invitations.id],
  }),
}))

export const emailTokensRelations = relations(emailTokens, ({ one }) => ({
  user: one(users, {
    fields: [emailTokens.userId],
    references: [users.id],
  }),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}))

export const templatesRelations = relations(templates, ({ many }) => ({
  invitations: many(invitations),
  orders: many(orders),
}))

export const invitationsRelations = relations(invitations, ({ one, many }) => ({
  user: one(users, {
    fields: [invitations.userId],
    references: [users.id],
  }),
  template: one(templates, {
    fields: [invitations.templateId],
    references: [templates.id],
  }),
  orders: many(orders),
  rsvps: many(invitationRsvps),
  mediaAssets: many(mediaAssets),
}))

export const invitationRsvpsRelations = relations(invitationRsvps, ({ one }) => ({
  invitation: one(invitations, {
    fields: [invitationRsvps.invitationId],
    references: [invitations.id],
  }),
}))

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  template: one(templates, {
    fields: [orders.templateId],
    references: [templates.id],
  }),
  invitation: one(invitations, {
    fields: [orders.invitationId],
    references: [invitations.id],
  }),
}))
