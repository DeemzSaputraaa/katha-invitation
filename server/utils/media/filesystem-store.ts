import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { isSafeStorageKey, publicUrlForStorageKey } from './storage-keys'
import type {
  MediaObjectInfo,
  MediaReadResult,
  MediaStore,
  PresignInput,
  PresignedUploadTarget,
  PutObjectInput,
  PutObjectResult,
} from './types'

/**
 * Driver development: file disimpan di disk (default `.data/uploads`).
 *
 * Driver ini TIDAK mendukung presigned upload karena tidak ada endpoint HTTP
 * untuk menerima PUT dari browser. Browser mengirim file ke server, server
 * menulis byte, lalu menghitung checksum — sehingga jalur dev tetap sama
 * seperti sebelumnya dan tidak butuh kredensial R2.
 */
export function createFilesystemMediaStore(options: { root: string }): MediaStore & {
  getStats: () => Promise<{ files: number, bytes: number }>
} {
  const root = path.resolve(options.root)

  function absolutePathFor(storageKey: string): string | null {
    if (!isSafeStorageKey(storageKey)) {
      return null
    }

    const absolutePath = path.resolve(root, storageKey)

    if (!absolutePath.startsWith(`${root}${path.sep}`)) {
      return null
    }

    return absolutePath
  }

  return {
    driver: 'filesystem',
    supportsPresignedUpload: false,

    publicUrl(storageKey: string): string {
      return publicUrlForStorageKey(storageKey)
    },

    async createPresignedUpload(_input: PresignInput): Promise<PresignedUploadTarget | null> {
      return null
    },

    async putObject(input: PutObjectInput): Promise<PutObjectResult> {
      const absolutePath = absolutePathFor(input.storageKey)

      if (!absolutePath) {
        throw new Error('Storage key media tidak valid.')
      }

      await mkdir(path.dirname(absolutePath), { recursive: true })
      // `wx` menolak menimpa objek yang sudah ada: key harus unik.
      await writeFile(absolutePath, input.body, { flag: 'wx' })

      return {
        sizeBytes: input.body.byteLength,
        checksumSha256: createHash('sha256').update(input.body).digest('hex'),
      }
    },

    async headObject(storageKey: string): Promise<MediaObjectInfo | null> {
      const absolutePath = absolutePathFor(storageKey)

      if (!absolutePath) {
        return null
      }

      try {
        const info = await stat(absolutePath)

        if (!info.isFile() || info.size <= 0) {
          return null
        }

        return { sizeBytes: info.size, contentType: null }
      }
      catch {
        return null
      }
    },

    async readObject(storageKey: string, readOptions = {}): Promise<MediaReadResult | null> {
      const absolutePath = absolutePathFor(storageKey)

      if (!absolutePath) {
        return null
      }

      try {
        const info = await stat(absolutePath)

        if (!info.isFile() || info.size <= 0) {
          return null
        }

        const offset = Math.max(0, Math.trunc(readOptions.offset ?? 0))
        const requestedLength = readOptions.length

        if (offset >= info.size) {
          return null
        }

        const length = requestedLength === undefined
          ? info.size - offset
          : Math.max(0, Math.min(Math.trunc(requestedLength), info.size - offset))

        if (length === 0) {
          return null
        }

        const ranged = offset > 0 || length < info.size

        return {
          sizeBytes: info.size,
          contentType: null,
          body: createReadStream(absolutePath, ranged ? { start: offset, end: offset + length - 1 } : undefined),
          range: ranged ? { offset, length } : undefined,
        }
      }
      catch {
        return null
      }
    },

    async deleteObject(storageKey: string): Promise<void> {
      const absolutePath = absolutePathFor(storageKey)

      if (!absolutePath) {
        return
      }

      // `force` membuat penghapusan idempoten: objek yang sudah hilang bukan error.
      await rm(absolutePath, { force: true })
    },

    async getStats(): Promise<{ files: number, bytes: number }> {
      let files = 0
      let bytes = 0

      async function walk(directory: string): Promise<void> {
        let entries

        try {
          entries = await readdir(directory, { withFileTypes: true })
        }
        catch {
          return
        }

        for (const entry of entries) {
          const fullPath = path.join(directory, entry.name)

          if (entry.isDirectory()) {
            await walk(fullPath)
          }
          else if (entry.isFile()) {
            try {
              const info = await stat(fullPath)
              files += 1
              bytes += info.size
            }
            catch {
              // File hilang di tengah pemindaian; abaikan.
            }
          }
        }
      }

      await walk(root)
      return { files, bytes }
    },
  }
}

/** Utilitas test: membaca byte objek tanpa lewat stream. */
export async function readFileBytes(absolutePath: string): Promise<Uint8Array> {
  return readFile(absolutePath)
}
