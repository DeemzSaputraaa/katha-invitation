import type { StaticInvitation } from '~/types/invitation'

/**
 * Dummy data undangan per template — netral, realistis.
 * Key = slug template. Jangan taruh data ini di dalam komponen template.
 *
 * Template baru: tambah satu entry dengan key slug-nya.
 */

function venueMaps(query: string): string {
  return `https://maps.google.com/?q=${encodeURIComponent(query)}`
}

/**
 * Semua undangan statis/demonstrasi — satu-satunya tempat data statis ditulis.
 * Bentuk tiap entry: { template, data } (lihat tipe StaticInvitation).
 *
 * ATURAN:
 * - Jangan pernah mengedit file TemplateXX.vue per undangan.
 * - Entry "aurelia" adalah DEMO katalog — jangan diedit per undangan.
 * - Undangan statis baru = copy block contoh di bawah, ganti key (= slug URL)
 *   dan isi data. Foto asli taruh di public/invitations/<slug>/.
 */

export const invitations: Record<string, StaticInvitation> = {
  // ── DEMO katalog (URL demo: /aurelia). Jangan diedit per undangan.
  aurelia: {
    template: 'aurelia',
    data: {
      greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
    invitationLabel: 'The Wedding Of',
    couple: {
      person1: {
        name: 'Aurelia Putri',
        parents: 'Putri pertama dari Bpk. Hartono & Ibu Wulandari',
        photo: '/images/gallery/mempelaiwanita.jpg',
      },
      person2: {
        name: 'Adrian Nugroho',
        parents: 'Putra kedua dari Bpk. Nugroho & Ibu Ratih',
        photo: '/images/gallery/mempelaipria.jpg',
      },
    },
    dateLabel: 'Sabtu, 24 Oktober 2026',
    shortDateLabel: '24 . 10 . 2026',
    countdownTo: '2026-10-24T08:00:00+07:00',
    /** Opening cover: foto berdua1 */
    coverImage: '/images/gallery/berdua1.jpg',
    /** Hero slides: berdua2–5 */
    heroSlides: [
      { src: '/images/gallery/berdua2.jpg', alt: 'Foto bersama Aurelia & Adrian 1' },
      { src: '/images/gallery/berdua3.jpg', alt: 'Foto bersama Aurelia & Adrian 2' },
      { src: '/images/gallery/berdua4.jpg', alt: 'Foto bersama Aurelia & Adrian 3' },
      { src: '/images/gallery/berdua5.jpg', alt: 'Foto bersama Aurelia & Adrian 4' },
    ],
    /** Closing: foto berdua6 */
    closingImage: '/images/gallery/berdua6.jpg',
    /** Musik latar: Dvořák Romantic Pieces I (biola & piano, CC0 via Internet Archive) */
    musicUrl: '/audio/romantic-pieces-1.mp3',
    venue: {
      name: 'The Majestic Ballroom',
      address: 'Jl. Sudirman Kav. 52-53, Jakarta Selatan',
      mapsUrl: venueMaps('The Majestic Ballroom Jakarta'),
    },
    verse: {
      source: 'Q.S. Ar-Rum : 21',
      text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
    },
    events: [
      {
        title: 'Akad Nikah',
        date: 'Sabtu, 24 Oktober 2026',
        time: '08.00 – 10.00 WIB',
        venue: 'The Majestic Ballroom',
        address: 'Jakarta Selatan',
      },
      {
        title: 'Resepsi',
        date: 'Sabtu, 24 Oktober 2026',
        time: '11.00 – 13.00 WIB',
        venue: 'The Majestic Ballroom',
        address: 'Jakarta Selatan',
      },
    ],
    story: [
      { year: '2019', title: 'First Meet', text: 'Bertemu di sebuah pameran seni di Jakarta — Adrian yang banyak bicara, Aurelia yang banyak mengamati.' },
      { year: '2021', title: 'A New Chapter', text: 'Persahabatan berubah menjadi sesuatu yang lebih serius di sebuah perjalanan ke Ubud.' },
      { year: '2024', title: 'The Proposal', text: 'Di galeri tempat pertama kali bertemu, Adrian berlutut dengan restu kedua keluarga.' },
      { year: '2026', title: 'The Wedding', text: 'Kini kami mengundang Anda menjadi saksi babak terindah dari perjalanan kami.' },
    ],
    /** Gallery: semua foto berdua (kecuali mempelai individu) */
    gallery: [
      { src: '/images/gallery/berdua1.jpg', alt: 'Momen prewedding 1' },
      { src: '/images/gallery/berdua2.jpg', alt: 'Momen prewedding 2' },
      { src: '/images/gallery/berdua3.jpg', alt: 'Momen prewedding 3' },
      { src: '/images/gallery/berdua4.jpg', alt: 'Momen prewedding 4' },
      { src: '/images/gallery/berdua5.jpg', alt: 'Momen prewedding 5' },
      { src: '/images/gallery/berdua6.jpg', alt: 'Momen prewedding 6' },
    ],
    gifts: [
      { bank: 'Bank BCA', number: '123 456 7890', name: 'Aurelia Putri' },
      { bank: 'Bank Mandiri', number: '098 765 4321', name: 'Adrian Nugroho' },
    ],
    giftAddress: {
      name: 'Aurelia Putri',
      phone: '0812-3456-7890',
      address: 'Jl. Kemang Raya No. 10, Jakarta Selatan',
    },
    wishes: [
      { name: 'Keluarga Wijaya', message: 'Selamat menempuh hidup baru. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.' },
      { name: 'Nadia & Rizky', message: 'Akhirnya hari yang ditunggu tiba! Lancar sampai hari H ya.' },
      { name: 'Om Bambang', message: 'Barakallahu laka wa baraka alaika wa jamaa bainakuma fii khair.' },
    ],
    opening: [
      'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyempurnakan separuh agama kami dalam ikatan suci pernikahan.',
    ],
    closing: [
      'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu.',
      'Kami yang berbahagia,',
    ],
    },
  },

  // ── DEMO Florena. Foto memakai aset contoh lokal, konten terpisah dari Aurelia.
  florena: {
    template: 'florena',
    data: {
      greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
      invitationLabel: 'The Wedding Of',
      couple: {
        person1: {
          name: 'Nara Kirana',
          parents: 'Putri pertama dari Bpk. Arif Rahman & Ibu Ratna Sari',
          photo: '/images/gallery/mempelaiwanita.jpg',
        },
        person2: {
          name: 'Raka Pratama',
          parents: 'Putra kedua dari Bpk. Hendra Wijaya & Ibu Maya Lestari',
          photo: '/images/gallery/mempelaipria.jpg',
        },
      },
      dateLabel: 'Minggu, 22 November 2026',
      shortDateLabel: '22 . 11 . 2026',
      countdownTo: '2026-11-22T08:00:00+07:00',
      coverImage: '/images/gallery/berdua3.jpg',
      heroSlides: [
        { src: '/images/gallery/berdua3.jpg', alt: 'Potret kebersamaan Nara & Raka' },
        { src: '/images/gallery/berdua5.jpg', alt: 'Momen hangat Nara & Raka' },
        { src: '/images/gallery/berdua2.jpg', alt: 'Cerita cinta Nara & Raka' },
      ],
      closingImage: '/images/gallery/berdua4.jpg',
      musicUrl: '/audio/romantic-pieces-1.mp3',
      venue: {
        name: 'Taman Senja',
        address: 'Jl. Kaliurang, Sleman, Yogyakarta — lokasi contoh',
        mapsUrl: venueMaps('Sleman Yogyakarta'),
      },
      events: [
        { title: 'Akad Nikah', date: 'Minggu, 22 November 2026', time: '08.00 – 09.30 WIB', venue: 'Taman Senja', address: 'Sleman, Yogyakarta' },
        { title: 'Resepsi', date: 'Minggu, 22 November 2026', time: '10.30 – 13.00 WIB', venue: 'Taman Senja', address: 'Sleman, Yogyakarta' },
      ],
      verse: {
        source: 'Q.S. Ar-Rum : 21',
        text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
      },
      story: [
        { year: '2020', title: 'Pertemuan sederhana', text: 'Di sebuah toko buku kecil, percakapan tentang halaman favorit menjadi awal cerita kami.' },
        { year: '2022', title: 'Tumbuh bersama', text: 'Dari berjalan sore hingga berbagi mimpi, kami menemukan rumah dalam kebersamaan.' },
        { year: '2025', title: 'Satu janji', text: 'Di antara bunga dan doa keluarga, kami sepakat melangkah menuju hari yang sama.' },
        { year: '2026', title: 'Selamanya dimulai', text: 'Dengan hati penuh syukur, kami mengundang Anda merayakan awal perjalanan baru kami.' },
      ],
      gallery: [
        { src: '/images/gallery/berdua3.jpg', alt: 'Cerita Nara & Raka — bersama' },
        { src: '/images/gallery/berdua1.jpg', alt: 'Cerita Nara & Raka — senyum' },
        { src: '/images/gallery/berdua5.jpg', alt: 'Cerita Nara & Raka — hari bahagia' },
        { src: '/images/gallery/berdua2.jpg', alt: 'Cerita Nara & Raka — perjalanan' },
        { src: '/images/gallery/berdua6.jpg', alt: 'Cerita Nara & Raka — kenangan' },
        { src: '/images/gallery/berdua4.jpg', alt: 'Cerita Nara & Raka — selamanya' },
      ],
      gifts: [
        { bank: 'Bank BCA (contoh)', number: '123 456 7890', name: 'Nara Kirana' },
        { bank: 'Bank Mandiri (contoh)', number: '098 765 4321', name: 'Raka Pratama' },
      ],
      giftAddress: {
        name: 'Nara & Raka',
        phone: '0812-0000-0000 (contoh)',
        address: 'Jl. Melati No. 22, Sleman, Yogyakarta — alamat contoh',
      },
      wishes: [
        { name: 'Keluarga Rahman', message: 'Semoga cinta kalian terus tumbuh dan rumah tangga selalu dipenuhi kasih serta keberkahan.' },
        { name: 'Alya & Fajar', message: 'Bahagia selalu, Nara dan Raka. Tidak sabar merayakan hari istimewa kalian!' },
      ],
      opening: [
        'Dengan memohon rahmat dan ridha Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan berbagi kebahagiaan di hari pernikahan kami.',
      ],
      closing: [
        'Seperti bunga yang tumbuh bersama musim, semoga kasih kami senantiasa bersemi dalam doa dan restu Anda.',
        'Terima kasih telah menjadi bagian dari cerita kami.',
      ],
    },
  },

  // ── DEMO Rosalia (template pink blush). URL: /rosalia.
  // Demo katalog dengan pasangan contoh Budi & Andin — jangan diedit per undangan.
  rosalia: {
    template: 'rosalia',
    data: {
      greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
      invitationLabel: 'The Wedding Of',
      couple: {
        person1: {
          name: 'Budi',
          parents: 'Putra pertama dari Bpk. Slamet & Ibu Darmi',
          photo: '/images/gallery/mempelaipria.jpg',
        },
        person2: {
          name: 'Andin',
          parents: 'Putri kedua dari Bpk. Harto & Ibu Lestari',
          photo: '/images/gallery/mempelaiwanita.jpg',
        },
      },
      dateLabel: 'Sabtu, 14 Februari 2027',
      shortDateLabel: '14 . 02 . 2027',
      countdownTo: '2027-02-14T08:00:00+07:00',
      coverImage: '/images/gallery/berdua2.jpg',
      heroSlides: [
        { src: '/images/gallery/berdua2.jpg', alt: 'Foto bersama Budi & Andin 1' },
        { src: '/images/gallery/berdua4.jpg', alt: 'Foto bersama Budi & Andin 2' },
        { src: '/images/gallery/berdua5.jpg', alt: 'Foto bersama Budi & Andin 3' },
      ],
      closingImage: '/images/gallery/berdua6.jpg',
      musicUrl: '/audio/romantic-pieces-1.mp3',
      venue: {
        name: 'Gedung Sasana Budaya',
        address: 'Jl. Cihampelas No. 68, Bandung',
        mapsUrl: venueMaps('Gedung Sasana Budaya Bandung'),
      },
      verse: {
        source: 'Q.S. Ar-Rum : 21',
        text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
      },
      events: [
        {
          title: 'Akad Nikah',
          date: 'Sabtu, 14 Februari 2027',
          time: '08.00 – 10.00 WIB',
          venue: 'Gedung Sasana Budaya',
          address: 'Bandung',
        },
        {
          title: 'Resepsi',
          date: 'Sabtu, 14 Februari 2027',
          time: '11.00 – 13.00 WIB',
          venue: 'Gedung Sasana Budaya',
          address: 'Bandung',
        },
      ],
      story: [
        { year: '2020', title: 'First Meet', text: 'Berawal dari satu meja di acara teman — obrolan ringan yang tak pernah benar-benar selesai.' },
        { year: '2022', title: 'A New Chapter', text: 'Dari saling menceritakan hari ke saling menemani hari, dengan restu kedua keluarga.' },
        { year: '2026', title: 'The Proposal', text: 'Budi melamar Andin di tempat pertama kali mereka bertemu.' },
        { year: '2027', title: 'The Wedding', text: 'Kini kami mengundang Anda menjadi saksi babak terindah dari perjalanan kami.' },
      ],
      gallery: [
        { src: '/images/gallery/berdua1.jpg', alt: 'Momen Budi & Andin 1' },
        { src: '/images/gallery/berdua2.jpg', alt: 'Momen Budi & Andin 2' },
        { src: '/images/gallery/berdua3.jpg', alt: 'Momen Budi & Andin 3' },
        { src: '/images/gallery/berdua4.jpg', alt: 'Momen Budi & Andin 4' },
        { src: '/images/gallery/berdua5.jpg', alt: 'Momen Budi & Andin 5' },
      ],
      gifts: [
        { bank: 'Bank BCA', number: '111 222 3333', name: 'Budi' },
        { bank: 'Bank Mandiri', number: '444 555 6666', name: 'Andin' },
      ],
      giftAddress: {
        name: 'Budi',
        phone: '0812-0000-2222',
        address: 'Jl. Cihampelas No. 68, Bandung',
      },
      wishes: [
        { name: 'Keluarga Slamet', message: 'Selamat menempuh hidup baru. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.' },
        { name: 'Teman-teman Budi & Andin', message: 'Bahagia selalu untuk kalian berdua! Sampai jumpa di hari bahagia.' },
      ],
      opening: [
        'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyempurnakan separuh agama kami dalam ikatan suci pernikahan.',
      ],
      closing: [
        'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu.',
        'Kami yang berbahagia,',
      ],
    },
  },

  // ── PORTOFOLIO Amalia (KATALOG SAJA, JANGAN dipakai ulang).
  // Data asli Amalia & Fajar. Undangan baru wajib memakai aurelia/florena,
  // jangan copy entry ini. Flag portfolioOnly ada di data/templates.ts.
  amalia: {
    template: 'amalia',
    data: {
      greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
      invitationLabel: 'Walimatul Ursy',
      couple: {
        person1: {
          name: 'Amalia Nur Afifah',
          shortName: 'Amalia',
          parents: 'Putri dari Bapak Drs. H. Sutono Istiarwan & Ibu Bekti Kristiani, S. P.',
        },
        person2: {
          name: 'Muh. Fajar Adnan Dhali',
          shortName: 'Fajar',
          parents: 'Putra dari Bapak H. Dalijan, S.Pd & Ibu Ninik Ratnawati',
        },
      },
      coverImage: '/images/templates/amalia/couple.webp',
      closingImage: '/images/templates/amalia/closing.webp',
      musicUrl: '/audio/amalia-kasih-putih.mp3',
      musicTracks: [
        { title: 'Kasih Putih', artist: 'Glenn Fredly', src: '/audio/amalia-kasih-putih.mp3' },
        { title: 'Yang Terbaik Bagimu', artist: 'Ada Band', src: '/audio/amalia-yang-terbaik-bagimu.mp3' },
      ],
      dateLabel: 'Sabtu, 4 Juli 2026',
      shortDateLabel: '04 . 07 . 2026',
      countdownTo: '2026-07-04T08:00:00+07:00',
      venue: {
        name: 'Rumah Makan Padang Saiyo Sapta Pesona',
        address: 'Jl. Purworejo - Kedunggong, Wates, Kec. Wates, Kabupaten Kulon Progo, Daerah Istimewa Yogyakarta',
        mapsUrl: venueMaps('Rumah Makan Saiyo Sapta Pesona Kulon Progo'),
      },
      events: [
        { title: 'Akad Nikah', date: 'Sabtu, 4 Juli 2026', time: '08.00 – 09.00 WIB', venue: 'Rumah Makan Padang Saiyo Sapta Pesona', address: 'Wates, Kulon Progo' },
        { title: 'Walimatul Ursy', date: 'Sabtu, 4 Juli 2026', time: '10.00 – 11.00 WIB', venue: 'Rumah Makan Padang Saiyo Sapta Pesona', address: 'Wates, Kulon Progo' },
      ],
      // Isi array ini jika undangan memerlukan bagian tambahan.
      story: [],
      gallery: [],
      gifts: [],
      wishes: [],
      opening: ['Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami.'],
      closing: ['Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai.'],
    },
  },

  // ── CONTOH undangan statis "budi-sinta" (URL: /budi-sinta).
  // Cara tambah undangan statis: copy block ini → ganti key + isi data.
  // Foto di bawah masih placeholder; ganti dengan foto asli pasangan di
  // public/invitations/budi-sinta/ (mis. cover.jpg, 1.jpg, 2.jpg, ...).
  'budi-sinta': {
    template: 'aurelia',
    data: {
      greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
      invitationLabel: 'The Wedding Of',
      couple: {
        person1: {
          name: 'Budi Santoso',
          parents: 'Putra pertama dari Bpk. Slamet & Ibu Darmi',
          photo: '/images/gallery/mempelaipria.jpg',
        },
        person2: {
          name: 'Sinta Ayu',
          parents: 'Putri kedua dari Bpk. Harto & Ibu Lestari',
          photo: '/images/gallery/mempelaiwanita.jpg',
        },
      },
      dateLabel: 'Sabtu, 20 Desember 2026',
      shortDateLabel: '20 . 12 . 2026',
      countdownTo: '2026-12-20T08:00:00+07:00',
      coverImage: '/images/gallery/berdua1.jpg',
      heroSlides: [
        { src: '/images/gallery/berdua2.jpg', alt: 'Foto bersama Budi & Sinta 1' },
        { src: '/images/gallery/berdua3.jpg', alt: 'Foto bersama Budi & Sinta 2' },
        { src: '/images/gallery/berdua4.jpg', alt: 'Foto bersama Budi & Sinta 3' },
      ],
      closingImage: '/images/gallery/berdua6.jpg',
      musicUrl: '/audio/romantic-pieces-1.mp3',
      venue: {
        name: 'Gedung ABC',
        address: 'Jl. Merdeka No. 45, Bandung',
        mapsUrl: venueMaps('Gedung ABC Bandung'),
      },
      verse: {
        source: 'Q.S. Ar-Rum : 21',
        text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
      },
      events: [
        {
          title: 'Akad Nikah',
          date: 'Sabtu, 20 Desember 2026',
          time: '08.00 – 10.00 WIB',
          venue: 'Gedung ABC',
          address: 'Bandung',
        },
        {
          title: 'Resepsi',
          date: 'Sabtu, 20 Desember 2026',
          time: '11.00 – 13.00 WIB',
          venue: 'Gedung ABC',
          address: 'Bandung',
        },
      ],
      story: [
        { year: '2020', title: 'First Meet', text: 'Bertemu di kampus — Budi kakak tingkat yang suka menolong, Sinta adik tingkat yang rajin bertanya.' },
        { year: '2022', title: 'A New Chapter', text: 'Setelah lulus, hubungan berlanjut ke komitmen yang lebih serius atas restu keluarga.' },
        { year: '2025', title: 'The Proposal', text: 'Budi melamar Sinta di hadapan kedua keluarga besar.' },
        { year: '2026', title: 'The Wedding', text: 'Kini kami mengundang Anda menjadi saksi babak terindah dari perjalanan kami.' },
      ],
      gallery: [
        { src: '/images/gallery/berdua1.jpg', alt: 'Momen Budi & Sinta 1' },
        { src: '/images/gallery/berdua2.jpg', alt: 'Momen Budi & Sinta 2' },
        { src: '/images/gallery/berdua3.jpg', alt: 'Momen Budi & Sinta 3' },
        { src: '/images/gallery/berdua4.jpg', alt: 'Momen Budi & Sinta 4' },
      ],
      gifts: [
        { bank: 'Bank BCA', number: '111 222 3333', name: 'Budi Santoso' },
        { bank: 'Bank Mandiri', number: '444 555 6666', name: 'Sinta Ayu' },
      ],
      giftAddress: {
        name: 'Budi Santoso',
        phone: '0812-0000-1111',
        address: 'Jl. Merdeka No. 45, Bandung',
      },
      wishes: [
        { name: 'Keluarga Slamet', message: 'Selamat menempuh hidup baru. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.' },
      ],
      opening: [
        'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyempurnakan separuh agama kami dalam ikatan suci pernikahan.',
      ],
      closing: [
        'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu.',
        'Kami yang berbahagia,',
      ],
    },
  },

  // ── DEMO Azure Garden (template premium botanical biru). URL: /azure-garden.
  // Demo katalog dengan pasangan contoh Aurora & Rendra — jangan diedit per undangan.
  'azure-garden': {
    template: 'azure-garden',
    data: {
      greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
      invitationLabel: 'The Wedding Of',
      couple: {
        person1: {
          name: 'Rendra Adhitama',
          shortName: 'Rendra',
          parents: '',
          fatherName: 'Bambang Adhitama',
          motherName: 'Sekar Ayu',
          instagram: '@rendraadhitama',
          photo: '/images/gallery/mempelaipria.jpg',
        },
        person2: {
          name: 'Aurora Kirana',
          shortName: 'Aurora',
          parents: '',
          fatherName: 'Wisnu Pradana',
          motherName: 'Ratna Kusuma',
          instagram: '@aurorakirana',
          photo: '/images/gallery/mempelaiwanita.jpg',
        },
      },
      dateLabel: 'Sabtu, 12 Juni 2027',
      shortDateLabel: '12 . 06 . 2027',
      countdownTo: '2027-06-12T08:00:00+07:00',
      coverImage: '/images/gallery/berdua1.jpg',
      heroSlides: [
        { src: '/images/gallery/berdua1.jpg', alt: 'Aurora & Rendra di taman' },
        { src: '/images/gallery/berdua3.jpg', alt: 'Potret kebersamaan Aurora & Rendra' },
      ],
      closingImage: '/images/gallery/berdua6.jpg',
      musicUrl: '/audio/romantic-pieces-1.mp3',
      venue: {
        name: 'The Azure Garden Estate',
        address: 'Jl. Raya Ciawi No. 18, Bogor, Jawa Barat',
        mapsUrl: venueMaps('The Azure Garden Estate Bogor'),
      },
      verse: {
        source: 'Q.S. Ar-Rum : 21',
        text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
      },
      events: [
        {
          title: 'Akad Nikah',
          date: '2027-06-12',
          time: '',
          startTime: '08:00',
          endTime: '10:00',
          venue: 'The Azure Garden Estate',
          address: 'Jl. Raya Ciawi No. 18, Bogor',
          mapsUrl: venueMaps('The Azure Garden Estate Bogor'),
        },
        {
          title: 'Resepsi',
          date: '2027-06-12',
          time: '',
          startTime: '11:00',
          endTime: '14:00',
          venue: 'The Azure Garden Estate',
          address: 'Jl. Raya Ciawi No. 18, Bogor',
          mapsUrl: venueMaps('The Azure Garden Estate Bogor'),
        },
      ],
      story: [
        { year: '2018', title: 'Kursi paling belakang', text: 'Sebuah kelas fotografi mempertemukan kami di kursi paling belakang — satu kamera, dua sudut pandang.', photo: '/images/gallery/berdua2.jpg' },
        { year: '2021', title: 'Musim hujan pertama', text: 'Perjalanan ke kebun raya saat hujan menjadi kebiasaan kecil yang selalu kami tunggu.', photo: '' },
        { year: '2025', title: 'Sebuah janji', text: 'Di antara bunga dan doa kedua keluarga, kami memilih berjalan ke arah yang sama.', photo: '/images/gallery/berdua4.jpg' },
      ],
      gallery: [
        { src: '/images/gallery/berdua1.jpg', alt: 'Aurora & Rendra di taman' },
        { src: '/images/gallery/berdua2.jpg', alt: 'Momen hangat Aurora & Rendra' },
        { src: '/images/gallery/berdua3.jpg', alt: 'Potret Aurora & Rendra' },
        { src: '/images/gallery/berdua4.jpg', alt: 'Kebersamaan Aurora & Rendra' },
        { src: '/images/gallery/berdua5.jpg', alt: 'Senyum Aurora & Rendra' },
        { src: '/images/gallery/berdua6.jpg', alt: 'Kenangan Aurora & Rendra' },
      ],
      videos: [],
      activeVideoIndex: 0,
      gifts: [
        { bank: 'Bank BCA', number: '321 654 9870', name: 'Aurora Kirana' },
        { bank: 'Bank Mandiri', number: '789 012 3456', name: 'Rendra Adhitama' },
      ],
      giftAddress: {
        name: 'Aurora & Rendra',
        phone: '0813-0000-1111',
        address: 'Jl. Raya Ciawi No. 18, Bogor, Jawa Barat',
      },
      wishes: [
        { name: 'Keluarga Pradana', message: 'Semoga rumah tangga kalian tumbuh seperti taman yang selalu dirawat — rindang, teduh, dan penuh syukur.' },
        { name: 'Sasha & Dimas', message: 'Selamat menempuh hidup baru, Aurora dan Rendra. Sampai jumpa di hari bahagia!' },
      ],
      opening: [
        'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyempurnakan separuh agama kami dalam ikatan suci pernikahan.',
      ],
      closing: [
        'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu.',
        'Kami yang berbahagia,',
      ],
    },
  },
}

// Varian Aria memakai konten demo Azure Garden yang sama — yang berbeda hanya
// layout komponennya. Dengan begitu data demo tidak perlu diduplikasi.
const azureGardenDemo = invitations['azure-garden']

if (azureGardenDemo) {
  invitations['azure-garden-aria'] = {
    template: 'azure-garden-aria',
    data: azureGardenDemo.data,
  }

  // Ciela: palet pink–biru, layout kanan-kiri, tanpa bunga. Data demo sama
  // dengan Azure Garden agar konten tidak diduplikasi.
  invitations['ciela'] = {
    template: 'ciela',
    data: azureGardenDemo.data,
  }
}

// ── DEMO katalog Vintage Jawa (URL demo: /vintage-jawa). Data fiktif.
invitations['vintage-jawa'] = {
  template: 'vintage-jawa',
  get data() {
    const base = invitations['yusuf-anggi']!.data
    return {
      ...base,
      couple: {
        person1: { ...base.couple.person1, name: 'Raden Bagas Pratama', shortName: 'Bagas' },
        person2: { ...base.couple.person2, name: 'Sekar Ayu Lestari', shortName: 'Sekar' },
      },
      heroImage: '/images/gallery/berdua3.jpg',
      verse: {
        source: 'Q.S. Ar-Rum : 21',
        text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
      },
      liveStream: { url: 'https://instagram.com', label: 'Tonton di Instagram' },
      gallery: base.gallery.map((item, index) => ({ src: item.src, alt: `Foto Bagas & Sekar ${index + 1}` })),
      gifts: [
        { bank: 'Bank BCA', number: '123 456 7890', name: 'Bagas' },
        { bank: 'Bank Mandiri', number: '098 765 4321', name: 'Sekar' },
      ],
      giftAddress: { name: 'Bagas & Sekar', phone: '0812-0000-0000', address: 'Jl. Diponegoro No. 21, Bandung, Jawa Barat' },
      wishes: [
        { name: 'Keluarga Wiryo', message: 'Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.' },
        { name: 'Sasha & Dimas', message: 'Selamat menempuh hidup baru, Bagas dan Sekar!' },
      ],
    }
  },
}

// ── DEMO katalog Velvet Cinema (URL demo: /sinema). Data fiktif, video sementara.
invitations['sinema'] = {
  template: 'sinema',
  get data() {
    const base = invitations['yusuf-anggi']!.data
    return {
      ...base,
      couple: {
        person1: { ...base.couple.person2, name: 'Nadia Putri Maharani', shortName: 'Nadia' },
        person2: { ...base.couple.person1, name: 'Arga Wicaksono', shortName: 'Arga' },
      },
      backgroundVideo: '/videos/sinema-demo.mp4',
      heroImage: '/images/gallery/berdua1.jpg',
      liveStream: { url: 'https://instagram.com', label: 'Tonton di Instagram' },
      gallery: base.gallery.map((item, index) => ({ src: item.src, alt: `Foto Nadia & Arga ${index + 1}` })),
      gifts: [
        { bank: 'Bank BCA', number: '123 456 7890', name: 'Nadia' },
        { bank: 'Bank Mandiri', number: '098 765 4321', name: 'Arga' },
      ],
      giftAddress: { name: 'Nadia & Arga', phone: '0812-0000-0000', address: 'Jl. Diponegoro No. 21, Bandung, Jawa Barat' },
      wishes: [
        { name: 'Keluarga Hadi', message: 'Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.' },
        { name: 'Rani & Bimo', message: 'Selamat menempuh hidup baru, Nadia dan Arga!' },
      ],
    }
  },
}

// ── DEMO katalog Amber Vow (URL demo: /amber-vow). Data fiktif.
invitations['amber-vow'] = {
  template: 'amber-vow',
  get data() {
    const base = invitations['yusuf-anggi']!.data
    return {
      ...base,
      couple: {
        person1: { ...base.couple.person1, name: 'Damar Prasetyo', shortName: 'Damar' },
        person2: { ...base.couple.person2, name: 'Laras Widyaningrum', shortName: 'Laras' },
      },
      gallery: base.gallery.map((item, index) => ({ src: item.src, alt: `Foto Damar & Laras ${index + 1}` })),
      gifts: [{ bank: 'Bank BCA', number: '123 456 7890', name: 'Damar' }],
      giftAddress: { name: 'Damar & Laras', phone: '0812-0000-0000', address: 'Jl. Diponegoro No. 21, Bandung, Jawa Barat' },
      wishes: [{ name: 'Keluarga Besar', message: 'Selamat menempuh hidup baru, Damar dan Laras!' }],
    }
  },
}

// ── DEMO katalog Yusuf & Anggi (URL demo: /yusuf-anggi).
// Layout split kiri-kanan seperti Azure Garden Aria; tema visual menyusul.
// Data fiktif dengan aset dummy /images/gallery.
invitations['yusuf-anggi'] = {
  template: 'yusuf-anggi',
  data: {
    greeting: 'Assalamu’alaikum warahmatullahi wabarakatuh',
    invitationLabel: 'The Wedding Of',
    couple: {
      person1: {
        name: 'Yusuf',
        shortName: 'Yusuf',
        parents: 'Putra pertama dari Bpk. Ahmad Fauzi & Ibu Siti Aminah',
        photo: '/images/gallery/mempelaipria.jpg',
      },
      person2: {
        name: 'Anggi',
        shortName: 'Anggi',
        parents: 'Putri kedua dari Bpk. Hasan Basri & Ibu Nur Aisyah',
        photo: '/images/gallery/mempelaiwanita.jpg',
      },
    },
    dateLabel: 'Sabtu, 24 Juli 2027',
    shortDateLabel: '24 . 07 . 2027',
    countdownTo: '2027-07-24T08:00:00+07:00',
    coverImage: '/images/gallery/berdua1.jpg',
    heroSlides: [
      { src: '/images/gallery/berdua1.jpg', alt: 'Yusuf & Anggi di taman' },
      { src: '/images/gallery/berdua3.jpg', alt: 'Potret kebersamaan Yusuf & Anggi' },
    ],
    closingImage: '/images/gallery/berdua6.jpg',
    musicUrl: '/audio/romantic-pieces-1.mp3',
    venue: {
      name: 'Graha Asri',
      address: 'Jl. Diponegoro No. 21, Bandung, Jawa Barat',
      mapsUrl: venueMaps('Graha Asri Bandung'),
    },
    verse: {
      source: 'Q.S. Ar-Rum : 21',
      text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
    },
    events: [
      {
        title: 'Akad Nikah',
        date: '2027-07-24',
        time: '',
        startTime: '08:00',
        endTime: '10:00',
        venue: 'Graha Asri',
        address: 'Jl. Diponegoro No. 21, Bandung',
        mapsUrl: venueMaps('Graha Asri Bandung'),
      },
      {
        title: 'Resepsi',
        date: '2027-07-24',
        time: '',
        startTime: '11:00',
        endTime: '14:00',
        venue: 'Graha Asri',
        address: 'Jl. Diponegoro No. 21, Bandung',
        mapsUrl: venueMaps('Graha Asri Bandung'),
      },
    ],
    story: [
      { year: '2019', title: 'Kursi paling belakang', text: 'Sebuah kelas fotografi mempertemukan kami di kursi paling belakang — satu kamera, dua sudut pandang.', photo: '/images/gallery/berdua2.jpg' },
      { year: '2022', title: 'Musim hujan pertama', text: 'Perjalanan ke kebun raya saat hujan menjadi kebiasaan kecil yang selalu kami tunggu.', photo: '' },
      { year: '2026', title: 'Sebuah janji', text: 'Di antara bunga dan doa kedua keluarga, kami memilih berjalan ke arah yang sama.', photo: '/images/gallery/berdua4.jpg' },
    ],
    gallery: [
      { src: '/images/gallery/berdua1.jpg', alt: 'Yusuf & Anggi di taman' },
      { src: '/images/gallery/berdua2.jpg', alt: 'Momen hangat Yusuf & Anggi' },
      { src: '/images/gallery/berdua3.jpg', alt: 'Potret Yusuf & Anggi' },
      { src: '/images/gallery/berdua4.jpg', alt: 'Kebersamaan Yusuf & Anggi' },
      { src: '/images/gallery/berdua5.jpg', alt: 'Senyum Yusuf & Anggi' },
      { src: '/images/gallery/berdua6.jpg', alt: 'Kenangan Yusuf & Anggi' },
    ],
    videos: [],
    activeVideoIndex: 0,
    gifts: [
      { bank: 'Bank BCA', number: '123 456 7890', name: 'Yusuf' },
      { bank: 'Bank Mandiri', number: '098 765 4321', name: 'Anggi' },
    ],
    giftAddress: {
      name: 'Yusuf & Anggi',
      phone: '0812-0000-0000',
      address: 'Jl. Diponegoro No. 21, Bandung, Jawa Barat',
    },
    wishes: [
      { name: 'Keluarga Fauzi', message: 'Semoga rumah tangga kalian tumbuh seperti taman yang selalu dirawat — rindang, teduh, dan penuh syukur.' },
      { name: 'Sasha & Dimas', message: 'Selamat menempuh hidup baru, Yusuf dan Anggi. Sampai jumpa di hari bahagia!' },
    ],
    opening: [
      'Dengan memohon rahmat dan ridha Allah SWT, kami bermaksud menyempurnakan separuh agama kami dalam ikatan suci pernikahan.',
    ],
    closing: [
      'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir untuk memberikan doa restu.',
      'Kami yang berbahagia,',
    ],
  },
}

// ── DEMO katalog Noir Gold (URL demo: /noir-gold).
// Data fiktif bernuansa walimatul ursy (akad + resepsi di kediaman mempelai
// wanita) agar demo punya karakter sendiri, bukan meminjam data Azure Garden.
// Semua foto memakai aset dummy /images/gallery.
invitations['noir-gold'] = {
  template: 'noir-gold',
  data: {
    greeting: 'Assalamu’alaikum Warahmatullahi Wabarakatuh',
    invitationLabel: 'Walimatul Ursy',
    couple: {
      person1: {
        name: 'Bima Arya Saputra',
        shortName: 'Bima',
        parents: 'Putra kedua dari Bpk. Hendra Saputra & Ibu Ratna Wulandari — Jl. Melati No. 12, Desa Sukamaju, Kec. Ciawi, Kab. Bogor',
        photo: '/images/gallery/mempelaipria.jpg',
      },
      person2: {
        name: 'Nadia Ayu Lestari',
        shortName: 'Nadia',
        parents: 'Putri pertama dari Bpk. Agus Setiawan & Ibu Siti Rahayu — Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor',
        photo: '/images/gallery/mempelaiwanita.jpg',
      },
    },
    coverImage: '/images/gallery/berdua1.jpg',
    heroSlides: [
      { src: '/images/gallery/berdua1.jpg', alt: 'Foto bersama Bima & Nadia 1' },
      { src: '/images/gallery/berdua3.jpg', alt: 'Foto bersama Bima & Nadia 2' },
      { src: '/images/gallery/berdua4.jpg', alt: 'Foto bersama Bima & Nadia 3' },
      { src: '/images/gallery/berdua5.jpg', alt: 'Foto bersama Bima & Nadia 4' },
    ],
    closingImage: '/images/gallery/berdua6.jpg',
    musicUrl: '/audio/romantic-pieces-1.mp3',
    dateLabel: 'Sabtu, 19 Juni 2027',
    shortDateLabel: '19 . 06 . 2027',
    countdownTo: '2027-06-19T08:00:00+07:00',
    venue: {
      name: 'Kediaman Mempelai Wanita',
      address: 'Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat',
      mapsUrl: venueMaps('Desa Sukamaju Ciawi Bogor'),
    },
    verse: {
      source: 'Q.S. Ar-Rum : 21',
      text: 'Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sungguh, pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.',
    },
    events: [
      {
        title: 'Akad Nikah',
        date: 'Sabtu, 19 Juni 2027',
        time: '08.00 WIB – Selesai',
        venue: 'Kediaman Mempelai Wanita',
        address: 'Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat',
      },
      {
        title: 'Resepsi',
        date: 'Sabtu, 19 Juni 2027',
        time: '11.00 WIB – Selesai',
        venue: 'Kediaman Mempelai Wanita',
        address: 'Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat',
      },
    ],
    story: [
      {
        year: '2019',
        title: 'Pertemuan pertama',
        text: 'Sebuah acara keluarga mempertemukan kami di meja paling ujung — dua orang yang awalnya hanya bertukar sapaan singkat.',
        photo: '/images/gallery/berdua2.jpg',
      },
      {
        year: '2022',
        title: 'Mulai berjalan bersama',
        text: 'Dari obrolan panjang selepas maghrib hingga perjalanan kecil di akhir pekan, kami belajar saling menemani.',
        photo: '',
      },
      {
        year: '2026',
        title: 'Sebuah janji',
        text: 'Di hadapan kedua keluarga, kami memilih melangkah bersama dan menyempurnakan niat dalam ikatan yang halal.',
        photo: '/images/gallery/berdua4.jpg',
      },
    ],
    gallery: [
      { src: '/images/gallery/berdua1.jpg', alt: 'Momen Bima & Nadia 1' },
      { src: '/images/gallery/berdua2.jpg', alt: 'Momen Bima & Nadia 2' },
      { src: '/images/gallery/berdua3.jpg', alt: 'Momen Bima & Nadia 3' },
      { src: '/images/gallery/berdua4.jpg', alt: 'Momen Bima & Nadia 4' },
      { src: '/images/gallery/berdua5.jpg', alt: 'Momen Bima & Nadia 5' },
      { src: '/images/gallery/berdua6.jpg', alt: 'Momen Bima & Nadia 6' },
    ],
    // Nomor rekening fiktif — hanya untuk demo katalog.
    gifts: [
      { bank: 'Bank BCA', number: '123 456 7890', name: 'Nadia Ayu Lestari' },
      { bank: 'Bank Mandiri', number: '098 765 4321', name: 'Bima Arya Saputra' },
    ],
    wishes: [
      { name: 'Keluarga Pratama', message: 'Barakallahu lakuma wa baraka alaikuma wa jama’a bainakuma fii khair. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah.' },
      { name: 'Dinda & Fajar', message: 'Selamat menempuh hidup baru, Bima dan Nadia. Sampai jumpa di hari bahagia!' },
    ],
    giftAddress: {
      name: 'Bima & Nadia',
      phone: '0812-0000-0000',
      address: 'Jl. Melati No. 12, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat',
    },
    opening: [
      'Dengan penuh rasa syukur kehadirat Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir pada acara walimatul ursy putra-putri kami.',
    ],
    closing: [
      'Merupakan suatu kehormatan dan kebahagiaan bagi kami, apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai. Atas kehadiran serta doa restu Bapak/Ibu/Saudara/i, kami ucapkan terima kasih.',
      'Wassalamu’alaikum Wr. Wb.',
      'Hormat kami yang berbahagia,',
      'Keluarga Besar Bpk. Agus Setiawan & Ibu Siti Rahayu',
      'Keluarga Besar Bpk. Hendra Saputra & Ibu Ratna Wulandari',
      'Turut mengundang: Segenap keluarga besar.',
    ],
  },
}

// ── DEMO katalog /harum-ganny (data fiktif). Jangan diedit per undangan.
invitations['harum-ganny'] = {
  template: 'harum-ganny',
  data: {
    greeting: "Assalamu’alaikum warahmatullahi wabarakatuh",
    invitationLabel: "The Wedding Of",
    couple: {
      person1: {
        name: "Nadia Ayu",
        shortName: "Nadia",
        gender: "wanita",
        parents: "Putri Pertama dari Bapak Hendra & Ibu Ratna",
        photo: "/images/gallery/mempelaiwanita.jpg"
      },
      person2: {
        name: "Bima Arya",
        shortName: "Bima",
        gender: "pria",
        parents: "Putra Terakhir dari Bapak Agus & Ibu Siti",
        photo: "/images/gallery/mempelaipria.jpg"
      }
    },
    dateLabel: "Sabtu, 19 Juni 2027",
    shortDateLabel: "19 . 06 . 2027",
    countdownTo: "2027-06-19T08:00:00+07:00",
    coverImage: "/images/gallery/berdua1.jpg",
    closingImage: "/images/gallery/berdua6.jpg",
    heroImage: "/images/gallery/berdua5.jpg",
    heroSlides: [
      {
        src: "/images/gallery/berdua2.jpg",
        alt: "Foto pasangan"
      },
      {
        src: "/images/gallery/berdua3.jpg",
        alt: "Foto pasangan"
      },
      {
        src: "/images/gallery/berdua4.jpg",
        alt: "Foto pasangan"
      },
      {
        src: "/images/gallery/berdua1.jpg",
        alt: "Foto pasangan"
      }
    ],
    musicUrl: "/audio/harum-ganny.mp3",
    venue: {
      name: "Kediaman Mempelai Wanita",
      address: "Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat",
      mapsUrl: "https://maps.google.com/?q=Ciawi+Bogor"
    },
    events: [
      {
        title: "Akad Nikah",
        date: "Sabtu, 19 Juni 2027",
        time: "08.00 – 09.00 WIB",
        venue: "Kediaman Mempelai Wanita",
        address: "Ciawi, Bogor"
      },
      {
        title: "Resepsi",
        date: "Sabtu, 19 Juni 2027",
        time: "10.00 – 11.00 WIB",
        venue: "Kediaman Mempelai Wanita",
        address: "Ciawi, Bogor"
      }
    ],
    story: [],
    gallery: [
      {
        src: "/images/gallery/berdua1.jpg",
        alt: "Momen Nadia & Bima 1"
      },
      {
        src: "/images/gallery/berdua2.jpg",
        alt: "Momen Nadia & Bima 2"
      },
      {
        src: "/images/gallery/berdua3.jpg",
        alt: "Momen Nadia & Bima 3"
      },
      {
        src: "/images/gallery/berdua4.jpg",
        alt: "Momen Nadia & Bima 4"
      },
      {
        src: "/images/gallery/berdua5.jpg",
        alt: "Momen Nadia & Bima 5"
      },
      {
        src: "/images/gallery/berdua6.jpg",
        alt: "Momen Nadia & Bima 6"
      }
    ],
    gifts: [
      {
        bank: "Bank BRI",
        number: "0000 0000 0000 000",
        name: "Nadia Ayu"
      }
    ],
    giftAddress: {
      name: "Nadia Ayu",
      phone: "0812-0000-0000",
      address: "Jl. Kenanga No. 8, Ciawi, Bogor"
    },
    verse: {
      source: "Q.S. Ar-Rum : 21",
      text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang."
    },
    wishes: [
      {
        name: "Keluarga Pratama",
        message: "Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah."
      }
    ],
    opening: [
      "Teriring rasa syukur dan mengharap ridho Allah SWT, dengan segala kerendahan hati kami bermaksud mengundang Bapak/Ibu/Sahabat untuk hadir pada acara pernikahan kami."
    ],
    closing: [
      "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai."
    ]
  },
}

// ── DEMO katalog /rio-lukma (data fiktif). Jangan diedit per undangan.
invitations['rio-lukma'] = {
  template: 'rio-lukma',
  data: {
    greeting: "Assalamu’alaikum warahmatullahi wabarakatuh",
    invitationLabel: "The Wedding Of",
    couple: {
      person1: {
        name: "Bima Arya",
        shortName: "Bima",
        gender: "pria",
        parents: "Putra Pertama dari Bapak Agus & Ibu Siti",
        photo: "/images/gallery/mempelaipria.jpg"
      },
      person2: {
        name: "Nadia Ayu",
        shortName: "Nadia",
        gender: "wanita",
        parents: "Putri Ketiga dari Bapak Hendra & Ibu Ratna",
        photo: "/images/gallery/mempelaiwanita.jpg"
      }
    },
    dateLabel: "Sabtu, 19 Juni 2027",
    shortDateLabel: "19 . 06 . 2027",
    countdownTo: "2027-06-19T08:00:00+07:00",
    coverImage: "/images/gallery/berdua1.jpg",
    closingImage: "/images/gallery/berdua6.jpg",
    musicUrl: "/audio/amalia-kasih-putih.mp3",
    venue: {
      name: "Kediaman Mempelai Wanita",
      address: "Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat",
      mapsUrl: "https://maps.google.com/?q=Ciawi+Bogor"
    },
    events: [
      {
        title: "Akad Nikah",
        date: "Sabtu, 19 Juni 2027",
        time: "08.00 – 09.00 WIB",
        venue: "Kediaman Mempelai Wanita",
        address: "Ciawi, Bogor"
      },
      {
        title: "Resepsi",
        date: "Sabtu, 19 Juni 2027",
        time: "10.00 – 11.00 WIB",
        venue: "Kediaman Mempelai Wanita",
        address: "Ciawi, Bogor"
      }
    ],
    story: [
      {
        year: "2026",
        title: "Cerita kami",
        text: "Pertemuan sederhana yang tak pernah kami rencanakan menjadi awal dari cerita yang panjang. Kini, kami siap memulai babak baru bersama-sama dan selamanya."
      }
    ],
    gallery: [],
    gifts: [
      {
        bank: "Bank BRI",
        number: "0000 0000 0000 000",
        name: "Nadia Ayu"
      }
    ],
    giftAddress: {
      name: "Nadia Ayu",
      phone: "0812-0000-0000",
      address: "Jl. Kenanga No. 8, Ciawi, Bogor"
    },
    verse: {
      source: "Q.S. Ar-Rum : 21",
      text: "Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang."
    },
    wishes: [
      {
        name: "Keluarga Pratama",
        message: "Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah."
      }
    ],
    opening: [
      "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan acara pernikahan putra-putri kami:"
    ],
    closing: [
      "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Anda berkenan hadir dan memberikan doa restunya untuk pernikahan kami."
    ]
  },
}

// ── DEMO katalog /amalia-fajar (data fiktif). Jangan diedit per undangan.
invitations['amalia-fajar'] = {
  template: 'amalia-fajar',
  data: {
    greeting: "Assalamu’alaikum warahmatullahi wabarakatuh",
    invitationLabel: "The Wedding Of",
    couple: {
      person1: {
        name: "Nadia Ayu Lestari",
        shortName: "Nadia",
        gender: "wanita",
        parents: "Putri dari Bapak Hendra & Ibu Ratna",
        photo: "/images/gallery/mempelaiwanita.jpg"
      },
      person2: {
        name: "Bima Arya Saputra",
        shortName: "Bima",
        gender: "pria",
        parents: "Putra dari Bapak Agus & Ibu Siti",
        photo: "/images/gallery/mempelaipria.jpg"
      }
    },
    dateLabel: "Sabtu, 19 Juni 2027",
    shortDateLabel: "19 . 06 . 2027",
    countdownTo: "2027-06-19T08:00:00+07:00",
    coverImage: "/images/templates/amalia/couple.webp",
    closingImage: "/images/templates/amalia/closing.webp",
    musicUrl: "/audio/amalia-kasih-putih.mp3",
    musicTracks: [
      {
        title: "Kasih Putih",
        artist: "Glenn Fredly",
        src: "/audio/amalia-kasih-putih.mp3"
      },
      {
        title: "Yang Terbaik Bagimu",
        artist: "Ada Band",
        src: "/audio/amalia-yang-terbaik-bagimu.mp3"
      }
    ],
    venue: {
      name: "Kediaman Mempelai Wanita",
      address: "Jl. Kenanga No. 8, Desa Sukamaju, Kec. Ciawi, Kab. Bogor, Jawa Barat",
      mapsUrl: "https://maps.google.com/?q=Ciawi+Bogor"
    },
    events: [
      {
        title: "Akad Nikah",
        date: "Sabtu, 19 Juni 2027",
        time: "08.00 – 09.00 WIB",
        venue: "Kediaman Mempelai Wanita",
        address: "Ciawi, Bogor"
      },
      {
        title: "Walimatul Ursy",
        date: "Sabtu, 19 Juni 2027",
        time: "10.00 – 11.00 WIB",
        venue: "Kediaman Mempelai Wanita",
        address: "Ciawi, Bogor"
      }
    ],
    story: [],
    gallery: [],
    gifts: [],
    wishes: [
      {
        name: "Keluarga Pratama",
        message: "Barakallahu lakuma wa baraka alaikuma. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah."
      }
    ],
    opening: [
      "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami."
    ],
    closing: [
      "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai."
    ]
  },
}

export function getInvitation(slug: string): StaticInvitation | undefined {
  return invitations[slug]
}
