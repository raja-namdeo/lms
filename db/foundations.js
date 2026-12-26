// Missing foundational UPSC CSE chapters (Hybrid Chronological + Thematic syllabus)
// plus the complete RRB Station Master syllabus skeleton.
// Every Wikimedia Commons image uses verified Special:FilePath redirects with full attribution.

export const UPSC_FOUNDATION_CHAPTERS = [
  {
    id: 'upsc:gs1:art:0001-prehistoric',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '1. Prehistoric & Indus Valley',
    title: 'Prehistoric Period & Rock Art (Palaeolithic to Chalcolithic)',
    subtitle: 'Stone tool evolution, Bhimbetka cave paintings, and earliest farming communities',
    eraTag: '2.5M – 2000 BCE',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Indian prehistory spans Palaeolithic (Old Stone Age), Mesolithic (Middle), Neolithic (New), and Chalcolithic (Copper-Stone) phases before written Harappan seals.',
          'Bhimbetka Rock Shelters (Madhya Pradesh, UNESCO 2003, discovered by V. S. Wakankar in 1957) preserve India’s richest sequence of prehistoric paintings.',
          'Mesolithic art marks the peak of rock paintings — vibrant red ochre (haematite) and white mineral pigments depicting hunting, dancing, and communal life.',
          'Mehrgarh (Balochistan, c. 7000 BCE) provides the earliest South Asian evidence of settled farming, wheat/barley cultivation, and cotton.'
        ]
      },
      {
        block_type: 'image',
        title: 'Prehistoric Rock Painting at Bhimbetka',
        body: 'Silhouetted prehistoric rock paintings at Bhimbetka Rock Shelters (Raisen, Madhya Pradesh). Mineral ochre pigments bonded naturally to sandstone walls over millennia.',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Bhimbetka_rock_shelter_paintings.jpg?width=960',
          credit: 'Wikimedia Commons · File:Bhimbetka rock shelter paintings.jpg (UNESCO World Heritage Site)',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bhimbetka_rock_shelter_paintings.jpg',
          plate: 'Plate 1.1'
        }
      },
      {
        block_type: 'markdown',
        title: 'Overview & Historical Significance',
        body: `India’s cultural foundations do **not** begin abruptly with pottery or temples. They begin hundreds of thousands of years earlier in river valleys, rock shelters, and early Neolithic villages across the subcontinent.

### Core Phases of Prehistoric India
- **Lower Palaeolithic (c. 2M–100,000 BCE):** Heavy quartzite *hand-axes, cleavers, choppers* (**Soan Valley**, **Bori**, **Hunsgi**, **Pallavaram** — where Robert Bruce Foote found the first Indian palaeolith in 1863).
- **Middle Palaeolithic (c. 100,000–40,000 BCE):** Flake tools (*scrapers, borers, points*) made on jasper and chert (**Narmada, Tungabhadra, Nevasa**).
- **Upper Palaeolithic (c. 40,000–10,000 BCE):** Blade and burin tools; **earliest rock art** (huge green & dark-red linear figures of bison, elephants, rhinos at Bhimbetka).
- **Mesolithic (c. 10,000–4,000 BCE):** Transitional *microliths* (tiny sharp geometric blades), bow & arrow, early animal domestication (**Bagor** Rajasthan, **Adamgarh** MP — earliest herding!).
- **Neolithic (c. 7000–1000 BCE):** Polished ground stone axes, agriculture, wheel-turned pottery, permanent mud-brick villages (**Mehrgarh**, **Burzahom** Kashmir — pit dwellings & dog burials, **Chirand** Bihar — bone tools, **Daojali Hading** Assam).
- **Chalcolithic (c. 2000–700 BCE):** First use of **copper** alongside stone (**Ahar-Banas, Kayatha, Malwa, Jorwe** — Daimabad bronze chariot!).`
      },
      {
        block_type: 'comparison',
        title: 'Comparison: Prehistoric Eras at a Glance',
        body: {
          headers: ['Period', 'Tool Type', 'Subsistence & Shelter', 'Key Sites (Prelims)', 'Art / Pottery Signal'],
          rows: [
            ['Palaeolithic', 'Quartzite hand-axes, flakes, blades', 'Hunter-gatherers; caves & open riverbanks', 'Pallavaram, Soan, Hathnora (Narmada skull), Bhimbetka', 'Green/dark-red large animals'],
            ['Mesolithic', 'Microliths (1–5 cm blades)', 'Hunting, fishing & early herding', 'Bagor (RJ), Adamgarh (MP), Langhnaj (GJ), Sarai Nahar Rai', 'Peak Bhimbetka hunting & dance scenes'],
            ['Neolithic', 'Polished celts, bone tools', 'Farming (wheat, barley, rice); mud/pit houses', 'Mehrgarh, Burzahom, Gufkral, Koldihwa, Chirand, Hallur', 'Handmade coarse grey/cord-impressed ware'],
            ['Chalcolithic', 'Copper + stone blades', 'Village agriculture, trade, burials under floor', 'Ahar, Malwa, Jorwe, Inamgaon, Daimabad, Navdatoli', 'Black-and-Red Ware (BRW), painted motifs']
          ]
        }
      },
      {
        block_type: 'timeline',
        title: 'Chronology of Early Indian Prehistory',
        body: [
          { year: 'c. 2M BCE', title: 'Early Palaeolithic', detail: 'Earliest stone tools at Attirampakkam (TN) and Soan Valley.' },
          { year: 'c. 10,000 BCE', title: 'Mesolithic Boom', detail: 'Microliths spread; Bagor & Adamgarh show early animal domestication.' },
          { year: 'c. 7,000 BCE', title: 'Mehrgarh Farming', detail: 'Earliest village agriculture & wheat-barley storage in Balochistan.' },
          { year: 'c. 6,000–5,000 BCE', title: 'Rice at Lahuradewa / Koldihwa', detail: 'Early rice cultivation markers in the Ganga plain.' },
          { year: 'c. 2,000–1,000 BCE', title: 'Chalcolithic Cultures', detail: 'Ahar-Banas, Malwa, and Jorwe cultures flourish across Western & Central India.' }
        ]
      },
      {
        block_type: 'map',
        title: 'Interactive Map: Key Prehistoric & Early Farming Sites of India',
        meta: { mapType: 'ancient-sites' },
        body: 'Major Palaeolithic, Mesolithic, Neolithic, and Harappan sites plotted on a schematic outline of the Indian subcontinent.'
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'Burzahom (Jammu & Kashmir) is uniquely known for subterranean pit-dwellings and dogs buried alongside masters — NOT Indus Valley.',
          'Robert Bruce Foote discovered the first Palaeolithic tool in India (Pallavaram, Madras, 1863).',
          'Bhimbetka paintings show X-ray style animals, communal dancing, and hunting — NO domesticated horses in Palaeolithic layers.',
          'Daimabad (Maharashtra, Jorwe culture) yielded famous bronze sculptures: chariot, rhinoceros, elephant, and buffalo.'
        ]
      },
      {
        block_type: 'mains',
        title: 'Mains Practice Question',
        body: [
          '“Prehistoric rock paintings of India are not mere decorative doodles but vivid archives of ecological adaptation and social evolution.” Substantiate with reference to Bhimbetka and Mesolithic sites. (10 marks, 150 words)'
        ]
      },
      {
        block_type: 'glossary',
        title: 'Glossary & Key Terms',
        body: [
          { term: 'Microlith', def: 'Miniature stone blade/point (1–5 cm) hafted onto wood or bone spears — hallmark of the Mesolithic Age.' },
          { term: 'Petroglyph', def: 'Image carved, pecked, or engraved directly into a rock surface (distinct from painted pictographs).' },
          { term: 'Chalcolithic', def: 'Transitional Copper–Stone phase (chalkos = copper, lithos = stone) preceding Iron Age cultures.' },
          { term: 'Ochre', def: 'Natural iron-oxide earth pigment yielding red/yellow hues used in Bhimbetka cave murals.' }
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0002-ivc',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '1. Prehistoric & Indus Valley',
    title: 'Indus Valley Civilization: Town Planning, Art & Seals',
    subtitle: 'India’s First Urbanisation — urban engineering, bronze & stone sculpture, steatite seals, and trade',
    eraTag: 'c. 2600 – 1900 BCE',
    subjectOrder: 10,
    unitOrder: 10,
    orderIndex: 2,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'The Mature Harappan phase (c. 2600–1900 BCE) represents India’s First Urbanisation — stretching from Manda (J&K) to Daimabad (MH) and Sutkagendor (west) to Alamgirpur (east).',
          'Hallmarks: grid-iron streets at 90°, standardised burnt bricks (4:2:1 ratio), covered drainage with inspection manholes, and citadel + lower town planning (3-part at Dholavira!).',
          'Masterpiece art: Lost-wax Bronze “Dancing Girl”, steatite “Priest-King”, red sandstone male torso, Pashupati seal, and precise chert cubical weights.',
          'Script remains undeciphered (pictographic, boustrophedon — right to left then left to right). No definitive palaces, temples, or large standing armies found.'
        ]
      },
      {
        block_type: 'image',
        title: 'The Great Bath & Bronze Dancing Girl of Mohenjo-daro',
        body: 'The Great Bath of Mohenjo-daro (Sindh) — waterproofed with natural bitumen and surrounded by pillared verandahs — alongside the iconic lost-wax bronze statuette of the Dancing Girl (National Museum, New Delhi).',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Great_Bath_of_Mohenjo-daro.jpg?width=960',
          credit: 'Wikimedia Commons · File:Great Bath of Mohenjo-daro.jpg',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Great_Bath_of_Mohenjo-daro.jpg',
          plate: 'Plate 1.2'
        }
      },
      {
        block_type: 'markdown',
        title: 'Town Planning, Crafts & Decline',
        body: `### 1. Civic Architecture & Urban Engineering
- **Citadel & Lower Town:** Raised western citadel (public granaries, Great Bath, assembly halls) and eastern lower town (grid residences). *Exception:* **Dholavira (Gujarat, UNESCO 2021)** had **three divisions** (Citadel, Middle, Lower) plus remarkable rock-cut rainwater reservoirs!
- **Bricks & Drainage:** Uniform baked bricks (**4:2:1 ratio**); underground drains sloped gently with gypsum mortar and removable stone covers — unmatched in the contemporary ancient world.
- **Houses:** Courtyard-centred, private wells, bathing platforms, **zero windows facing main streets** for privacy and dust control.

### 2. Sculpture, Seals & Trade
- **Bronze Casting (*Cire Perdue* / Lost-Wax):** **Dancing Girl** (10.5 cm, tribhanga stance, bangles up left arm) from Mohenjo-daro; bronze bull & Daimabad chariot.
- **Stone Sculpture:** **Bearded Priest-King** (steatite, trefoil shawl, half-closed meditative eyes) and **Red Sandstone Male Torso** (Harappa).
- **Steatite Seals:** Square/rectangular stamps carrying unicorn, humped bull, elephant, rhino, tiger, and **Pashupati (Proto-Shiva)** motifs — used for merchant authentication and amulets.
- **Mesopotamian Trade:** IVC called **Meluhha** in Sumerian texts; exported lapis lazuli (Shortugai), carnelian beads (Chanhudaro/Lothal), cotton (*sindon*), timber, and ivory.

### 3. Major Harappan Sites Matrix
- **Harappa** (Ravi): 6 granaries in two rows, red sandstone torso, Coffin burial (*R-37*).
- **Mohenjo-daro** (Indus): Great Bath, Great Granary, Dancing Girl, Priest-King, Pashupati seal.
- **Lothal** (Bhogava, Gujarat): **Tidal brick dockyard**, bead-making factory, rice husk, fire altars.
- **Kalibangan** (Ghaggar, Rajasthan): **Ploughed field** (earliest!), 7 fire altars, camel bones, unbaked bricks in lower town.
- **Rakhigarhi** (Haryana): Largest IVC site in India; key DNA studies refuting mass Aryan-replacement theories.`
      },
      {
        block_type: 'comparison',
        title: 'IVC vs Contemporary Civilisations (Egypt & Mesopotamia)',
        body: {
          headers: ['Feature', 'Indus Valley (IVC)', 'Mesopotamia & Egypt'],
          rows: [
            ['Urban Planning', 'Strict grid pattern, covered street drains', 'Organic layout, sparse drainage'],
            ['Brick Standard', 'Uniform kiln-baked bricks (4:2:1)', 'Mostly sun-dried mud bricks / massive stone'],
            ['Monumental Focus', 'Civic infrastructure (baths, dockyard, reservoirs)', 'Tombs & temples (Pyramids, Ziggurats)'],
            ['Horse & Iron', 'NO widespread horse use; NO iron (Bronze Age)', 'Horses common in later Bronze Age']
          ]
        }
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'UPSC 2013/2017 trap: IVC people were NOT primarily horse-drawn chariot warriors, and did NOT know iron.',
          'Dholavira (Kachchh, Gujarat) was inscribed on the UNESCO World Heritage List in 2021 for its 3-tier urban layout and water-harvesting dams.',
          'Lothal’s dockyard, Kalibangan’s ploughed furrow, Banawali’s terracotta plough, and Chanhudaro’s lack of a citadel are classic matching items.'
        ]
      },
      {
        block_type: 'mains',
        title: 'Mains Practice Question',
        body: [
          '“The urban planning and culture of the Indus Valley Civilization provide valuable inputs for contemporary urban development.” Discuss. (10 marks — UPSC PYQ theme)'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0003-vedic',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '2. Vedic Age & Shramana Traditions',
    title: 'Vedic Age: Society, Religion & Literature',
    subtitle: 'Transition from pastoral Rigvedic tribes to agrarian Later Vedic janapadas and Upanishadic philosophy',
    eraTag: 'c. 1500 – 600 BCE',
    subjectOrder: 10,
    unitOrder: 20,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Early Vedic (1500–1000 BCE): Sapta Sindhu region, pastoral cattle economy, fluid occupation-based varna, active tribal assemblies (Sabha, Samiti, Vidatha), respected women scholars.',
          'Later Vedic (1000–600 BCE): Shift eastward to Ganga–Yamuna Doab with iron (“Shyama Ayas”); agrarian territorial rule, hereditary varna, gotra exogamy, elaborate costly yajnas.',
          'Four Vedas: Rigveda (hymns), Samaveda (melody — root of Indian music), Yajurveda (rituals), Atharvaveda (magic, medicine, daily life).',
          'Upanishads (Vedanta): Philosophical reaction against empty ritualism — advancing Atman, Brahman, Karma, Moksha, and Satyameva Jayate (Mundaka Upanishad).'
        ]
      },
      {
        block_type: 'comparison',
        title: 'Early Vedic vs Later Vedic India',
        body: {
          headers: ['Dimension', 'Early Vedic (1500–1000 BCE)', 'Later Vedic (1000–600 BCE)'],
          rows: [
            ['Geography', 'Sapta Sindhu (Punjab / Indus tributaries)', 'Kuru–Panchala (Ganga–Yamuna Doab)'],
            ['Economy', 'Pastoral (cattle = gavisthi); voluntary bali tax', 'Settled iron-plough agriculture; regular taxes'],
            ['Polity', 'Tribal chief (Rajan); Sabha, Samiti, Vidatha strong', 'Territorial kingship (Rajasuya, Ashvamedha); assemblies weaken'],
            ['Varna System', 'Flexible, occupation-based (Purusha Sukta late)', 'Rigid, birth-based hierarchy; untouchability begins'],
            ['Women’s Status', 'High: Gargi, Lopamudra, Apala; widow remarriage (niyoga)', 'Declined; barred from assemblies; child marriage appears'],
            ['Chief Deities', 'Indra, Agni, Varuna, Soma (nature personified)', 'Prajapati (Creator), Vishnu, Rudra (Shiva); complex yajnas']
          ]
        }
      },
      {
        block_type: 'markdown',
        title: 'Vedic Literature Tree',
        body: `### Shruti (“That Which Is Heard” — Revealed)
- **Samhitas:** *Rigveda* (1,028 hymns, 10 Mandalas; **Gayatri Mantra** in Mandala 3 by Vishwamitra; **Purusha Sukta** in Mandala 10), *Samaveda*, *Yajurveda*, *Atharvaveda*.
- **Brahmanas:** Prose commentaries explaining *yajna* rituals (e.g., *Shatapatha Brahmana* — earliest mention of eastern ploughing).
- **Aranyakas:** “Forest books” bridging rituals toward meditation.
- **Upanishads (108 traditional, 13 principal):** Philosophical climax — **Mundaka** (*Satyameva Jayate*), **Chandogya**, **Brihadaranyaka** (*Yajnavalkya–Gargi debate*), **Katha** (*Nachiketa & Yama*).

### Smriti (“That Which Is Remembered” — Composed)
- **Vedangas (6 limbs):** Shiksha (phonetics), Kalpa (ritual), Vyakarana (grammar — Panini), Nirukta (etymology), Chhanda (metrics), Jyotisha (astronomy).
- **Epics (*Itihasa*):** *Ramayana* (Valmiki) & *Mahabharata* (Vyasa, includes *Bhagavad Gita*), **Puranas** (18 major), **Dharmashastras**.`
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          '“Satyameva Jayate” is sourced from the Mundaka Upanishad — NOT Rigveda.',
          'Battle of Ten Kings (Dasharajna) on river Parushni (Ravi) is recorded in Mandala 7 of the Rigveda (Sudas of Bharata tribe won).',
          'UPSC 2023 Mains specifically asked which Vedic features persist in contemporary Indian society (cosmic order/Rta, sacred fire, philosophical pluralism vs reform of hierarchy).'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0004-buddhism',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '2. Vedic Age & Shramana Traditions',
    title: 'Buddhism: Teachings, Councils, Sects & Heritage',
    subtitle: 'Four Noble Truths, Eightfold Path, Hinayana–Mahayana–Vajrayana, and Buddhist art',
    eraTag: 'c. 6th c. BCE – 12th c. CE',
    subjectOrder: 10,
    unitOrder: 20,
    orderIndex: 2,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Siddhartha Gautama (born Lumbini c. 563 BCE, Sakya clan; Enlightenment at Bodh Gaya; First Sermon at Sarnath; Mahaparinirvana at Kushinagara) founded the Middle Path (Majjhima Patipada).',
          'Triratna: Buddha (teacher), Dhamma (teachings), Sangha (monastic order). Three core marks: Anicca (impermanence), Dukkha (suffering), Anatta (no eternal soul).',
          'Four Councils: Rajagriha (483 BCE), Vaishali (383 BCE), Pataliputra (250 BCE under Ashoka), Kashmir/Kundalavana (1st c. CE under Kanishka — Mahayana split!).',
          'Global soft power bridge linking India with Sri Lanka, Myanmar, Thailand, Tibet, China, Korea, and Japan.'
        ]
      },
      {
        block_type: 'image',
        title: 'The Great Stupa at Sanchi (UNESCO)',
        body: 'Commissioned originally by Emperor Ashoka in the 3rd century BCE and enlarged under the Shungas with four sculpted toranas (gateways) narrating Jataka tales without showing the Buddha in human form.',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/The_Great_Stupa_at_Sanchi.jpg?width=960',
          credit: 'Wikimedia Commons · File:The Great Stupa at Sanchi.jpg',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:The_Great_Stupa_at_Sanchi.jpg',
          plate: 'Plate 1.3'
        }
      },
      {
        block_type: 'comparison',
        title: 'Four Buddhist Councils & Major Sects',
        body: {
          headers: ['Council', 'Year & Place', 'Patron & President', 'Key Outcome'],
          rows: [
            ['1st', '483 BCE · Rajagriha (Sattapani cave)', 'Ajatashatru · Mahakassapa', 'Compiled Vinaya Pitaka (Upali) & Sutta Pitaka (Ananda)'],
            ['2nd', '383 BCE · Vaishali', 'Kalashoka · Sabakami', 'Split: Sthaviravadins (orthodox) vs Mahasanghikas (liberal)'],
            ['3rd', '250 BCE · Pataliputra', 'Ashoka · Moggaliputta Tissa', 'Compiled Abhidhamma Pitaka; sent missionaries abroad'],
            ['4th', '1st c. CE · Kundalavana (Kashmir)', 'Kanishka · Vasumitra & Ashvaghosha', 'Formal Hinayana vs Mahayana split; Sanskrit texts']
          ]
        }
      },
      {
        block_type: 'markdown',
        title: 'Core Doctrines & Sects',
        body: `### Four Noble Truths & Eightfold Path
1. **Dukkha:** The world is full of suffering.
2. **Samudaya:** Suffering arises from craving/desire (*tanha*).
3. **Nirodha:** Ending craving ends suffering (*Nirvana*).
4. **Magga:** Follow the **Noble Eightfold Path** (*Right View, Resolve, Speech, Action, Livelihood, Effort, Mindfulness, Concentration*).

### Major Sects Compared
- **Theravada / Hinayana (“Lesser Vehicle”):** Pali canon, historical Buddha as human guide, ideal = **Arhat** (individual liberation), Sri Lanka/SE Asia.
- **Mahayana (“Greater Vehicle”):** Sanskrit canon, idol worship, **Bodhisattva** ideal (delays own nirvana to save all beings — *Avalokiteshvara/Padmapani, Manjushri, Maitreya*), China/Japan/Korea.
- **Vajrayana (Tantric Buddhism):** 7th–8th c. CE, mantras, mandalas, mudras, monasteries like Vikramashila & Nalanda; Tibet & Himalayan belt.`
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'Five life symbols: Birth (Lotus & Bull), Renunciation/Mahabhinishkramana (Horse), Enlightenment (Bodhi Tree), First Sermon/Dhammachakkapavattana (Wheel), Parinirvana (Stupa).',
          'Maitreya is the “Future Buddha” — repeatedly tested in UPSC Prelims.',
          'Milindapanha records philosophical dialogue between Indo-Greek king Menander I and monk Nagasena.'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0005-mauryan',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '3. Mahajanapadas & Mauryan Empire',
    title: 'Mauryan Empire, Ashokan Edicts & Art',
    subtitle: 'First pan-Indian empire, polished sandstone pillars, rock-cut caves, and Dhamma diplomacy',
    eraTag: 'c. 322 – 185 BCE',
    subjectOrder: 10,
    unitOrder: 30,
    orderIndex: 20500,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Founded by Chandragupta Maurya (with Kautilya/Chanakya — Arthashastra) after overthrowing the Nandas; peaked under Ashoka (268–232 BCE).',
          'Ashokan Edicts (deciphered by James Prinsep in 1837!) are written mainly in Prakrit/Brahmi, plus Kharosthi (NW) and Greek/Aramaic (Afghanistan).',
          'Court Art: Monolithic Chunar-sandstone pillars with mirror polish (Sarnath Lion Capital — India’s National Emblem!), Stupas (Sanchi, Bharhut), Lomas Rishi cave (Barabar Hills).',
          'Popular Art: Yaksha/Yakshi stone sculptures (Didarganj Yakshi with iconic Mauryan polish) & NBPW pottery.'
        ]
      },
      {
        block_type: 'image',
        title: 'Lion Capital of Ashoka (Sarnath)',
        body: 'Four Asiatic lions standing back-to-back atop a bell-shaped lotus abacus featuring the elephant, horse, bull, and lion separated by Dharmachakras — adopted as India’s National Emblem on 26 January 1950.',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/The_Lion_capital_of_Ashoka.jpg?width=800',
          credit: 'Wikimedia Commons · File:The Lion capital of Ashoka.jpg',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:The_Lion_capital_of_Ashoka.jpg',
          plate: 'Plate 1.4'
        }
      },
      {
        block_type: 'markdown',
        title: 'Mauryan Architecture vs Achaemenid Persian Pillars',
        body: `- **Shaft:** Ashokan pillars are **monolithic** (carved from a single Chunar sandstone block); Persian pillars were **fluted and assembled in segments**.
- **Base:** Ashokan pillars rise directly out of the earth (no ornate base); Persian pillars stand on fluted bell-shaped bases.
- **Purpose:** Ashokan pillars stood *independently* outdoors broadcasting ethical **Dhamma**; Persian pillars supported grand palace roofs at Persepolis.
- **Barabar Caves (Bihar):** Oldest surviving rock-cut caves in India — donated by Ashoka to the **Ajivika** sect (**Lomas Rishi** cave displays curved chaitya arch imitating wooden beams).`
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'Only a few edicts explicitly name “Ashoka” (Maski, Gujarra, Nittur, Udegolam) — most call him Devanampiya Piyadassi.',
          'Major Rock Edict XIII documents remorse after the Kalinga War (261 BCE) and diplomatic Dhamma outreach to Hellenistic kings.',
          'Rummindei Pillar Edict (Lumbini) confirms Buddha’s birthplace and tax relief (bali dropped, bhaga lowered to 1/8).'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0006-gupta',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '4. Post-Mauryan & Classical Gupta Age',
    title: 'Gupta Golden Age: Sculptures, Ajanta, Literature & Science',
    subtitle: 'Sarnath Buddha, Ajanta tempera murals, Kalidasa, Aryabhata, and early Nagara temples',
    eraTag: 'c. 319 – 550 CE',
    subjectOrder: 10,
    unitOrder: 40,
    orderIndex: 20500,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Marked the transition from cave/stupa art to structural freestanding stone & brick temples (Dashavatara Deogarh, Bhitargaon brick temple).',
          'Sarnath School of Sculpture achieved classical serenity: cream Chunar sandstone, transparent clinging drapery, downward meditative gaze, ornate halo.',
          'Ajanta Cave murals (Cave 1 Padmapani, Cave 16 Dying Princess) reached supreme lyrical expression using mineral pigments on mud-plaster.',
          'Scientific apex: Aryabhata (Aryabhatiya — Earth’s rotation, decimal/zero, pi), Varahamihira, Mehrauli Iron Pillar (rust-free metallurgy).'
        ]
      },
      {
        block_type: 'image',
        title: 'Bodhisattva Padmapani, Ajanta Cave 1',
        body: 'Iconic 5th-century tempera wall painting from Ajanta Caves (Aurangabad, Maharashtra — UNESCO World Heritage Site), celebrated for graceful tribhanga posture and compassionate expression.',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ajanta_Padmapani.jpg?width=800',
          credit: 'Wikimedia Commons · File:Ajanta Padmapani.jpg',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ajanta_Padmapani.jpg',
          plate: 'Plate 1.5'
        }
      },
      {
        block_type: 'comparison',
        title: 'Post-Mauryan & Classical Sculpture Schools: Gandhara vs Mathura vs Amaravati',
        body: {
          headers: ['Feature', 'Gandhara (NW)', 'Mathura (UP)', 'Amaravati (AP)'],
          rows: [
            ['External Influence', 'Heavy Greco-Roman / Hellenistic', 'Purely indigenous', 'Purely indigenous'],
            ['Material', 'Grey/blue schist (later stucco)', 'Spotted red sandstone', 'White marble'],
            ['Religion', 'Mainly Buddhist', 'Buddhist, Jain & Hindu', 'Mainly Buddhist (narrative panels)'],
            ['Buddha Style', 'Wavy hair, muscular, heavy toga folds, moustache', 'Delighted calm face, shaven/spiral hair, bare chest/thin robe', 'Dynamic group Jataka storytelling']
          ]
        }
      },
      {
        block_type: 'image',
        title: 'Preaching Buddha from Sarnath (Gupta Era)',
        body: 'Seated Buddha in Dharmachakrapravartana mudra, Sarnath Museum (5th century CE) — benchmark of Gupta classical restraint.',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Buddha_in_Sarnath_Museum_(Dhammajak_Mutra).jpg?width=720',
          credit: 'Wikimedia Commons · File:Buddha in Sarnath Museum (Dhammajak Mutra).jpg',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Buddha_in_Sarnath_Museum_(Dhammajak_Mutra).jpg',
          plate: 'Plate 1.6'
        }
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'Kalidasa’s masterpieces: Abhijnanashakuntalam, Meghaduta, Raghuvamsha, Kumarasambhava, Malavikagnimitram.',
          'Ajanta is purely Buddhist (29 caves, horseshoe ravine on Waghora river); Ellora (34 caves) is Hindu, Buddhist & Jain.',
          'Nalanda Mahavihara was founded by Gupta ruler Kumaragupta I (5th c. CE).'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0007-philosophy',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '6. Philosophy, Literature & Bhakti-Sufi',
    title: 'Six Orthodox Schools of Indian Philosophy & Heterodox Traditions',
    subtitle: 'Astika (Shad Darshana) vs Nastika (Buddhism, Jainism, Charvaka/Lokayata)',
    eraTag: 'Thematic',
    subjectOrder: 10,
    unitOrder: 60,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Indian philosophy splits into Astika (accepts authority of the Vedas — 6 schools / Shad Darshana) and Nastika (rejects Vedic authority — Buddhism, Jainism, Charvaka, Ajivika).',
          'Schools come in natural conceptual pairs: Samkhya–Yoga, Nyaya–Vaisheshika, and Mimamsa–Vedanta.',
          'Charvaka (Lokayata — Brihaspati) was a bold ancient materialist school accepting ONLY direct perception (Pratyaksha) as valid proof.'
        ]
      },
      {
        block_type: 'comparison',
        title: 'Shad Darshana (Six Orthodox Schools)',
        body: {
          headers: ['School', 'Founder', 'Core Doctrine', 'Key Concept'],
          rows: [
            ['Samkhya', 'Kapila', 'Dualist & rationalist; world evolves from Purusha & Prakriti', 'No creator God in early Samkhya; 3 Gunas'],
            ['Yoga', 'Patanjali', 'Practical liberation via mind-body control (*Yoga Sutras*)', 'Ashtanga Yoga (8 limbs)'],
            ['Nyaya', 'Gautama (Akshapada)', 'Logic & epistemology (*pramanas*)', '4 valid means of knowledge'],
            ['Vaisheshika', 'Kanada', 'Atomic realism — universe made of eternal *paramanus*', 'Scientific foundation of Indian physics'],
            ['Purva Mimamsa', 'Jaimini', 'Duty (*dharma*) & efficacy of Vedic rituals', 'Eternal authority of Vedas'],
            ['Vedanta (Uttara Mimamsa)', 'Badarayana', 'Advaita (Shankara), Vishishtadvaita (Ramanuja), Dvaita (Madhva)', 'Relationship of Atman & Brahman']
          ]
        }
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'UPSC frequently tests Advaita (Shankaracharya — strict non-dualism), Vishishtadvaita (Ramanuja — qualified non-dualism, Bhakti), and Dvaita (Madhvacharya — dualism).',
          'Ajivikas (founded by Makkhali Gosala) taught strict fatalism (Niyati) — no free will or karma change!'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0008-bhakti-sufi',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '6. Philosophy, Literature & Bhakti-Sufi',
    title: 'Bhakti & Sufi Movements: Syncretic Cultural Synthesis',
    subtitle: 'Alvars & Nayanars, Saguna vs Nirguna saints, Chishti & Suhrawardi Sufi silsilas',
    eraTag: '7th – 17th c. CE',
    subjectOrder: 10,
    unitOrder: 60,
    orderIndex: 2,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Bhakti began in South India (6th–9th c.) with Tamil Alvars (Vishnu — Nalayira Divya Prabandham) and Nayanars (Shiva — Tevaram), democratising worship in vernacular tongues.',
          'Saguna Bhakti (with form: Ramanuja, Tulsidas, Surdas, Mirabai, Chaitanya) vs Nirguna Bhakti (formless: Kabir, Guru Nanak, Ravidas, Dadu Dayal).',
          'Sufi silsilas: Chishti (Khwaja Moinuddin Chishti at Ajmer, Nizamuddin Auliya at Delhi — rejected royal wealth) vs Suhrawardi (state-aligned, Multan/Sindh).',
          'Catalysed regional literature (Hindi, Marathi, Bengali, Punjabi, Kannada), egalitarian social critique, and Ganga–Jamuni tehzeeb.'
        ]
      },
      {
        block_type: 'image',
        title: 'Brihadisvara Temple & Chola Bhakti Culture',
        body: 'Built by Rajaraja Chola I (1010 CE) at Thanjavur — crowning emblem of South Indian temple art and Shaiva Bhakti patronage (UNESCO Great Living Chola Temples).',
        meta: {
          src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Brihadisvara_Temple,_Thanjavur.jpg?width=960',
          credit: 'Wikimedia Commons · File:Brihadisvara Temple, Thanjavur.jpg',
          sourceUrl: 'https://commons.wikimedia.org/wiki/File:Brihadisvara_Temple,_Thanjavur.jpg',
          plate: 'Plate 1.7'
        }
      },
      {
        block_type: 'mains',
        title: 'Mains Practice Question',
        body: [
          'Evaluate the nature of the Bhakti literature and its contribution to Indian culture and regional languages. (10 marks — UPSC PYQ)'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:art:0009-literature',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Indian Art and Culture',
    unit: '6. Philosophy, Literature & Bhakti-Sufi',
    title: 'Indian Literature & Classical Languages',
    subtitle: 'Sanskrit drama, Sangam Tamil corpus, Pali/Prakrit classics, and India’s Classical Language status',
    eraTag: 'Thematic',
    subjectOrder: 10,
    unitOrder: 60,
    orderIndex: 3,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Sangam Literature (c. 300 BCE–300 CE, Madurai) divides into Akam (love/inner) and Puram (war/ethics) — incl. Silappadikaram (Ilango Adigal) and Tirukkural (Tiruvalluvar).',
          'In October 2024, India expanded its Classical Languages list from 6 to 11 — adding Marathi, Pali, Prakrit, Assamese, and Bengali alongside Tamil (2004), Sanskrit (2005), Kannada (2008), Telugu (2008), Malayalam (2013), and Odia (2014).',
          'Key Sanskrit texts: Panini’s Ashtadhyayi (grammar), Kautilya’s Arthashastra, Bharata’s Natyashastra, Vishakhadatta’s Mudrarakshasa, Kalhana’s Rajatarangini (Kashmir history).'
        ]
      },
      {
        block_type: 'prelims',
        title: 'Prelims PYQ Pointers',
        body: [
          'All 11 Classical Languages of India as of 2024–26: Tamil, Sanskrit, Kannada, Telugu, Malayalam, Odia + Marathi, Pali, Prakrit, Assamese, Bengali.',
          'Amir Khusrau wrote in Hindavi & Persian and is known as “Tuti-e-Hind” (Parrot of India).'
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:mod:0001-decline-mughals',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Modern Indian History',
    unit: '1. Advent of Europeans & British Expansion',
    title: 'Decline of Mughals, Advent of Europeans & Battles of Plassey/Buxar',
    subtitle: 'How a trading company conquered India between 1707 and 1765',
    eraTag: '1498 – 1765',
    subjectOrder: 20,
    unitOrder: 10,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Arrival order of Europeans: Portuguese (1498, Vasco da Gama) → Dutch (1602/1605) → English (1600/1608) → Danes (1616) → French (1664).',
          'Carnatic Wars (1746–63) ended French political ambitions after the Battle of Wandiwash (1760).',
          'Battle of Plassey (1757) gave the Company political leverage via Mir Jafar; Battle of Buxar (1764) + Treaty of Allahabad (1765) granted Diwani rights over Bengal, Bihar & Odisha — true birth of British India.'
        ]
      },
      {
        block_type: 'timeline',
        title: 'Chronology of British Ascendancy (1600–1765)',
        body: [
          { year: '1498', title: 'Vasco da Gama lands at Calicut', detail: 'Opens direct European maritime route around Cape of Good Hope.' },
          { year: '1600', title: 'EIC Royal Charter', detail: 'Queen Elizabeth I grants monopoly to trade east of the Cape.' },
          { year: '1757', title: 'Battle of Plassey', detail: 'Robert Clive defeats Siraj-ud-Daulah through conspiracy with Mir Jafar.' },
          { year: '1760', title: 'Battle of Wandiwash', detail: 'British decisively defeat French (Count de Lally) in South India.' },
          { year: '1764–65', title: 'Buxar & Treaty of Allahabad', detail: 'Defeat of Mir Qasim, Shuja-ud-Daulah & Shah Alam II; Company wins Diwani.' }
        ]
      }
    ]
  },
  {
    id: 'upsc:gs1:mod:0002-1857-and-reform',
    paperCode: 'GS 1',
    paperTitle: 'GS 1',
    subject: 'Modern Indian History',
    unit: '2. Socio-Religious Reforms & Revolt of 1857',
    title: 'Socio-Religious Reform Movements (19th Century)',
    subtitle: 'Brahmo Samaj, Arya Samaj, Satyashodhak Samaj, Aligarh & Self-Respect Movements',
    eraTag: '1815 – 1930s',
    subjectOrder: 20,
    unitOrder: 20,
    orderIndex: 1,
    blocks: [
      {
        block_type: 'takeaways',
        title: 'Key Takeaways',
        body: [
          'Raja Ram Mohan Roy (“Father of Indian Renaissance”) founded Brahmo Samaj (1828), championed Sati abolition (1829) and modern rational education.',
          'Ishwar Chandra Vidyasagar drove the Widow Remarriage Act (1856) and opened 35+ girls’ schools.',
          'Jyotirao Phule (Satyashodhak Samaj, 1873, Gulamgiri) and Savitribai Phule pioneered anti-caste liberation and India’s first indigenous girls’ school (Pune, 1848).',
          'Swami Dayananda Saraswati (Arya Samaj, 1875) vs Swami Vivekananda (Ramakrishna Mission, 1897 — Chicago 1893 address).'
        ]
      },
      {
        block_type: 'comparison',
        title: 'Major 19th-Century Reformers & Organisations',
        body: {
          headers: ['Organisation', 'Founder / Year', 'Core Reform Agenda'],
          rows: [
            ['Brahmo Samaj', 'Raja Ram Mohan Roy (1828)', 'Monotheism, anti-idolatry, Sati ban, women’s rights'],
            ['Satyashodhak Samaj', 'Jyotirao Phule (1873)', 'Anti-caste equality, education for women & Shudras'],
            ['Arya Samaj', 'Swami Dayananda (1875)', '“Back to the Vedas”, anti-child marriage, Shuddhi, DAV schools'],
            ['Aligarh Movement', 'Sir Syed Ahmad Khan (1875)', 'Modern Western & scientific education for Muslims'],
            ['Sri Narayana Dharma Paripalana', 'Narayana Guru (1903)', '“One caste, one religion, one God for mankind” (Vaikom/Aruvippuram)'],
            ['Self-Respect Movement', 'E. V. Ramasamy “Periyar” (1925)', 'Anti-Brahminism, rationalism, women’s self-respect']
          ]
        }
      }
    ]
  }
];

// Complete RRB Station Master (NTPC Graduate) Syllabus Skeleton
export const RRB_SKELETON_CHAPTERS = [
  // General Awareness
  ['General Awareness', 'Current Events & Static GK', 'Current Affairs: National & International Events', 'Committees, summits, awards, appointments, sports & schemes'],
  ['General Awareness', 'Current Events & Static GK', 'Sports, Awards & Cultural Heritage of India', 'Olympics, Padma/Bharat Ratna awards, classical arts & dances'],
  ['General Awareness', 'General Science', 'Physics: Mechanics, Optics, Electricity & Magnetism', 'SI units, Newton’s laws, mirrors/lenses, Ohm’s law, sound & waves'],
  ['General Awareness', 'General Science', 'Chemistry: Periodic Table, Acids/Bases & Daily Life', 'Atomic structure, alloys, ores, polymers, common chemical names'],
  ['General Awareness', 'General Science', 'Biology: Human Body Systems, Vitamins & Diseases', 'Cells, blood groups, hormones, deficiency diseases, vaccines'],
  ['General Awareness', 'General Science', 'Computers & Basics of IT / Networking', 'Hardware/software, MS Office shortcuts, DBMS, cyber hygiene'],
  ['General Awareness', 'Social Studies', 'Indian History & Freedom Struggle (High-Yield)', 'IVC to 1947 rapid-revision notes for CBT-1 & CBT-2'],
  ['General Awareness', 'Social Studies', 'Indian Polity & Constitution Highlights', 'Articles, Amendments, Parliament, Fundamental Rights & Bodies'],
  ['General Awareness', 'Social Studies', 'Indian Geography & Environment', 'Rivers, passes, national parks, soils, crops, monsoon & Biosphere Reserves'],
  ['General Awareness', 'Social Studies', 'Indian Economy & Five-Year Plans / Budget', 'GDP, RBI monetary tools, inflation, taxes, flagship govt schemes'],

  // Mathematics
  ['Mathematics', 'Number Systems & Arithmetic', 'Number System, Divisibility, HCF & LCM', 'Fast tricks, unit digit, remainder theorem, fractions & decimals'],
  ['Mathematics', 'Number Systems & Arithmetic', 'Percentage, Profit–Loss & Discount', 'Successive change, marked price, dishonesty problems'],
  ['Mathematics', 'Number Systems & Arithmetic', 'Ratio, Proportion, Mixture & Partnership', 'Alligation rule, shared profit timelines'],
  ['Mathematics', 'Number Systems & Arithmetic', 'Simple & Compound Interest', 'Difference formulas (2-yr & 3-yr), instalments'],
  ['Mathematics', 'Number Systems & Arithmetic', 'Time & Work, Pipes & Cisterns', 'Efficiency ratio, alternate days, MDH formula'],
  ['Mathematics', 'Number Systems & Arithmetic', 'Time, Speed, Distance, Trains & Boats', 'Relative speed, average speed, platform length (Railway favourite!)'],
  ['Mathematics', 'Advance Mathematics', 'Algebra & Quadratic Equations', 'Identities, surds, indices, linear systems'],
  ['Mathematics', 'Advance Mathematics', 'Geometry & Mensuration (2D & 3D)', 'Triangles, circles, polygons, area, volume, surface area'],
  ['Mathematics', 'Advance Mathematics', 'Trigonometry, Heights & Distances', 'Standard angles, identities, elevation/depression'],
  ['Mathematics', 'Advance Mathematics', 'Elementary Statistics & Data Interpretation', 'Mean, median, mode, variance, bar/pie/table charts'],

  // General Intelligence & Reasoning
  ['General Intelligence & Reasoning', 'Verbal Reasoning', 'Analogies, Number & Alphabetical Series', 'Odd-one-out, letter shifts, prime/square series'],
  ['General Intelligence & Reasoning', 'Verbal Reasoning', 'Coding–Decoding & Mathematical Operations', 'BODMAS swaps, letter-symbol codes'],
  ['General Intelligence & Reasoning', 'Verbal Reasoning', 'Blood Relations, Directions & Ranking', 'Family trees, shadow direction, seating order'],
  ['General Intelligence & Reasoning', 'Verbal Reasoning', 'Syllogism, Venn Diagrams & Data Sufficiency', 'All/Some/No logic, Euler circles'],
  ['General Intelligence & Reasoning', 'Analytical & Spatial', 'Seating Arrangement & Puzzles', 'Linear, circular, floor & box puzzles (CBT-2 core)'],
  ['General Intelligence & Reasoning', 'Analytical & Spatial', 'Statement–Conclusion, Assumptions & Arguments', 'Critical reasoning for high-accuracy scoring'],
  ['General Intelligence & Reasoning', 'Analytical & Spatial', 'Non-Verbal: Mirror/Water Images, Paper Folding & Dice', 'Visual pattern completion & embedded figures'],

  // Railway-Specific GK
  ['Railway-Specific GK', 'Indian Railways Overview', 'History, Zones & Headquarters of Indian Railways', '18+ Railway Zones, founding timeline (1853 Bombay–Thane), gauges'],
  ['Railway-Specific GK', 'Indian Railways Overview', 'Production Units, DFC & High-Speed Rail', 'CLW, DLW/BLW, ICF, RCF, Dedicated Freight Corridors, Bullet Train'],
  ['Railway-Specific GK', 'Station Master Role & Safety', 'Signalling, Track Safety & Kavach ATP System', 'Absolute/automatic block system, interlocking, Kavach collision shield'],
  ['Railway-Specific GK', 'Station Master Role & Safety', 'Railway Budget, Station Schemes & CBAT Prep', 'Amrit Bharat Stations, Vande Bharat, Psycho/Aptitude Test (CBAT) overview']
];
