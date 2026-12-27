import type { InvitationData, TemplateDemoPhotos } from '~/types/invitation'

/**
 * Menimpa foto demo sebuah undangan dengan override dari admin.
 * Nilai kosong dibiarkan memakai foto statis bawaan template.
 */
export function applyTemplateDemoPhotos(
  data: InvitationData,
  photos: Partial<TemplateDemoPhotos> | null | undefined,
): void {
  if (!photos) {
    return
  }

  if (photos.person1) {
    data.couple.person1.photo = photos.person1
  }

  if (photos.person2) {
    data.couple.person2.photo = photos.person2
  }

  if (photos.coverImage) {
    data.coverImage = photos.coverImage
  }

  if (photos.leftCoverImage) {
    data.leftCoverImage = photos.leftCoverImage
  }

  if (photos.heroImage) {
    data.heroImage = photos.heroImage
    // Template yang memakai slideshow memakai heroImage sebagai slide utama
    // agar admin cukup mengunggah satu foto background hero.
    data.heroSlides = [{ src: photos.heroImage, alt: 'Foto hero undangan' }]
  }

  if (photos.closingImage) {
    data.closingImage = photos.closingImage
  }

  if (photos.story?.length) {
    data.story = photos.story
      .filter(item => item.year || item.title || item.text || item.photo)
      .map(item => ({
        year: item.year,
        title: item.title,
        text: item.text,
        photo: item.photo,
      }))
  }

  if (photos.gallery?.length) {
    data.gallery = photos.gallery.map((src, index) => ({
      src,
      alt: `Foto galeri ${index + 1}`,
    }))
  }
}
