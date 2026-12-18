export type MediaStorageDriver = 'filesystem' | 'r2'

/** Target upload yang dikembalikan ke browser untuk presigned PUT. */
export interface PresignedUploadTarget {
  /** URL S3-compatible (R2) yang sudah ditandatangani. */
  url: string
  method: 'PUT'
  /** Header yang WAJIB dikirim persis seperti ini. */
  headers: Record<string, string>
  expiresAt: string
}

export interface MediaObjectInfo {
  sizeBytes: number
  contentType: string | null
}

export interface MediaReadResult extends MediaObjectInfo {
  /** Node Readable (filesystem) atau Web ReadableStream (R2). */
  body: ReadableStream<Uint8Array> | import('node:stream').Readable
  /** Diisi bila pembacaan memakai range. */
  range?: { offset: number, length: number }
}

export interface PutObjectInput {
  storageKey: string
  body: Uint8Array
  contentType: string
}

export interface PutObjectResult {
  sizeBytes: number
  /** SHA-256 hex; hanya diisi bila server sendiri yang menulis byte. */
  checksumSha256: string | null
}

export interface PresignInput {
  storageKey: string
  contentType: string
  expiresInSeconds: number
}

/**
 * Abstraksi penyimpanan objek media.
 *
 * Implementasi wajib:
 * - menolak key yang tidak aman (path traversal / karakter liar);
 * - tidak pernah menebak key dari nama file yang diunggah pengguna;
 * - menghapus tepat satu objek per pemanggilan `deleteObject` (tidak ada
 *   penghapusan massal berbasis prefix).
 */
export interface MediaStore {
  readonly driver: MediaStorageDriver
  /** True bila upload dilakukan browser langsung ke storage (presigned PUT). */
  readonly supportsPresignedUpload: boolean
  /** URL publik yang dipakai di konten undangan. */
  publicUrl(storageKey: string): string
  createPresignedUpload(input: PresignInput): Promise<PresignedUploadTarget | null>
  putObject(input: PutObjectInput): Promise<PutObjectResult>
  headObject(storageKey: string): Promise<MediaObjectInfo | null>
  readObject(storageKey: string, options?: {
    offset?: number
    length?: number
  }): Promise<MediaReadResult | null>
  deleteObject(storageKey: string): Promise<void>
}

export interface MediaStoreSummary {
  driver: MediaStorageDriver
  presignedUploads: boolean
  files?: number
  bytes?: number
}
