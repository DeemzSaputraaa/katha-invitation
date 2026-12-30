import { describe, expect, it } from 'vitest'
import { canPresignUploads, createR2MediaStore } from '../../server/utils/media/r2-store'
import type { R2BucketLike, R2ObjectBodyLike } from '../../server/utils/media/r2-store'

/**
 * Test presigned PUT R2 tanpa kredensial asli.
 *
 * Nilai di bawah adalah placeholder yang bentuknya valid; tidak ada request
 * jaringan yang dibuat karena `sign()` hanya menandatangani secara lokal.
 * Pasangan `AKIAIOSFODNN7EXAMPLE` / `wJalrXUtnFEMI...` adalah contoh resmi dari
 * dokumentasi AWS (bukan kredensial nyata, dan tidak dapat dipakai ke R2).
 */
const DUMMY = {
  accountId: 'abc123account',
  bucketName: 'katha-media',
  accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
  secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
  publicBaseUrl: 'https://media.example.com',
  presignExpiresSeconds: 300,
}

function createFakeBucket(): R2BucketLike & {
  objects: Map<string, { bytes: Uint8Array, contentType: string }>
  deletedKeys: string[]
} {
  const objects = new Map<string, { bytes: Uint8Array, contentType: string }>()
  const deletedKeys: string[] = []

  return {
    objects,
    deletedKeys,
    async head(key) {
      const object = objects.get(key)
      return object ? { size: object.bytes.byteLength } : null
    },
    async get(key, options) {
      const object = objects.get(key)

      if (!object) {
        return null
      }

      const offset = options?.range?.offset ?? 0
      const length = options?.range?.length ?? object.bytes.byteLength - offset
      const slice = object.bytes.subarray(offset, offset + length)

      return {
        size: object.bytes.byteLength,
        httpMetadata: { contentType: object.contentType },
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(slice)
            controller.close()
          },
        }),
      } satisfies R2ObjectBodyLike
    },
    async put(key, value, options) {
      objects.set(key, {
        bytes: value,
        contentType: options?.httpMetadata?.contentType ?? 'application/octet-stream',
      })
      return { size: value.byteLength }
    },
    async delete(key) {
      deletedKeys.push(key)
      objects.delete(key)
    },
  }
}

describe('presigned upload R2', () => {
  it('menolak presign bila kredensial belum lengkap', () => {
    expect(canPresignUploads({ ...DUMMY, accessKeyId: '' })).toBe(false)
    expect(canPresignUploads({ ...DUMMY, secretAccessKey: '' })).toBe(false)
    expect(canPresignUploads({ ...DUMMY, accountId: '' })).toBe(false)
    expect(canPresignUploads({ ...DUMMY, bucketName: '' })).toBe(false)
    expect(canPresignUploads(DUMMY)).toBe(true)
  })

  it('membuat URL PUT bertanda tangan dengan masa berlaku yang diminta', async () => {
    const store = createR2MediaStore({ ...DUMMY, bucket: createFakeBucket() })

    expect(store.supportsPresignedUpload).toBe(true)

    const target = await store.createPresignedUpload({
      storageKey: '2026/12/123e4567-e89b-12d3-a456-426614174000.png',
      contentType: 'image/png',
      expiresInSeconds: 300,
    })

    expect(target).not.toBeNull()
    expect(target?.method).toBe('PUT')
    expect(target?.headers['content-type']).toBe('image/png')

    const url = new URL(target!.url)
    expect(url.hostname).toBe('abc123account.r2.cloudflarestorage.com')
    expect(url.pathname).toBe('/katha-media/2026/12/123e4567-e89b-12d3-a456-426614174000.png')
    // Presigned URL: signature & expiry ada di query string, bukan header auth.
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[a-f0-9]{64}$/)
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300')
    expect(url.searchParams.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256')
    expect(url.searchParams.get('X-Amz-Credential')).toContain('s3/aws4_request')

    // `expiresAt` konsisten dengan X-Amz-Expires (toleransi 5 detik).
    const expiresAt = Date.parse(target!.expiresAt)
    expect(Math.abs(expiresAt - (Date.now() + 300_000))).toBeLessThan(5000)
  })

  it('membatasi masa berlaku presigned URL pada rentang aman', async () => {
    const store = createR2MediaStore({ ...DUMMY, bucket: createFakeBucket() })

    const tooShort = await store.createPresignedUpload({
      storageKey: '2026/12/123e4567-e89b-12d3-a456-426614174001.png',
      contentType: 'image/png',
      expiresInSeconds: 1,
    })

    // Minimum 30 detik agar upload file besar tidak langsung kedaluwarsa.
    expect(new URL(tooShort!.url).searchParams.get('X-Amz-Expires')).toBe('30')

    const tooLong = await store.createPresignedUpload({
      storageKey: '2026/12/123e4567-e89b-12d3-a456-426614174002.png',
      contentType: 'image/png',
      expiresInSeconds: 60 * 60 * 24 * 30,
    })

    // Maksimum 7 hari (batas SigV4).
    expect(new URL(tooLong!.url).searchParams.get('X-Amz-Expires')).toBe(String(7 * 24 * 60 * 60))
  })

  it('tidak menandatangani key yang tidak aman', async () => {
    const store = createR2MediaStore({ ...DUMMY, bucket: createFakeBucket() })

    for (const storageKey of ['../../etc/passwd', 'not-a-key.png', '']) {
      const target = await store.createPresignedUpload({
        storageKey,
        contentType: 'image/png',
        expiresInSeconds: 300,
      })

      expect(target).toBeNull()
    }
  })

  it('memakai URL publik bucket bila dikonfigurasi, dan endpoint lama bila tidak', () => {
    const withPublic = createR2MediaStore({ ...DUMMY, bucket: createFakeBucket() })
    const key = '2026/12/123e4567-e89b-12d3-a456-426614174000.png'

    expect(withPublic.publicUrl(key)).toBe(`https://media.example.com/${key}`)

    const withoutPublic = createR2MediaStore({
      ...DUMMY,
      publicBaseUrl: '',
      bucket: createFakeBucket(),
    })

    expect(withoutPublic.publicUrl(key)).toBe(`/api/v1/media/${key}`)
  })

  it('membaca dan menghapus objek lewat binding R2', async () => {
    const bucket = createFakeBucket()
    const store = createR2MediaStore({ ...DUMMY, bucket })
    const key = '2026/12/123e4567-e89b-12d3-a456-426614174000.png'
    const bytes = new Uint8Array([1, 2, 3, 4, 5])

    await store.putObject({ storageKey: key, body: bytes, contentType: 'image/png' })

    expect(await store.headObject(key)).toMatchObject({ sizeBytes: 5 })
    expect(await store.headObject('2026/12/missing.png')).toBeNull()

    const read = await store.readObject(key, { offset: 1, length: 2 })
    expect(read).not.toBeNull()

    await store.deleteObject(key)

    // Satu key saja yang dihapus.
    expect(bucket.deletedKeys).toEqual([key])
    expect(await store.headObject(key)).toBeNull()
  })

  it('mengabaikan permintaan hapus/ baca untuk key tidak aman', async () => {
    const bucket = createFakeBucket()
    const store = createR2MediaStore({ ...DUMMY, bucket })

    await store.deleteObject('../../etc/passwd')
    expect(bucket.deletedKeys).toEqual([])
    expect(await store.readObject('../secret.jpg')).toBeNull()
  })

  it('tidak crash bila binding bucket belum tersedia dan objek tidak ada di S3', async () => {
    const store = createR2MediaStore({
      ...DUMMY,
      bucket: null,
      fetch: async () => new Response(null, { status: 404 }),
    })

    expect(await store.headObject('2026/12/123e4567-e89b-12d3-a456-426614174000.png')).toBeNull()
    expect(await store.readObject('2026/12/123e4567-e89b-12d3-a456-426614174000.png')).toBeNull()
    await expect(
      store.deleteObject('2026/12/123e4567-e89b-12d3-a456-426614174000.png'),
    ).resolves.toBeUndefined()
  })
})

describe('fallback S3 API R2 saat binding tidak tersedia', () => {
  const key = '2026/12/123e4567-e89b-12d3-a456-426614174000.png'

  function createS3Fetch() {
    const requests: Array<{
      url: string
      method: string
      authorization: string | null
      range: string | null
    }> = []
    const objects = new Map<string, { bytes: Uint8Array, contentType: string }>()

    const fetchImpl: typeof fetch = async (input) => {
      const request = input as Request
      const url = new URL(request.url)
      const objectKey = decodeURIComponent(url.pathname.replace(/^\/[^/]+\//, ''))
      const method = request.method.toUpperCase()

      requests.push({
        url: url.toString(),
        method,
        authorization: request.headers.get('authorization'),
        range: request.headers.get('range'),
      })

      if (method === 'PUT') {
        const bytes = new Uint8Array(await request.arrayBuffer())
        objects.set(objectKey, {
          bytes,
          contentType: request.headers.get('content-type') ?? 'application/octet-stream',
        })
        return new Response(null, { status: 200 })
      }

      const object = objects.get(objectKey)

      if (!object) {
        return new Response(null, { status: 404 })
      }

      if (method === 'HEAD') {
        return new Response(null, {
          status: 200,
          headers: {
            'content-type': object.contentType,
            'content-length': String(object.bytes.byteLength),
          },
        })
      }

      if (method === 'DELETE') {
        objects.delete(objectKey)
        return new Response(null, { status: 204 })
      }

      const range = request.headers.get('range')
      const match = range ? /^bytes=(\d+)-(\d*)$/.exec(range) : null

      if (match) {
        const start = Number(match[1])
        const end = match[2] ? Number(match[2]) : object.bytes.byteLength - 1
        const slice = object.bytes.subarray(start, end + 1)
        return new Response(slice, {
          status: 206,
          headers: {
            'content-type': object.contentType,
            'content-length': String(slice.byteLength),
            'content-range': `bytes ${start}-${end}/${object.bytes.byteLength}`,
          },
        })
      }

      return new Response(object.bytes, {
        status: 200,
        headers: {
          'content-type': object.contentType,
          'content-length': String(object.bytes.byteLength),
        },
      })
    }

    return { fetchImpl, requests, objects }
  }

  it('menulis, membaca, membaca range, dan menghapus lewat S3 API bertanda tangan', async () => {
    const { fetchImpl, requests } = createS3Fetch()
    const store = createR2MediaStore({ ...DUMMY, bucket: null, fetch: fetchImpl })
    const bytes = new Uint8Array([10, 20, 30, 40, 50])

    await store.putObject({ storageKey: key, body: bytes, contentType: 'image/png' })

    expect(await store.headObject(key)).toEqual({ sizeBytes: 5, contentType: 'image/png' })

    const full = await store.readObject(key)
    expect(full).not.toBeNull()
    expect(full?.sizeBytes).toBe(5)
    expect(full?.contentType).toBe('image/png')
    expect(new Uint8Array(await new Response(full!.body as ReadableStream).arrayBuffer()))
      .toEqual(bytes)

    const ranged = await store.readObject(key, { offset: 1, length: 2 })
    expect(ranged?.sizeBytes).toBe(5)
    expect(ranged?.range).toEqual({ offset: 1, length: 2 })
    expect(new Uint8Array(await new Response(ranged!.body as ReadableStream).arrayBuffer()))
      .toEqual(new Uint8Array([20, 30]))

    await store.deleteObject(key)
    expect(await store.headObject(key)).toBeNull()

    // Semua request memakai endpoint S3 R2 bucket yang dikonfigurasi dan
    // membawa header Authorization SigV4.
    expect(requests.map(request => request.method)).toEqual(['PUT', 'HEAD', 'GET', 'GET', 'DELETE', 'HEAD'])
    expect(requests[0]?.url).toBe(`https://${DUMMY.accountId}.r2.cloudflarestorage.com/${DUMMY.bucketName}/${key}`)
    expect(requests[0]?.authorization).toContain('AWS4-HMAC-SHA256')
    expect(requests[3]?.range).toBe('bytes=1-2')
  })

  it('mengabaikan key tidak aman tanpa memanggil S3', async () => {
    const { fetchImpl, requests } = createS3Fetch()
    const store = createR2MediaStore({ ...DUMMY, bucket: null, fetch: fetchImpl })

    expect(await store.readObject('../../etc/passwd')).toBeNull()
    await store.deleteObject('../../etc/passwd')

    expect(requests).toEqual([])
  })
})
