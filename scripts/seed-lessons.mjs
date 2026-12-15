// Pelajaran tulisan tangan (bukan hasil generate) untuk "Dasar Bahasa Jepang" dan membaca JLPT N5.
// Format soal:
//  pilihan  : { type, prompt, promptJa?, audio?, correct, distractors[], explanation }
//  isian    : { type: "translation" | "fill_blank", prompt, promptJa?, accepted[], explanation }   (jawaban diketik)
//  pasangan : { type: "matching_pairs", prompt, pairs: [[kiri, kanan], ...], explanation }
//  susun    : { type: "word_arrangement", prompt, tokens[] (urutan BENAR), explanation }
// Catatan akurasi: semua kata/kalimat di sini bahasa Jepang dasar baku (N5). Tinjauan penutur asli tetap dianjurkan.

export const handwrittenLessons = [
  {
    chapter: "Salam & perkenalan",
    lessons: [
      {
        slug: "greetings",
        title: "Salam sehari-hari",
        summary: "Salam pagi, siang, malam, dan ucapan terima kasih.",
        objectives: ["Mengenali salam dasar", "Menggunakan salam yang tepat untuk waktu yang tepat"],
        exercises: [
          { type: "multiple_choice", prompt: "Apa arti salam ini?", promptJa: "おはようございます", correct: "Selamat pagi", distractors: ["Selamat malam", "Terima kasih", "Sampai jumpa"], explanation: "おはようございます dipakai di pagi hari (bentuk sopan). Dengan teman akrab: おはよう." },
          { type: "listening", prompt: "Dengarkan, lalu pilih artinya.", audio: "こんにちは", correct: "Selamat siang / halo", distractors: ["Selamat malam", "Maaf", "Terima kasih"], explanation: "こんにちは dipakai dari siang hingga sore." },
          { type: "matching_pairs", prompt: "Pasangkan salam dengan artinya.", pairs: [["ありがとう", "Terima kasih"], ["こんばんは", "Selamat malam"], ["さようなら", "Selamat tinggal"], ["おやすみなさい", "Selamat tidur"]], explanation: "おやすみなさい diucapkan sebelum tidur." },
          { type: "fill_blank", prompt: "Lengkapi: “Selamat pagi” (sopan).", promptJa: "___ ございます。", correct: "おはよう", distractors: ["こんにちは", "こんばんは", "さようなら"], explanation: "おはよう + ございます = おはようございます." },
          { type: "word_arrangement", prompt: "Susun kalimat: “Terima kasih banyak.”", tokens: ["ありがとう", "ございます"], explanation: "ありがとうございます adalah bentuk sopan dari ありがとう." },
          { type: "translation", prompt: "Tulis dalam kana atau romaji: “Selamat siang”.", accepted: ["こんにちは", "konnichiwa", "konnichiha"], explanation: "こんにちは dibaca “konnichiwa” (は dibaca wa di sini)." },
        ],
      },
      {
        slug: "self-introduction",
        title: "Memperkenalkan diri",
        summary: "はじめまして dan pola sederhana “Saya adalah …”.",
        objectives: ["Memperkenalkan nama dan pekerjaan", "Memahami pola X は Y です"],
        exercises: [
          { type: "multiple_choice", prompt: "Kapan kita mengucapkan ini?", promptJa: "はじめまして", correct: "Saat pertama kali bertemu seseorang", distractors: ["Saat berpisah", "Saat makan", "Saat tidur"], explanation: "はじめまして = “Senang berkenalan” saat pertemuan pertama." },
          { type: "fill_blank", prompt: "Lengkapi: “Saya pelajar.”", promptJa: "わたしは ___ です。", correct: "がくせい", distractors: ["ありがとう", "おはよう", "こんにちは"], explanation: "がくせい = pelajar/mahasiswa. Pola: わたしは (topik) + pekerjaan + です." },
          { type: "word_arrangement", prompt: "Susun kalimat: “Saya Tanaka.”", tokens: ["わたしは", "たなかです"], explanation: "Nama + です menutup kalimat dengan sopan." },
          { type: "translation", prompt: "Tulis dalam kana atau romaji: “Saya pelajar.”", accepted: ["わたしはがくせいです", "watashiwagakuseidesu", "watashihagakuseidesu"], explanation: "わたしは がくせいです — は dibaca “wa” sebagai partikel topik." },
          { type: "listening", prompt: "Dengarkan, lalu pilih artinya.", audio: "よろしくおねがいします", correct: "Mohon bantuannya / senang bekerja sama", distractors: ["Selamat tinggal", "Terima kasih banyak", "Selamat pagi"], explanation: "よろしくおねがいします dipakai di akhir perkenalan." },
          { type: "reading_comprehension", prompt: "Baca teks, lalu jawab: siapa yang berbicara dan apa statusnya?", promptJa: "はじめまして。わたしは さとうです。がくせいです。よろしくおねがいします。", correct: "Sato, pelajar", distractors: ["Sato, guru", "Tanaka, pelajar", "Tanaka, guru"], explanation: "さとうです = “Saya Sato”; がくせいです = “(saya) pelajar”." },
        ],
      },
    ],
  },
  {
    chapter: "Angka",
    lessons: [
      {
        slug: "numbers-1-10",
        title: "Angka 1–10",
        summary: "いち, に, さん … じゅう.",
        objectives: ["Menyebut angka 1 sampai 10", "Mengenali kanji 一 二 三"],
        exercises: [
          { type: "character_recognition", prompt: "Angka berapa kanji ini?", promptJa: "三", correct: "3", distractors: ["2", "4", "5"], explanation: "三 (さん) = 3; 一 (いち) = 1; 二 (に) = 2." },
          { type: "multiple_choice", prompt: "Angka berapa ini?", promptJa: "ろく", correct: "6", distractors: ["7", "8", "9"], explanation: "ろく = 6." },
          { type: "matching_pairs", prompt: "Pasangkan bacaan dengan angkanya.", pairs: [["いち", "1"], ["さん", "3"], ["ご", "5"], ["はち", "8"]], explanation: "いち 1, に 2, さん 3, よん/し 4, ご 5, ろく 6, なな/しち 7, はち 8, きゅう/く 9, じゅう 10." },
          { type: "fill_blank", prompt: "Lengkapi urutan: 1, 2, ___, 4.", promptJa: "いち、に、___、よん", correct: "さん", distractors: ["ご", "ろく", "きゅう"], explanation: "Urutannya いち、に、さん、よん." },
          { type: "listening", prompt: "Dengarkan, lalu pilih angkanya.", audio: "ろく", correct: "6", distractors: ["1", "4", "9"], explanation: "ろく = 6." },
          { type: "translation", prompt: "Tulis angka 5 dalam kana atau romaji.", accepted: ["ご", "go"], explanation: "5 = ご (go)." },
          { type: "translation", prompt: "Tulis angka 10 dalam kana atau romaji.", accepted: ["じゅう", "juu", "ju"], explanation: "10 = じゅう (juu)." },
        ],
      },
    ],
  },
  {
    chapter: "Waktu & tanggal",
    lessons: [
      {
        slug: "days-and-time",
        title: "Hari dan jam",
        summary: "Nama hari dalam seminggu dan menyebut jam.",
        objectives: ["Menyebut nama hari", "Menyebut jam sederhana"],
        exercises: [
          { type: "multiple_choice", prompt: "Hari apakah ini?", promptJa: "月曜日", correct: "Senin", distractors: ["Selasa", "Minggu", "Sabtu"], explanation: "月曜日 (げつようび) = Senin. 月 = bulan." },
          { type: "multiple_choice", prompt: "Hari apakah ini?", promptJa: "かようび", correct: "Selasa", distractors: ["Senin", "Rabu", "Kamis"], explanation: "かようび (火曜日) = Selasa. 火 = api." },
          { type: "matching_pairs", prompt: "Pasangkan hari dengan artinya.", pairs: [["にちようび", "Minggu"], ["すいようび", "Rabu"], ["きんようび", "Jumat"], ["どようび", "Sabtu"]], explanation: "日 matahari, 水 air, 金 emas, 土 tanah." },
          { type: "fill_blank", prompt: "Lengkapi: “Sekarang jam tiga.”", promptJa: "いま、___ じです。", correct: "さん", distractors: ["ろく", "はち", "じゅう"], explanation: "Jam tiga = さんじ (3時)." },
          { type: "word_arrangement", prompt: "Susun kalimat: “Sekarang jam tujuh.”", tokens: ["いま", "しちじ", "です"], explanation: "Jam tujuh = しちじ (7時)." },
          { type: "translation", prompt: "Tulis dalam kana atau romaji: “hari ini”.", accepted: ["きょう", "kyou", "kyo"], explanation: "きょう (今日) = hari ini; あした = besok; きのう = kemarin." },
        ],
      },
    ],
  },
  {
    chapter: "Ungkapan dasar",
    lessons: [
      {
        slug: "basic-expressions",
        title: "Ungkapan sehari-hari",
        summary: "Ucapan saat makan, meminta maaf, dan menjawab terima kasih.",
        objectives: ["Mengenali ungkapan sopan sehari-hari"],
        exercises: [
          { type: "multiple_choice", prompt: "Kapan ungkapan ini diucapkan?", promptJa: "いただきます", correct: "Sebelum makan", distractors: ["Setelah makan", "Saat berangkat", "Saat bertemu"], explanation: "いただきます diucapkan sebelum makan; ごちそうさまでした setelah makan." },
          { type: "multiple_choice", prompt: "Kapan ungkapan ini diucapkan?", promptJa: "ごちそうさまでした", correct: "Setelah makan", distractors: ["Sebelum makan", "Saat tidur", "Saat berkenalan"], explanation: "ごちそうさまでした = terima kasih atas hidangannya." },
          { type: "multiple_choice", prompt: "Jawaban yang tepat untuk “ありがとうございます” adalah…", correct: "どういたしまして", distractors: ["いただきます", "はじめまして", "おやすみなさい"], explanation: "どういたしまして = sama-sama." },
          { type: "listening", prompt: "Dengarkan, lalu pilih artinya.", audio: "すみません", correct: "Permisi / maaf", distractors: ["Selamat pagi", "Sama-sama", "Selamat makan"], explanation: "すみません dipakai untuk meminta maaf atau menarik perhatian orang." },
          { type: "translation", prompt: "Tulis dalam kana atau romaji: “sama-sama” (membalas terima kasih).", accepted: ["どういたしまして", "douitashimashite"], explanation: "どういたしまして — dou itashimashite." },
        ],
      },
    ],
  },
  {
    chapter: "JLPT N5 — Membaca",
    lessons: [
      {
        slug: "reading-basics",
        title: "Membaca: teks pendek",
        summary: "Tiga teks pendek tentang keluarga, belanja, dan akhir pekan.",
        objectives: ["Memahami teks N5 pendek", "Menemukan informasi spesifik dalam teks"],
        exercises: [
          { type: "reading_comprehension", prompt: "Berapa orang dalam keluarga penulis?", promptJa: "わたしの かぞくは よにんです。ちちと ははと あにと わたしです。", correct: "4 orang", distractors: ["3 orang", "5 orang", "2 orang"], explanation: "よにん = 4 orang: ayah (ちち), ibu (はは), kakak laki-laki (あに), dan penulis." },
          { type: "reading_comprehension", prompt: "Apa yang dibeli penulis?", promptJa: "きのう、ともだちと デパートへ いきました。くつを かいました。", correct: "Sepatu", distractors: ["Tas", "Buku", "Baju"], explanation: "くつを かいました = (saya) membeli sepatu." },
          { type: "reading_comprehension", prompt: "Apa yang akan dilakukan penulis besok?", promptJa: "あしたは にちようびです。わたしは うちで ほんを よみます。", correct: "Membaca buku di rumah", distractors: ["Pergi ke sekolah", "Berbelanja di toko", "Menonton film di bioskop"], explanation: "にちようび = hari Minggu; うちで ほんを よみます = membaca buku di rumah." },
        ],
      },
    ],
  },
];
