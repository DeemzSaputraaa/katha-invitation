import type { TemplateDemoPhotos } from './invitation'

export type AdminInvitationStatus = 'draft' | 'published' | 'archived' | 'expired'

export type StaffRole = 'super_admin' | 'admin'

export type AdminAuditAction
  = | 'auth.login_success'
    | 'auth.login_failed'
    | 'auth.logout'
    | 'staff.create'
    | 'staff.status_change'
    | 'staff.role_change'
    | 'staff.delete'
    | 'invitation.create'
    | 'invitation.status_change'
    | 'invitation.publish'
    | 'invitation.unpublish'
    | 'invitation.delete'
    | 'platform.config_change'

export interface AdminAuditLogActor {
  userId: string | null
  name: string | null
  email: string | null
  role: StaffRole | null
}

export interface AdminAuditLogItem {
  id: string
  createdAt: string
  actor: AdminAuditLogActor
  action: AdminAuditAction
  targetType: string
  targetId: string | null
  metadata: Record<string, unknown>
  ipAddress: string | null
  userAgent: string | null
}

export interface AdminAuditLogPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface AdminAuditLogResponse {
  items: AdminAuditLogItem[]
  pagination: AdminAuditLogPagination
}

export interface AdminUserSession {
  id: string
  name: string
  email: string
  role: StaffRole
  isActive: boolean
  emailVerified: boolean
}

export interface AdminTemplate {
  id: string
  slug: string
  component: string
  name: string
  category: string
  description: string
  previewImage: string
  demoPhotos: TemplateDemoPhotos
  defaultThemeConfig: Record<string, unknown>
  isActive: boolean
  sortOrder: number
  invitationCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminInvitationListItem {
  id: string
  slug: string
  title: string
  status: AdminInvitationStatus
  template: {
    id: string
    slug: string
    name: string
    component: string
    theme?: Record<string, unknown>
  }
  eventDate: string | null
  expiresAt: string | null
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface CouplePersonContent {
  name: string
  shortName: string
  /** '' | 'pria' | 'wanita' — menentukan label pria/wanita di template. */
  gender: string
  parents: string
  fatherName: string
  motherName: string
  instagram: string
  photo: string
}

export interface InvitationEventContent {
  title: string
  date: string
  time: string
  startTime: string
  endTime: string
  venue: string
  address: string
  mapsUrl: string
}

export interface InvitationStoryContent {
  year: string
  title: string
  text: string
  photo: string
}

export interface InvitationGalleryContent {
  src: string
  alt: string
  /** Kandidat thumbnail dari server (tidak disimpan ke database). */
  srcset?: string
}

export interface InvitationVideoContent {
  src: string
  title?: string
  poster?: string
  type?: 'upload' | 'link'
}

export interface InvitationGiftContent {
  bank: string
  number: string
  name: string
}

/** Mirror konten JSONB di server untuk keperluan editor. */
export interface AdminInvitationContent {
  greeting: string
  invitationLabel: string
  couple: {
    person1: CouplePersonContent
    person2: CouplePersonContent
  }
  coverImage: string
  leftCoverImage: string
  heroImage: string
  heroSlides: Array<{ src: string; alt: string }>
  closingImage: string
  musicUrl: string
  backgroundVideo?: string
  musicTracks: Array<{ title: string; artist?: string; src: string }>
  dateLabel: string
  shortDateLabel: string
  countdownTo: string
  venue: {
    name: string
    address: string
    mapsUrl: string
  }
  events: InvitationEventContent[]
  story: InvitationStoryContent[]
  gallery: InvitationGalleryContent[]
  videos: InvitationVideoContent[]
  activeVideoIndex: number
  gifts: InvitationGiftContent[]
  verse: { source: string, text: string }
  giftAddress: { name: string, phone: string, address: string }
  opening: string[]
  closing: string[]
}

export interface AdminInvitationDetail extends AdminInvitationListItem {
  userId: string
  content: AdminInvitationContent
  draftContent: AdminInvitationContent
  customThemeConfig: Record<string, unknown>
}

export interface AdminMediaAsset {
  id: string
  url: string
  originalName: string
  mimeType: string
  kind: 'image' | 'video' | 'audio'
  sizeBytes: number
  status?: 'pending' | 'committed' | 'failed'
  storageDriver?: 'filesystem' | 'r2'
  invitationId?: string | null
  createdAt: string
}

export interface DashboardData {
  summary: {
    totalInvitations: number
    publishedInvitations: number
    draftInvitations: number
    totalTemplates: number
    activeTemplates: number
    expiringSoon: number
    totalStaff: number
  }
  recentInvitations: Array<{
    id: string
    title: string
    slug: string
    status: string
    coupleName: string
    templateName: string
    updatedAt: string
    expiresAt: string | null
  }>
}
