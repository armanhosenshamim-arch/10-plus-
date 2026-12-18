import { QuestionItem } from '../types/game';

/**
 * Offline bilingual question bank (Bengali + English clues).
 * Covers strictly the five allowed categories: places, animals, food, objects, people.
 */
export const QUESTION_BANK: QuestionItem[] = [
  {
    "id": "place-coxs-bazar",
    "category": "places",
    "badge": "🏖️",
    "secretAnswer": "Cox's Bazar",
    "clues": {
      "bn": [
        "এখানে পৃথিবীর দীর্ঘতম প্রাকৃতিক সমুদ্রসৈকত অবস্থিত।",
        "জায়গাটি বাংলাদেশের চট্টগ্রাম বিভাগে সমুদ্রের পাড়ে।",
        "ছুটিতে সবাই এখানে সূর্যাস্ত ও ঢেউ দেখতে যায়।"
      ],
      "en": [
        "Home to the longest natural unbroken sea beach in the world.",
        "Located along the Bay of Bengal in southeastern Bangladesh.",
        "A popular holiday coast famous for sunset walks and ocean waves."
      ]
    }
  },
  {
    "id": "place-sundarbans",
    "category": "places",
    "badge": "🌿",
    "secretAnswer": "Sundarbans",
    "clues": {
      "bn": [
        "এটি পৃথিবীর সবচেয়ে বড় ম্যানগ্রোভ বন।",
        "এখানে নোনা পানির নদী আর সুন্দরী গাছের জঙ্গল রয়েছে।",
        "রয়্যাল বেঙ্গল টাইগারের প্রধান আবাসস্থল এটি।"
      ],
      "en": [
        "The largest mangrove forest in the world.",
        "Filled with tidal waterways and Sundari trees.",
        "Famous natural home of the Royal Bengal Tiger."
      ]
    }
  },
  {
    "id": "place-eiffel-tower",
    "category": "places",
    "badge": "🗼",
    "secretAnswer": "Paris",
    "clues": {
      "bn": [
        "এই শহরে বিখ্যাত লোহার তৈরি আইফেল টাওয়ার রয়েছে।",
        "শহরটি ইউরোপের ফ্রান্স দেশের রাজধানী।",
        "একে অনেকেই আলোর শহর ও শিল্পকলার কেন্দ্র বলে ডাকে।"
      ],
      "en": [
        "Famous for a tall iron lattice tower overlooking the city.",
        "Capital city of France located along the Seine River.",
        "Known globally as the City of Light and art museums."
      ]
    }
  },
  {
    "id": "place-tokyo",
    "category": "places",
    "badge": "🏯",
    "secretAnswer": "Tokyo",
    "clues": {
      "bn": [
        "এটি জাপানের রাজধানী ও সবচেয়ে ব্যস্ত আধুনিক শহর।",
        "এখানে বুলেট ট্রেন, নিওন লাইট আর চেরি ফুলের পার্ক দেখা যায়।",
        "সুশি ও অ্যানিমে সংস্কৃতির জন্য শহরটি বিশ্বজুড়ে পরিচিত।"
      ],
      "en": [
        "The bustling capital city of Japan.",
        "Famous for high-speed bullet trains, neon districts, and cherry blossoms.",
        "Renowned worldwide for sushi spots and anime culture."
      ]
    }
  },
  {
    "id": "place-sajek",
    "category": "places",
    "badge": "⛰️",
    "secretAnswer": "Sajek Valley",
    "clues": {
      "bn": [
        "বাংলাদেশের রাঙামাটি জেলার উঁচু পাহাড়ি ভ্রমণ স্থান।",
        "সকালে এখানে হাত বাড়ালেই সাদা মেঘ ছোঁয়া যায়।",
        "কাঠের কটেজ ও পাহাড়ি সূর্যোদয়ের জন্য এটি অত্যন্ত জনপ্রিয়।"
      ],
      "en": [
        "A scenic hill valley located in the Chittagong Hill Tracts of Bangladesh.",
        "Morning clouds drift right past wooden hilltop cottages.",
        "Famous for misty sunrises above lush green peaks."
      ]
    }
  },
  {
    "id": "place-cairo",
    "category": "places",
    "badge": "🐪",
    "secretAnswer": "Egypt",
    "clues": {
      "bn": [
        "প্রাচীন পিরামিড ও স্ফিংসের জন্য এই দেশ বিখ্যাত।",
        "নীল নদ এই দেশের মাঝ দিয়ে বয়ে গেছে।",
        "ফারাওদের প্রাচীন সভ্যতার গল্প এখান থেকেই এসেছে।"
      ],
      "en": [
        "Famous for ancient stone pyramids and the Great Sphinx.",
        "The Nile River flows straight through this historic country.",
        "Home to the ancient civilization of the Pharaohs."
      ]
    }
  },
  {
    "id": "animal-tiger",
    "category": "animals",
    "badge": "🐯",
    "secretAnswer": "Royal Bengal Tiger",
    "clues": {
      "bn": [
        "গায়ে কমলা ও কালো ডোরাকাটা দাগ থাকে।",
        "এটি বাংলাদেশের জাতীয় পশু।",
        "সুন্দরবনের গহীন জঙ্গলে এই শিকারি প্রাণী বাস করে।"
      ],
      "en": [
        "Known for bold orange fur marked with dark black stripes.",
        "Recognized as the national animal of Bangladesh.",
        "A powerful big cat living deep inside the Sundarbans."
      ]
    }
  },
  {
    "id": "animal-elephant",
    "category": "animals",
    "badge": "🐘",
    "secretAnswer": "Elephant",
    "clues": {
      "bn": [
        "স্থলভাগের সবচেয়ে বড় স্তন্যপায়ী প্রাণী এটি।",
        "এর একটি লম্বা শুঁড় এবং বড় বড় কান আছে।",
        "শুঁড় দিয়ে পানি ছিটাতে আর গাছের ডাল ভাঙতে পারে।"
      ],
      "en": [
        "The largest land mammal walking on Earth.",
        "Has a long flexible trunk and wide flapping ears.",
        "Uses its trunk to drink water and lift heavy branches."
      ]
    }
  },
  {
    "id": "animal-dolphin",
    "category": "animals",
    "badge": "🐬",
    "secretAnswer": "Dolphin",
    "clues": {
      "bn": [
        "সাগর বা বড় নদীতে থাকা অত্যন্ত বুদ্ধিমান একটি প্রাণী।",
        "এটি মাছ নয়, বরং পানিতে থাকা স্তন্যপায়ী প্রাণী।",
        "প্রায়ই পানির ওপর লাফিয়ে ওঠে এবং মানুষের সাথে বন্ধুত্বপূর্ণ।"
      ],
      "en": [
        "A highly intelligent creature living in oceans and large rivers.",
        "Not a fish, even though it swims underwater all day.",
        "Often leaps playfully above the waves in groups."
      ]
    }
  },
  {
    "id": "animal-penguin",
    "category": "animals",
    "badge": "🐧",
    "secretAnswer": "Penguin",
    "clues": {
      "bn": [
        "এটি একটি পাখি, কিন্তু আকাশে উড়তে পারে না।",
        "সাদা-কালো রঙের শরীর নিয়ে বরফের দেশে থাকে।",
        "পানিতে সাঁতার কাটায় দারুণ দক্ষ এবং হেলেদুলে হাঁটে।"
      ],
      "en": [
        "A bird with wings that cannot fly in the sky.",
        "Wears a natural black-and-white coat in icy regions.",
        "Waddles on snow and swims effortlessly underwater."
      ]
    }
  },
  {
    "id": "animal-peacock",
    "category": "animals",
    "badge": "🦚",
    "secretAnswer": "Peacock",
    "clues": {
      "bn": [
        "বর্ষাকালে মেঘ দেখলে এটি রঙিন পেখম মেলে নাচে।",
        "এর নীল-সবুজ পালকে চোখের মতো নকশা থাকে।",
        "সবচেয়ে সুন্দর লেজওয়ালা পাখিগুলোর একটি।"
      ],
      "en": [
        "Spreads out a huge fan of colorful tail feathers to show off.",
        "Its bright blue-and-green plumage has eye-like patterns.",
        "Famous for dancing when monsoon rain clouds arrive."
      ]
    }
  },
  {
    "id": "animal-camel",
    "category": "animals",
    "badge": "🐫",
    "secretAnswer": "Camel",
    "clues": {
      "bn": [
        "মরুভূমির জাহাজ নামে পরিচিত একটি প্রাণী।",
        "এর পিঠে উঁচু কুঁজ থাকে এবং দীর্ঘদিন পানি ছাড়া চলতে পারে।",
        "বালির ওপর দিয়ে সহজেই ভারী বোঝা টেনে নিয়ে যায়।"
      ],
      "en": [
        "Often nicknamed the ship of the desert.",
        "Stores fat in a hump on its back and handles extreme heat.",
        "Walks steadily across hot sand dunes with wide hooves."
      ]
    }
  },
  {
    "id": "food-biryani",
    "category": "food",
    "badge": "🍛",
    "secretAnswer": "Kacchi Biryani",
    "clues": {
      "bn": [
        "বাসমতী চাল, মসলা আর খাসির মাংস দিয়ে তৈরি জনপ্রিয় খাবার।",
        "বিয়েবাড়ি বা উৎসবের দাওয়াতে সবার প্রথম পছন্দ এটি।",
        "হাঁড়ির ঢাকনা আটা দিয়ে আটকে দমে রান্না করা হয়।"
      ],
      "en": [
        "Fragrant layered rice dish cooked with tender spiced mutton and potatoes.",
        "A centerpiece favorite at South Asian weddings and celebrations.",
        "Slow-cooked sealed inside a heavy pot to lock in aroma."
      ]
    }
  },
  {
    "id": "food-hilsa",
    "category": "food",
    "badge": "🐟",
    "secretAnswer": "Ilish Mach",
    "clues": {
      "bn": [
        "এটি বাংলাদেশের জাতীয় মাছ ও পহেলা বৈশাখের ঐতিহ্য।",
        "সর্ষে দিয়ে ভাপা বা ভাজা হলে গন্ধে ঘর ভরে যায়।",
        "স্বাদে অসাধারণ হলেও এতে অনেক সূক্ষ্ম কাঁটা থাকে।"
      ],
      "en": [
        "The national fish of Bangladesh, especially loved during monsoon.",
        "Often steamed with mustard paste or fried golden in mustard oil.",
        "Prized for its rich flavor despite having many tiny bones."
      ]
    }
  },
  {
    "id": "food-fuchka",
    "category": "food",
    "badge": "🥙",
    "secretAnswer": "Fuchka",
    "clues": {
      "bn": [
        "মচমচে গোল পুরির ভেতর আলু, ডাল ও মসলা ভরে খাওয়া হয়।",
        "সঙ্গে টক-ঝাল তেঁতুলের পানি ছাড়া জমে না।",
        "বিকেলের আড্ডায় রাস্তার ধারের সবচেয়ে জনপ্রিয় স্ট্রিট ফুড।"
      ],
      "en": [
        "Crispy hollow shells stuffed with spiced potatoes and chickpeas.",
        "Served alongside tangy tamarind water for dipping.",
        "A beloved evening street snack shared among friends."
      ]
    }
  },
  {
    "id": "food-pizza",
    "category": "food",
    "badge": "🍕",
    "secretAnswer": "Pizza",
    "clues": {
      "bn": [
        "গোল রুটির ওপর টমেটো সস, গলানো চিজ ও টপিংস দিয়ে বেক করা হয়।",
        "ইতালি থেকে আসা খাবারটি এখন বিশ্বজুড়ে জনপ্রিয়।",
        "সাধারণত ত্রিভুজাকার স্লাইসে কেটে বক্সে ডেলিভারি করা হয়।"
      ],
      "en": [
        "Baked flat dough topped with tomato sauce and melted mozzarella cheese.",
        "Originated in Naples, Italy and eaten worldwide.",
        "Usually sliced into triangles and delivered in a square cardboard box."
      ]
    }
  },
  {
    "id": "food-mango",
    "category": "food",
    "badge": "🥭",
    "secretAnswer": "Mango",
    "clues": {
      "bn": [
        "গ্রীষ্মকালে পাওয়া যায় এবং একে ফলের রাজা বলা হয়।",
        "কাঁচা অবস্থায় টক ভর্তা আর পাকলে রসালো মিষ্টি হয়।",
        "রাজশাহী ও চাঁপাইনবাবগঞ্জ এই ফলের জন্য বিখ্যাত।"
      ],
      "en": [
        "A golden tropical fruit widely called the king of fruits.",
        "Tart and crunchy when green, sweet and juicy when ripe.",
        "Rajshahi and Chapainawabganj are famous for growing sweet varieties."
      ]
    }
  },
  {
    "id": "food-rasmalai",
    "category": "food",
    "badge": "🍮",
    "secretAnswer": "Rasmalai",
    "clues": {
      "bn": [
        "ঘন দুধের মালাইয়ে ভেজানো নরম ছানার মিষ্টি।",
        "কুমিল্লার নাম শুনলেই এই মিষ্টির কথা সবার আগে মনে পড়ে।",
        "ওপরে পেস্তাবাদাম ও জাফরান কুচি দিয়ে ঠান্ডা পরিবেশন করা হয়।"
      ],
      "en": [
        "Soft cheese dumplings soaked in chilled thickened sweet milk.",
        "Cumilla is especially famous for making this dessert.",
        "Often garnished with crushed pistachios and saffron."
      ]
    }
  },
  {
    "id": "object-smartphone",
    "category": "objects",
    "badge": "📱",
    "secretAnswer": "Smartphone",
    "clues": {
      "bn": [
        "পকেটে থাকা ছোট যন্ত্রটি দিয়ে কথা বলা, ছবি তোলা ও গেম খেলা যায়।",
        "এর পুরো সামনের অংশে টাচস্ক্রিন ডিসপ্লে রয়েছে।",
        "সকালে ঘুম থেকে উঠেই আমরা এটিতে নোটিফিকেশন দেখি।"
      ],
      "en": [
        "A pocket device used for calls, photos, messaging, and games.",
        "Controlled mainly through a flat glass touchscreen.",
        "Requires daily battery charging and runs mobile apps."
      ]
    }
  },
  {
    "id": "object-umbrella",
    "category": "objects",
    "badge": "☂️",
    "secretAnswer": "Umbrella",
    "clues": {
      "bn": [
        "রোদ ও বৃষ্টি থেকে মাথা বাঁচাতে এটি খোলা হয়।",
        "কাজ শেষ হলে ভাঁজ করে ব্যাগের ভেতর রাখা যায়।",
        "বর্ষাকালে বাসা থেকে বের হওয়ার সময় সবচেয়ে বেশি দরকার হয়।"
      ],
      "en": [
        "Opened overhead to shield you from rain or harsh sunlight.",
        "Folds neatly down into a compact stick when indoors.",
        "Essential to carry during monsoon showers."
      ]
    }
  },
  {
    "id": "object-glasses",
    "category": "objects",
    "badge": "👓",
    "secretAnswer": "Eyeglasses",
    "clues": {
      "bn": [
        "নাকের ওপর এবং দুই কানের পেছনে বসিয়ে পরা হয়।",
        "দূরের বা কাছের লেখা স্পষ্ট দেখতে এটি সাহায্য করে।",
        "এতে ফ্রেমের ভেতর দুটি কাঁচ বা লেন্স লাগানো থাকে।"
      ],
      "en": [
        "Rests on the bridge of your nose and hooks behind your ears.",
        "Helps sharpen blurry vision for reading or seeing far away.",
        "Made from two clear lenses held inside a frame."
      ]
    }
  },
  {
    "id": "object-headphone",
    "category": "objects",
    "badge": "🎧",
    "secretAnswer": "Headphones",
    "clues": {
      "bn": [
        "কানের ওপর পরলে বাইরের শব্দ কমে যায় আর গান শোনা যায়।",
        "ব্লুটুথ বা তারের মাধ্যমে ফোনের সাথে যুক্ত থাকে।",
        "গেমার ও সংগীতপ্রেমীরা এটি নিয়মিত ব্যবহার করেন।"
      ],
      "en": [
        "Worn over the ears so only you can hear music or audio.",
        "Connects to phones and laptops via Bluetooth or a cable.",
        "Popular among commuters, gamers, and music fans."
      ]
    }
  },
  {
    "id": "object-wristwatch",
    "category": "objects",
    "badge": "⌚",
    "secretAnswer": "Wristwatch",
    "clues": {
      "bn": [
        "হাতের কব্জিতে বেল্ট বা চেইন দিয়ে বাঁধা থাকে।",
        "কাঁটা বা ডিজিটাল সংখ্যার মাধ্যমে সময় দেখায়।",
        "ফ্যাশন ও সময়ানুবর্তিতার জন্য অনেকেই এটি পরেন।"
      ],
      "en": [
        "Strapped snugly around the wrist all day.",
        "Shows hours and minutes with moving hands or digital digits.",
        "Checked quickly whenever you want to know the time."
      ]
    }
  },
  {
    "id": "object-rickshaw",
    "category": "objects",
    "badge": "🚲",
    "secretAnswer": "Rickshaw",
    "clues": {
      "bn": [
        "তিন চাকার যান, সামনে চালক প্যাডেল ঘুরিয়ে চালান।",
        "ঢাকার রাস্তায় রঙিন নকশা ও টুংটাং বেলের জন্য পরিচিত।",
        "পেছনে হুড তুলে দুইজন যাত্রী আরামে বসতে পারেন।"
      ],
      "en": [
        "A three-wheeled passenger vehicle pedaled from the front.",
        "Famous in Dhaka for hand-painted colorful panels and ringing bells.",
        "Has a folding canopy hood to shade two passengers in the back."
      ]
    }
  },
  {
    "id": "person-astronaut",
    "category": "people",
    "badge": "🧑‍🚀",
    "secretAnswer": "Astronaut",
    "clues": {
      "bn": [
        "বিশেষ স্যুট ও হেলমেট পরে রকেটে করে মহাকাশে যান।",
        "পৃথিবীর বাইরে শূন্য মাধ্যাকর্ষণে ভেসে কাজ করেন।",
        "চাঁদ বা স্পেস স্টেশনে বৈজ্ঞানিক পরীক্ষা চালান।"
      ],
      "en": [
        "Wears a pressurized suit and helmet to travel aboard a rocket.",
        "Floats in zero gravity while working outside Earth.",
        "Conducts science experiments on space stations or the Moon."
      ]
    }
  },
  {
    "id": "person-doctor",
    "category": "people",
    "badge": "🩺",
    "secretAnswer": "Doctor",
    "clues": {
      "bn": [
        "গলায় স্টেথোস্কোপ ঝুলিয়ে রোগীদের পরীক্ষা করেন।",
        "অসুস্থ হলে আমরা তাঁর কাছ থেকে প্রেসক্রিপশন ও চিকিৎসা নিই।",
        "হাসপাতাল বা চেম্বারে সাদা অ্যাপ্রোন পরে থাকেন।"
      ],
      "en": [
        "Uses a stethoscope to listen to your heartbeat and breathing.",
        "Prescribes medicine and treatment when someone falls sick.",
        "Often wears a white coat in hospitals or clinics."
      ]
    }
  },
  {
    "id": "person-chef",
    "category": "people",
    "badge": "🧑‍🍳",
    "secretAnswer": "Chef",
    "clues": {
      "bn": [
        "রেস্তোরাঁর রান্নাঘরের প্রধান রাঁধুনি তিনি।",
        "মাথায় উঁচু সাদা টুপি পরে সুস্বাদু খাবার তৈরি করেন।",
        "নতুন রেসিপি আর মসলার সঠিক মিশ্রণে রান্না করেন।"
      ],
      "en": [
        "Leads the kitchen inside a busy restaurant or hotel.",
        "Traditionally wears an apron and tall white hat.",
        "Creates delicious dishes and balances flavors expertly."
      ]
    }
  },
  {
    "id": "person-photographer",
    "category": "people",
    "badge": "📸",
    "secretAnswer": "Photographer",
    "clues": {
      "bn": [
        "বড় লেন্সওয়ালা ক্যামেরা নিয়ে মুহূর্তগুলো ফ্রেমবন্দি করেন।",
        "বিয়ের অনুষ্ঠান, প্রকৃতি বা পোর্ট্রেট ছবি তোলেন।",
        "আলো ও অ্যাঙ্গেল ঠিক রেখে পারফেক্ট শট নেন।"
      ],
      "en": [
        "Carries a camera with lenses to capture memorable moments.",
        "Works at weddings, outdoor shoots, and news events.",
        "Focuses carefully on lighting, framing, and timing."
      ]
    }
  },
  {
    "id": "person-teacher",
    "category": "people",
    "badge": "👩‍🏫",
    "secretAnswer": "Teacher",
    "clues": {
      "bn": [
        "স্কুল বা কলেজে শিক্ষার্থীদের নতুন বিষয় শেখান।",
        "বোর্ডে লিখে বুঝিয়ে দেন এবং পরীক্ষার খাতা দেখেন।",
        "জ্ঞান ও অনুপ্রেরণা দিয়ে মানুষ গড়ার কারিগর।"
      ],
      "en": [
        "Explains lessons to students inside a classroom.",
        "Writes on the board, assigns homework, and grades tests.",
        "Guides young learners every school day."
      ]
    }
  },
  {
    "id": "person-pilot",
    "category": "people",
    "badge": "✈️",
    "secretAnswer": "Pilot",
    "clues": {
      "bn": [
        "উড়োজাহাজের ককপিটে বসে আকাশপথে বিমান চালান।",
        "রানওয়ে থেকে টেকঅফ ও নিরাপদ ল্যান্ডিং করান।",
        "হাজারো যাত্রীকে এক দেশ থেকে আরেক দেশে পৌঁছে দেন।"
      ],
      "en": [
        "Sits in the cockpit controls of an airplane.",
        "Handles takeoffs and smooth landings on airport runways.",
        "Flies passengers safely across skies and oceans."
      ]
    }
  }
];
