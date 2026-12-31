// Shared vocabulary and recording names for Mandria and its recording page.
window.MANDRIA_VOICE_DATA = {
    levels: [
        {
            title: 'Village',
            recapToken: 'cat',
            words: [
                { id: 'dog',     art: 'ο',  gr: 'σκύλος',   ph: 'skílos',   en: 'Dog',     badge: 'DOG' },
                { id: 'cat',     art: 'η',  gr: 'γάτα',     ph: 'gáta',     en: 'Cat',     badge: 'CAT' },
                { id: 'horse',   art: 'το', gr: 'άλογο',    ph: 'álogo',    en: 'Horse',   badge: 'HRS' },
                { id: 'cow',     art: 'η',  gr: 'αγελάδα',  ph: 'ageláda',  en: 'Cow',     badge: 'COW' },
                { id: 'pig',     art: 'το', gr: 'γουρούνι', ph: 'gouroúni', en: 'Pig',     badge: 'PIG' },
                { id: 'sheep',   art: 'το', gr: 'πρόβατο',  ph: 'próvato',  en: 'Sheep',   badge: 'SHP' },
                { id: 'chicken', art: 'το', gr: 'κοτόπουλο', ph: 'kotópoulo', en: 'Chicken', badge: 'CHK' },
                { id: 'rabbit',  art: 'το', gr: 'κουνέλι',  ph: 'kounéli',  en: 'Rabbit',  badge: 'RBT' },
                { id: 'duck',    art: 'η',  gr: 'πάπια',    ph: 'pápia',    en: 'Duck',    badge: 'DCK' },
                { id: 'donkey',  art: 'ο',  gr: 'γάιδαρος', ph: 'gáidaros', en: 'Donkey',  badge: 'DNK' }
            ]
        },
        {
            title: 'Wildlife',
            recapToken: 'owl',
            words: [
                { id: 'snake',     art: 'το', gr: 'φίδι',          ph: 'fídi',          en: 'Snake',     badge: 'SNK' },
                { id: 'fox',      art: 'η',  gr: 'αλεπού',       ph: 'alepoú',       en: 'Fox',      badge: 'FOX' },
                { id: 'mouflon',  art: 'το', gr: 'αγρινό',      ph: 'agrinó',       en: 'Mouflon',  badge: 'MFL' },
                { id: 'owl',      art: 'η',  gr: 'κουκουβάγια',  ph: 'koukouvágia',  en: 'Owl',      badge: 'OWL' },
                { id: 'frog',     art: 'ο',  gr: 'βάτραχος',     ph: 'vátrachos',    en: 'Frog',     badge: 'FRG' },
                { id: 'lizard',   art: 'η',  gr: 'σαύρα',       ph: 'sávra',        en: 'Lizard',   badge: 'LZD' },
                { id: 'hedgehog', art: 'ο',  gr: 'σκαντζόχοιρος', ph: 'skantzóchiros', en: 'Hedgehog', badge: 'HDG' },
                { id: 'squirrel', art: 'ο',  gr: 'σκίουρος',     ph: 'skíouros',     en: 'Squirrel', badge: 'SQL' },
                { id: 'deer',     art: 'το', gr: 'ελάφι',        ph: 'eláfi',        en: 'Deer',     badge: 'DER' },
                { id: 'bat',      art: 'η',  gr: 'νυχτερίδα',    ph: 'nychterída',   en: 'Bat',      badge: 'BAT' }
            ]
        },
        {
            title: 'Zoo',
            recapToken: 'bear',
            words: [
                { id: 'lion',      art: 'το', gr: 'λιοντάρι',      ph: 'liontári',      en: 'Lion',      badge: 'LIN' },
                { id: 'tiger',     art: 'η',  gr: 'τίγρης',        ph: 'tígris',        en: 'Tiger',     badge: 'TGR' },
                { id: 'elephant',  art: 'ο',  gr: 'ελέφαντας',     ph: 'eléfantas',     en: 'Elephant',  badge: 'ELP' },
                { id: 'monkey',    art: 'η',  gr: 'μαϊμού',        ph: 'maïmoú',        en: 'Monkey',    badge: 'MNK' },
                { id: 'giraffe',   art: 'η',  gr: 'καμηλοπάρδαλη', ph: 'kamilopárdali', en: 'Giraffe',   badge: 'GRF' },
                { id: 'zebra',     art: 'η',  gr: 'ζέβρα',         ph: 'zévra',         en: 'Zebra',     badge: 'ZBR' },
                { id: 'crocodile', art: 'ο',  gr: 'κροκόδειλος',   ph: 'krokódeilos',   en: 'Crocodile', badge: 'CRC' },
                { id: 'bear',     art: 'η',  gr: 'αρκούδα',      ph: 'arkoúda',      en: 'Bear',     badge: 'BER' },
                { id: 'parrot',    art: 'ο',  gr: 'παπαγάλος',     ph: 'papagálos',     en: 'Parrot',    badge: 'PRT' },
                { id: 'hippo',     art: 'ο',  gr: 'ιπποπόταμος',   ph: 'ippopótamos',   en: 'Hippo',     badge: 'HIP' }
            ]
        },
        {
            title: 'Sea & Sky',
            recapToken: 'dolphin',
            words: [
                { id: 'fish',      art: 'το', gr: 'ψάρι',        ph: 'psári',       en: 'Fish',      badge: 'FSH' },
                { id: 'dolphin',   art: 'το', gr: 'δελφίνι',     ph: 'delfíni',     en: 'Dolphin',   badge: 'DLP' },
                { id: 'shark',     art: 'ο',  gr: 'καρχαρίας',   ph: 'karcharías',  en: 'Shark',     badge: 'SHK' },
                { id: 'octopus',   art: 'το', gr: 'χταπόδι',     ph: 'chtapódi',    en: 'Octopus',   badge: 'OCT' },
                { id: 'whale',     art: 'η',  gr: 'φάλαινα',     ph: 'fálaina',     en: 'Whale',     badge: 'WHL' },
                { id: 'crab',      art: 'το', gr: 'καβούρι',     ph: 'kavoúri',     en: 'Crab',      badge: 'CRB' },
                { id: 'turtle',    art: 'η',  gr: 'χελώνα',       ph: 'chelóna',      en: 'Turtle',    badge: 'TRT' },
                { id: 'bee',       art: 'η',  gr: 'μέλισσα',     ph: 'mélissa',     en: 'Bee',       badge: 'BEE' },
                { id: 'butterfly', art: 'η',  gr: 'πεταλούδα',   ph: 'petaloúda',   en: 'Butterfly', badge: 'BFL' },
                { id: 'ladybug',   art: 'η',  gr: 'πασχαλίτσα',  ph: 'paschalítsa', en: 'Ladybug',   badge: 'LBG' }
            ]
        }
    ],
    voices: [
        { id: 'leda', label: 'Leda (η)', article: 'η' },
        { id: 'algieba', label: 'Algieba (ο)', article: 'ο' },
        { id: 'charon', label: 'Charon (το)', article: 'το' }
    ],
    voiceForWord(word) {
        return this.voices.find(voice => voice.article === word.art)?.id;
    },
    fileName(word, includeArticle) {
        return word.id + (includeArticle ? '-article' : '') + '.wav';
    }
};
