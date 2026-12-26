// High-yield MPPSC State Services Examination (SSE) track + minimal top-ranker book list

export const MPPSC_PAPERS = [
  ['GS 1 (MP)', 'MPPSC GS Paper I', 'History, Culture & Geography with Madhya Pradesh Special'],
  ['GS 2 (MP)', 'MPPSC GS Paper II', 'Constitution, Governance, Polity, Economics & Sociology of MP'],
  ['GS 3 (MP)', 'MPPSC GS Paper III', 'Science, Technology, Environment & Health'],
  ['GS 4 (MP)', 'MPPSC GS Paper IV', 'Philosophy, Psychology, Public Administration & Ethics'],
  ['Hindi & Essay', 'Hindi & Essay Papers', 'General Hindi (200 marks) & Essay Writing (100 marks)']
];

export const MPPSC_CHAPTERS = [
  {
    id: 'mppsc:gs1:mp-history-culture',
    paperCode: 'GS 1 (MP)',
    subject: 'Madhya Pradesh History & Culture',
    unit: '1. MP History, Dynasties & Heritage',
    title: 'History, Dynasties & Heritage of Madhya Pradesh',
    subtitle: 'Bhimbetka to Holkars & Scindias — Paramaras, Chandelas, Gondwana & 1857 heroes of MP',
    eraTag: 'Prehistory – 1947',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways (MPPSC High-Yield)',
        body: [
          'Prehistoric anchor: Bhimbetka (Raisen, UNESCO 2003), Adamgarh (Narmadapuram), Hathnora (Narmada human fossil skull — Homo erectus).',
          'Paramaras of Malwa (Dhar/Ujjain): Raja Bhoj (1010–1055 CE) built Bhojtal lake, Bhojeshwar Temple & Bhojshala centre of Sanskrit learning.',
          'Chandelas of Jejakabhukti: Khajuraho Temples (UNESCO 1986 — Kandariya Mahadeva by Vidyadhara).',
          'Gondwana Dynasty: Rani Durgavati defended Garha-Mandla bravely against Akbar’s general Asaf Khan (1564).',
          'Maratha Confederacy in MP: Holkars (Indore — Ahilyabai Holkar rebuilt Kashi Vishwanath & Maheshwar ghats) & Scindias (Gwalior).'
        ]
      },
      {
        block_type: 'comparison',
        title: 'Key Dynasties & Contributions in Madhya Pradesh',
        body: {
          headers: ['Dynasty', 'Capital / Region', 'Iconic Ruler', 'Cultural / Exam Marker'],
          rows: [
            ['Maurya / Shunga', 'Vidisha / Ujjayini', 'Ashoka (Governor of Avanti)', 'Sanchi Stupa (UNESCO 1989), Heliodorus Pillar (Besnagar)'],
            ['Paramara', 'Dhar / Ujjain', 'Raja Bhoj', 'Samarangana Sutradhara, Bhojtal, Sanskrit patronage'],
            ['Chandela', 'Khajuraho / Mahoba', 'Dhanga, Vidyadhara', 'Nagara temples (Kandariya Mahadeva, Lakshmana)'],
            ['Gond (Garha-Mandla)', 'Mandla / Jabalpur', 'Rani Durgavati', 'Tribal sovereignty, stepwells & forts'],
            ['Holkar', 'Indore / Maheshwar', 'Ahilyabai Holkar', 'Maheshwari sarees, Ahilyeshwar temple, welfare rule']
          ]
        }
      },
      {
        block_type: 'prelims',
        title: 'MPPSC Prelims Pointers',
        body: [
          '1857 heroes of MP: Tantya Bhil (“Indian Robin Hood”), Rani Avantibai (Ramgarh), Shankar Shah & Raghunath Shah (Jabalpur).',
          'Khajuraho (1986), Sanchi (1989), and Bhimbetka (2003) are the three UNESCO World Heritage Sites in Madhya Pradesh.',
          'Jhanda Satyagraha (1923) began at Jabalpur; Charan Paduka massacre (1931) in Chhatarpur is called the “Jallianwala Bagh of MP”.'
        ]
      }
    ]
  },
  {
    id: 'mppsc:gs1:mp-geography',
    paperCode: 'GS 1 (MP)',
    subject: 'Madhya Pradesh Geography',
    unit: '1. Physiography, Rivers & Forests',
    title: 'Physiography, Rivers, Forests & National Parks of MP',
    subtitle: 'Heart of India: Narmada rift valley, Vindhya–Satpura, Tiger State & 11 National Parks',
    eraTag: 'MP Special',
    subjectOrder: 20,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'MP is landlocked (“Heart of India”), bordering 5 states: UP, Chhattisgarh, Maharashtra, Gujarat, and Rajasthan.',
          'Highest peak: Dhupgarh (1,350 m) in Mahadeo Hills (Satpura Range, Pachmarhi).',
          'West-flowing rift rivers: Narmada (origin Amarkantak, 1,312 km; Dhuandhar Falls) & Tapi (origin Multai, Betul).',
          'India’s “Tiger State” & “Cheetah State”: Kuno National Park (Sheopur — African cheetah reintroduction), Kanha, Bandhavgarh, Pench, Satpura, Panna, Sanjay, Madhav, Van Vihar, Fossil & Dinosaur.'
        ]
      },
      {
        block_type: 'prelims',
        title: 'MPPSC Prelims Pointers',
        body: [
          'Tropic of Cancer passes through 14 districts of Madhya Pradesh (Ujjain, Bhopal, Vidisha, Jabalpur, Sagar, etc.).',
          'MP holds the largest recorded forest area among Indian states (ISFR) and major diamond reserves (Panna — Majhgawan mine).',
          'Major dams: Indira Sagar & Omkareshwar (Narmada), Gandhi Sagar (Chambal), Bargi (Narmada).'
        ]
      }
    ]
  },
  {
    id: 'mppsc:gs2:mp-polity-tribes',
    paperCode: 'GS 2 (MP)',
    subject: 'MP Polity & Tribal Economy',
    unit: '1. Tribes, Governance & Schemes',
    title: 'Tribal Communities, PESA & State Governance in MP',
    subtitle: 'Bhil, Gond, Baiga, Sahariya, Bharia PVTGs & flagship state welfare architecture',
    eraTag: 'GS II Core',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'MP has the largest Scheduled Tribe population in India (~21.1% of state pop, Census 2011).',
          'Three Particularly Vulnerable Tribal Groups (PVTGs): Baiga (Balaghat/Mandla), Sahariya (Sheopur/Gwalior), and Bharia (Patalkot, Chhindwara).',
          'Bhil is the largest tribe in MP (Pithora painting, Bhagoria festival); Gond is the second largest.',
          'MP implemented PESA Rules (2022) across 89 tribal development blocks, strengthening Gram Sabha rights over minor forest produce & local disputes.'
        ]
      },
      {
        block_type: 'mains',
        title: 'MPPSC Mains Practice Question',
        body: [
          'Evaluate the significance of PESA Rules (2022) in empowering Scheduled Tribes and protecting forest-based livelihoods in Madhya Pradesh. (10 marks)'
        ]
      }
    ]
  },
  {
    id: 'mppsc:gs3:mp-st-env',
    paperCode: 'GS 3 (MP)',
    subject: 'Science, Tech & Environment',
    unit: '1. Energy, Renewable & Environment',
    title: 'Clean Energy & Environment Missions of Madhya Pradesh',
    subtitle: 'Rewa Ultra Mega Solar, Omkareshwar Floating Solar & Ken–Betwa Link',
    eraTag: 'GS III Core',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Rewa Ultra Mega Solar (750 MW): Landmark grid-parity solar park supplying power to Delhi Metro.',
          'Omkareshwar Floating Solar (Narmada, Khandwa): One of India’s largest floating solar projects.',
          'Ken–Betwa River Interlinking: First flagship project under the National Perspective Plan — irrigates Bundelkhand while requiring ecological mitigation for Panna Tiger Reserve.'
        ]
      }
    ]
  },
  {
    id: 'mppsc:gs4:ethics',
    paperCode: 'GS 4 (MP)',
    subject: 'Ethics & Thinkers',
    unit: '1. Indian & Western Thinkers',
    title: 'Philosophers, Reformers & Public Ethics (MPPSC Paper IV)',
    subtitle: 'Buddha, Mahavira, Kautilya, Gandhi, Ambedkar, Ahilyabai Holkar & administrative integrity',
    eraTag: 'GS IV Core',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Ahilyabai Holkar exemplifies compassionate governance, trusteeship over public funds, justice without favour, and cultural revival.',
          'Core civil service virtues: Integrity, Empathy, Impartiality, Non-partisanship, Objectivity, and Dedication to Public Service.'
        ]
      }
    ]
  },
  {
    id: 'mppsc:hindi:paper5',
    paperCode: 'Hindi & Essay',
    subject: 'General Hindi & Essay',
    unit: '1. Paper V & VI Strategy',
    title: 'MPPSC General Hindi (200m) & Essay Writing (100m) Blueprint',
    subtitle: 'Sandhi, Samas, Alankar, administrative drafting, précis & high-scoring MP essay themes',
    eraTag: 'Qualifying + Merit',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Unlike UPSC, MPPSC Paper V (General Hindi, 200m) and Paper VI (Essay & Précis, 100m) COUNT directly toward final merit — top rankers score 140+/200 in Hindi!',
          'Focus areas: Sandhi, Samas, Upasarg/Pratyay, Vilom, Paryayvachi, Muhavare, Translation (English ↔ Hindi), and official letter drafting (Shaskiya Patra, Paripatra, Tippan).'
        ]
      }
    ]
  }
];

export const MPPSC_BOOKS = [
  ['MPPSC Core (Minimal Standard Set)', 'Puneet / Mahesh Barnwal MP Special|NCERT VI–XII History & Geography|M. Laxmikanth Indian Polity|Lucent / Ghatna Chakra PYQs|Vasudev Nandan Prasad (General Hindi)']
];
