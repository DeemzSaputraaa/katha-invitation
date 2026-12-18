/**
 * Status pratinjau draft undangan.
 *
 * Pratinjau admin (`/admin/invitations/:id/preview`) dirender di tab terpisah
 * dan tidak boleh menulis data tamu ke database. Status ini disimpan di level
 * modul agar komponen template (yang memanggil `useInvitationRsvp`) tahu bahwa
 * formulir RSVP harus memakai mode lokal.
 */
let previewActive = false

export function isPreviewMode(): boolean {
  return previewActive
}

export function setPreviewMode(value: boolean): void {
  previewActive = value
}
