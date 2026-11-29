// Configuration du festival, des scènes, des pays et de l'affichage.

export const STAGES_CONFIG = {
            "MAINSTAGE 1": {
                badge: "bg-red-500/15 text-red-400 border-red-500/30",
                dot: "bg-red-500",
                borderAccent: "border-l-red-500",
                pillActive: "bg-red-600 text-white border-red-500",
                headlinerHighlight: "border-red-500/90 bg-gradient-to-br from-red-600/45 via-red-900/50 to-red-950/35 hover:from-red-600/55 hover:via-red-900/60 shadow-md shadow-red-950/50"
            },
            "MAINSTAGE 2": {
                badge: "bg-orange-500/15 text-orange-400 border-orange-500/30",
                dot: "bg-orange-500",
                borderAccent: "border-l-orange-500",
                pillActive: "bg-orange-600 text-white border-orange-500",
                headlinerHighlight: "border-orange-500/90 bg-gradient-to-br from-orange-600/45 via-orange-900/50 to-orange-950/35 hover:from-orange-600/55 hover:via-orange-900/60 shadow-md shadow-orange-950/50"
            },
            "WARZONE": {
                badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
                dot: "bg-amber-400",
                borderAccent: "border-l-amber-400",
                pillActive: "bg-amber-600 text-white border-amber-500",
                headlinerHighlight: "border-amber-400/90 bg-gradient-to-br from-amber-500/45 via-amber-900/50 to-amber-950/35 hover:from-amber-500/55 hover:via-amber-900/60 shadow-md shadow-amber-950/50"
            },
            "RIOT": {
                badge: "bg-lime-500/15 text-lime-400 border-lime-500/30",
                dot: "bg-lime-500",
                borderAccent: "border-l-lime-500",
                pillActive: "bg-lime-600 text-white border-lime-500",
                headlinerHighlight: "border-lime-500/90 bg-gradient-to-br from-lime-600/45 via-lime-900/50 to-lime-950/35 hover:from-lime-600/55 hover:via-lime-900/60 shadow-md shadow-lime-950/50"
            },
            "VALLEY": {
                badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
                dot: "bg-emerald-500",
                borderAccent: "border-l-emerald-500",
                pillActive: "bg-emerald-600 text-white border-emerald-500",
                headlinerHighlight: "border-emerald-500/90 bg-gradient-to-br from-emerald-600/45 via-emerald-900/50 to-emerald-950/35 hover:from-emerald-600/55 hover:via-emerald-900/60 shadow-md shadow-emerald-950/50"
            },
            "ABYSS": {
                badge: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
                dot: "bg-cyan-500",
                borderAccent: "border-l-cyan-500",
                pillActive: "bg-cyan-600 text-white border-cyan-500",
                headlinerHighlight: "border-cyan-500/90 bg-gradient-to-br from-cyan-600/45 via-cyan-900/50 to-cyan-950/35 hover:from-cyan-600/55 hover:via-cyan-900/60 shadow-md shadow-cyan-950/50"
            },
            "ALTAR": {
                badge: "bg-rose-500/15 text-rose-400 border-rose-500/30",
                dot: "bg-rose-500",
                borderAccent: "border-l-rose-500",
                pillActive: "bg-rose-600 text-white border-rose-500",
                headlinerHighlight: "border-rose-500/90 bg-gradient-to-br from-rose-600/45 via-rose-900/50 to-rose-950/35 hover:from-rose-600/55 hover:via-rose-900/60 shadow-md shadow-rose-950/50"
            },
            "FORGE": {
                badge: "bg-sky-500/15 text-sky-400 border-sky-500/30",
                dot: "bg-sky-500",
                borderAccent: "border-l-sky-500",
                pillActive: "bg-sky-600 text-white border-sky-500",
                headlinerHighlight: "border-sky-500/90 bg-gradient-to-br from-sky-600/45 via-sky-900/50 to-sky-950/35 hover:from-sky-600/55 hover:via-sky-900/60 shadow-md shadow-sky-950/50"
            },
            "TEMPLE": {
                badge: "bg-purple-500/15 text-purple-400 border-purple-500/30",
                dot: "bg-purple-500",
                borderAccent: "border-l-purple-500",
                pillActive: "bg-purple-600 text-white border-purple-500",
                headlinerHighlight: "border-purple-500/90 bg-gradient-to-br from-purple-600/45 via-purple-900/50 to-purple-950/35 hover:from-purple-600/55 hover:via-purple-900/60 shadow-md shadow-purple-950/50"
            },
            "CRYPT": {
                badge: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
                dot: "bg-indigo-500",
                borderAccent: "border-l-indigo-500",
                pillActive: "bg-indigo-600 text-white border-indigo-500",
                headlinerHighlight: "border-indigo-500/90 bg-gradient-to-br from-indigo-600/45 via-indigo-900/50 to-indigo-950/35 hover:from-indigo-600/55 hover:via-indigo-900/60 shadow-md shadow-indigo-950/50"
            }
        };

export const STAGE_ORDER = Object.keys(STAGES_CONFIG);

export const COUNTRY_NAMES = {
            us: "États-Unis",
            gb: "Royaume-Uni",
            fr: "France",
            ca: "Canada",
            se: "Suède",
            no: "Norvège",
            fi: "Finlande",
            de: "Allemagne",
            au: "Australie",
            jp: "Japon",
            nl: "Pays-Bas",
            ch: "Suisse",
            be: "Belgique",
            at: "Autriche",
            is: "Islande",
            ie: "Irlande",
            pl: "Pologne",
            gr: "Grèce",
            it: "Italie",
            es: "Espagne",
            dk: "Danemark",
            cz: "Tchéquie",
            ua: "Ukraine",
            mx: "Mexique",
            cl: "Chili",
            nz: "Nouvelle-Zélande",
            il: "Israël",
            ir: "Iran",
            re: "La Réunion",
            ru: "Russie",
            pt: "Portugal",
            by: "Biélorussie",
            int: "International"
        };

export const BAND_COUNTRIES = {
            "Blink-182": "us", "Turnstile": "us", "Simple Plan": "ca", "Billy Talent": "ca", "The Interrupters": "us",
            "Mötley Crüe": "us", "Europe": "se", "Carpenter Brut": "fr", "British Lion": "gb", "Gyasi": "us",
            "Body Count feat. Ice-T": "us", "Speed": "au", "Showing Teeth": "fr", "Ho99o9": "us", "Frenzee": "gr",
            "The Exploited": "gb", "The Toy Dolls": "gb", "GBH": "gb", "Discharge": "gb", "Skinhead": "us",
            "King Gizzard & The Lizard Wizard": "au", "16 Horsepower": "us", "Dinosaur Jr.": "us", "Frankie and the Witch Fingers": "us", "Fomies": "ch",
            "The Mars Volta": "us", "Mono": "jp", "Caspian": "us", "We Lost The Sea": "au", "Lost In Kyiv": "fr",
            "Death To All": "us", "Benediction": "gb", "Sinister 90": "nl", "Nunslaughter": "us", "Jungle Rot": "us",
            "Therion": "se", "Symphony X": "us", "Metal Church": "us", "Armored Saint": "us", "Vindicta": "fr",
            "Dimmu Borgir": "no", "Cradle of Filth": "gb", "Ved Buens Ende": "no", "Sigh": "jp", "Ruïm": "no",
            "Triptykon": "ch", "Paradise Lost": "gb", "Moonspell": "pt", "Corpus Delicti": "fr", "Zetra": "gb",
            "Parkway Drive": "au", "Lorna Shore": "us", "Motionless In White": "us", "I Prevail": "us", "Dayseeker": "us",
            "From Ashes To New": "us", "Static Dress": "gb", "Asava": "fr", "Marilyn Manson": "us", "Mass Hysteria": "fr",
            "Killswitch Engage": "us", "Ghostemane": "us", "Static-X": "us", "Daughtry": "us", "Cage Fight": "gb",
            "Cenobia": "fr", "Kanine": "fr", "Sick Of It All": "us", "Agnostic Front": "us", "Madball": "us",
            "Warzone": "us", "Murphy's Law": "us", "Shutdown": "us", "Krimewatch": "us", "Headbussa": "fr",
            "Bad Religion": "us", "Millencolin": "se", "Burning Heads": "fr", "Angel Du$t": "us", "H2O": "us",
            "The Paradox": "us", "Dirty Fonzy": "fr", "Condkoi": "fr", "Merville": "fr", "Rival Sons": "us",
            "Blue Öyster Cult": "us", "Me And That Man": "pl", "Monkeys On Mars": "nl", "Nebula": "us", "Dool": "nl",
            "7 Weeks": "fr", "Moundrag": "fr", "Damantra": "fr", "Kylesa": "us", "Magma": "fr",
            "YOB": "us", "Monolord": "se", "The Barbarians of California": "us", "Failure": "us", "Doodseskader": "be",
            "Alias": "ca", "Verdun": "fr", "Napalm Death": "gb", "Brujeria": "mx", "Pig Destroyer": "us",
            "Exhumed": "us", "Nekrogoblikon": "us", "Party Cannon": "gb", "Extermination Dismemberment": "by", "Brutal Sphincter": "be",
            "Excrementory Grindfuckers": "de", "Coroner": "ch", "Nailbomb": "us", "Forbidden": "us", "Gwar": "us",
            "Vio-lence": "us", "Heart Attack": "fr", "Witches": "fr", "Void": "us", "Anthares": "fr",
            "Ensiferum": "fi", "Primordial": "ie", "dArtagnan": "de", "Finntroll": "fi", "Miracle of Sound": "ie",
            "In The Woods…": "no", "Finsterforst": "de", "Nemuer": "cz", "Ravn": "fr", "Enslaved": "no",
            "Sólstafir": "is", "Der Weg Einer Freiheit": "de", "Harakiri For The Sky": "at", "Múr": "is", "Ellende": "at",
            "Enisum": "it", "Decline of the I": "fr", "Aetheria Conscientia": "fr", "Faith No More": "us", "The Prodigy": "gb",
            "Down": "us", "Primus": "us", "Sevendust": "us", "Basement": "gb", "Gideon": "us",
            "Violent Vira": "us", "Imparfait": "fr", "Judas Priest": "gb", "Slash": "us", "Bruce Dickinson": "gb",
            "Tom Morello": "us", "Blue Medusa": "us", "Sanctuary": "us", "Dogma": "int", "High Power": "fr",
            "Youth Of Today": "us", "Very Special Guest": "int", "Comeback Kid": "ca", "Terror": "us", "CIV": "us",
            "Locked Shut": "us", "Xcomm": "fr", "Cobra": "fr", "Initiate": "us", "IDLES": "gb",
            "Viagra Boys": "se", "High Vis": "gb", "Jehnny Beth": "fr", "Gans": "gb", "Knives": "gb",
            "Cowboy Hunters": "gb", "Mannequin Death Squad": "au", "Supersobre": "fr", "Graveyard": "se", "Slomosa": "no",
            "Earth": "us", "King Buffalo": "us", "Bongzilla": "us", "Sasquatch": "us", "Hippie Death Cult": "us",
            "Komodor": "fr", "Doom! Noo Yelbek": "fr", "Neurosis": "us", "Envy": "jp", "Boris": "jp",
            "Dälek": "us", "Gatta Morta": "fr", "Black Breath": "us", "Truck Violence": "ca", "Queen(ares)": "fr",
            "Clegane": "fr", "Children Of Bodom": "fi", "Arch Enemy": "se", "Insomnium": "fi", "Decessus": "cl",
            "Aephanemer": "fr", "Misanthrope": "fr", "Brymir": "fi", "Nyktophobia": "de", "Naraka": "fr",
            "U.D.O": "de", "Michael Schenker": "de", "Crucified Barbara": "se", "Grave Digger": "de", "Insidias": "fr",
            "The Night Eternal": "de", "Liv Sin": "se", "The Virgos": "fr", "Deadly Dust": "fr", "Emperor": "no",
            "Venom": "gb", "Carpathian Forest": "no", "Master's Hammer": "cz", "Austere": "au", "Darvaza": "no",
            "Svarttjern": "no", "Dépérir": "fr", "Galibot": "fr", "Perturbator": "fr", "Samael": "ch",
            "Lord of the Lost": "de", "Combichrist": "no", "Lebanon Hanover": "gb", "Horskh": "fr", "Silver Dust": "ch",
            "Your Inland Empire": "fr", "Divine Shade": "fr", "Gojira": "fr", "Landmvrks": "fr", "Pleymo": "fr",
            "Rise of the Northstar": "fr", "Novelists": "fr", "Loudblast": "fr", "TSS": "fr", "Spleen": "fr",
            "Evanescence": "us", "Bullet For My Valentine": "gb", "Staind": "us", "Grandson": "ca", "Highly Suspect": "us",
            "Hot Milk": "gb", "DeathbyRomy": "us", "The Dark.fm": "us", "Converge": "us", "Poison The Well": "us",
            "Walls Of Jericho": "us", "Sunami": "us", "Big Ass Truck I.E.": "us", "Fuming Mouth": "us", "Babe Haven": "us",
            "Crowquill": "us", "Tagada Jones": "fr", "Les Wampas": "fr", "Les Sheriff": "fr", "La Ruda": "fr",
            "Stinky Toys": "fr", "Krav Boca": "fr", "Prisonnier du Temps": "fr", "Crovercops": "fr",
            "Clutch": "us", "Fu Manchu": "us", "John Garcia": "us", "Messa": "it", "Blackwater Holylight": "us",
            "Witchthroat Serpent": "fr", "Jack and the Bearded Fishermen": "fr", "Witchorious": "fr", "Brutus": "be", "Anna Von Hausswolff": "se",
            "Emma Ruth Rundle": "us", "Oathbreaker": "be", "A.A. Williams": "gb", "Earth Tongue": "nz", "Sarāb": "fr",
            "Witch Fever": "gb", "Orbit Culture": "se", "Nile": "us", "Incantation": "us", "Cryptopsy": "ca",
            "Vitriol": "us", "Celestial Sanctuary": "gb", "Antichrist Siege Machine": "us", "Tanork": "fr", "Kreator": "de",
            "Overkill": "us", "Destruction": "de", "Carnivore A.D.": "us", "Hellripper": "gb", "Inhuman Nature": "gb",
            "Devastator": "gb", "Lomor": "re", "Watain": "se", "Belphegor": "at", "Melechesh": "il",
            "Seth": "fr", "From The Vastland": "ir", "Malphas": "ch", "Baphy": "fr", "Les Bâtards du Roi": "fr",
            "Katatonia": "se", "Dark Tranquillity": "se", "Swallow The Sun": "fi", "Plini": "au", "Novembers Doom": "us",
            "Abyssic": "no", "Nature Morte": "fr", "Midsummer Blaze": "fr"
        };

export const DAYS_LIST = ["Tous", "Jeudi 17 juin", "Vendredi 18 juin", "Samedi 19 juin", "Dimanche 20 juin"];

export const STAGES_LIST = ["Toutes", ...STAGE_ORDER];

export const RO_FILTERS_LIST = [
            { id: "all", label: "Tous les groupes" },
            { id: "my-ro", label: "🔥 Running Order" },
            { id: "group-ro", label: "👥 Choix de la bande" },
            { id: "seen", label: "✅ Concerts vus" },
            { id: "unrated", label: "❓ Pas encore notés" }
        ];

export const HEART_STAMPS = {
            red:  { label: "Tampon Rouge (Priorité 1)", printColor: "#dc2626", printBg: "#fee2e2", btnActive: "bg-red-500/25 text-red-400 border-red-500/70", dotColor: "text-red-500" },
            pink: { label: "Tampon Rose (Priorité 2)",  printColor: "#db2777", printBg: "#fce7f3", btnActive: "bg-pink-500/25 text-pink-400 border-pink-500/70", dotColor: "text-pink-400" },
            gray: { label: "Tampon Gris (Plan B / Option)", printColor: "#52525b", printBg: "#f4f4f5", btnActive: "bg-zinc-600/35 text-zinc-200 border-zinc-400/70", dotColor: "text-zinc-400" }
        };

export const HEART_COLORS = ["red", "pink", "gray"];

export const TIMELINE_PX_PER_MIN = 2;

export const VIEW_MODE_STORAGE_KEY = "hellfest2027.viewMode";

export const PRINT_STAGE_COLORS = {
            "MAINSTAGE 1": { accent: "#dc2626", bg: "#fef2f2", badgeBg: "#fee2e2", badgeText: "#991b1b" },
            "MAINSTAGE 2": { accent: "#ea580c", bg: "#fff7ed", badgeBg: "#ffedd5", badgeText: "#9a3412" },
            "WARZONE":     { accent: "#d97706", bg: "#fffbeb", badgeBg: "#fef3c7", badgeText: "#92400e" },
            "RIOT":        { accent: "#65a30d", bg: "#f7fee7", badgeBg: "#ecfccb", badgeText: "#3f6212" },
            "VALLEY":      { accent: "#059669", bg: "#ecfdf5", badgeBg: "#d1fae5", badgeText: "#065f46" },
            "ABYSS":       { accent: "#0891b2", bg: "#ecfeff", badgeBg: "#cffafe", badgeText: "#155e75" },
            "ALTAR":       { accent: "#e11d48", bg: "#fff1f2", badgeBg: "#ffe4e6", badgeText: "#9f1239" },
            "FORGE":       { accent: "#0284c7", bg: "#f0f9ff", badgeBg: "#e0f2fe", badgeText: "#075985" },
            "TEMPLE":      { accent: "#9333ea", bg: "#faf5ff", badgeBg: "#f3e8ff", badgeText: "#6b21a8" },
            "CRYPT":       { accent: "#4f46e5", bg: "#eef2ff", badgeBg: "#e0e7ff", badgeText: "#3730a3" }
        };
