const SUPABASE_URL = "https://jblffjpplymscvxjnkwz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KuIISaYHAxxeSVlxz8BQiQ_jY1jjjzh";
const ADMIN_TELEGRAM_ID = 8495733514;
const MEDIA_BUCKET = "media";
const AI_REWRITE_ENDPOINT = "https://jblffjpplymscvxjnkwz.supabase.co/functions/v1/ai-rewrite";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

// 'uz_lat' (Yangilangan O'zbek lotin) | 'uz_cyr' (Ўзбек кирилл) | 'ru' (Русский)
let currentLang = "uz_lat";
let currentCategory = "ALL";
let currentUser = null;
let isAdminUser = false;
let userProfile = null;
let isEditingProfile = false;
let pageHistory = ["home"];
let slideIndex = 0;
let slideCount = 5;
let slideAutoTimer = null;
let loadedNewsMap = {};
let loadedReelsMap = {};

// Ruscha tarjima keshini xotira va localStorage da saqlash
const RU_TRANSLATION_CACHE = (() => {
  try {
    return JSON.parse(localStorage.getItem("kun24_ru_cache") || "{}");
  } catch (_) {
    return {};
  }
})();

function saveRuCache() {
  try {
    localStorage.setItem("kun24_ru_cache", JSON.stringify(RU_TRANSLATION_CACHE));
  } catch (_) {}
}

// HTML entity kodlarini (&#39;, &#10;, &quot; va h.k.) tozalash
function decodeHtmlEntities(str = "") {
  if (!str) return "";
  const txt = document.createElement("textarea");
  txt.innerHTML = String(str)
    .replace(/&#10;/g, "\n")
    .replace(/&#13;/g, "\n")
    .replace(/<br\s*\/?>/gi, "\n");
  return txt.value
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Yangilangan lotin harflariga keltirish (Ş, ş, Ç, ç, Ó, ó, Ǵ, ǵ)
function toNewUzLatin(str = "") {
  if (!str) return "";
  let s = decodeHtmlEntities(str).replace(/[ʻ’`]/g, "'");

  // Avval eski lotindagi o', g', sh, ch va har xil apostrofli shakllarni yangi harflarga o'tkazamiz
  s = s
    .replace(/O['’`ʻ]/g, "Ó")
    .replace(/o['’`ʻ]/g, "ó")
    .replace(/G['’`ʻ]/g, "Ǵ")
    .replace(/g['’`ʻ]/g, "ǵ")
    .replace(/CH/g, "Ç")
    .replace(/Ch/g, "Ç")
    .replace(/ch/g, "ç")
    .replace(/SH/g, "Ş")
    .replace(/Sh/g, "Ş")
    .replace(/sh/g, "ş");

  return s;
}

const REACTION_KEYS = [
  { key: "smile", emoji: "😄" },
  { key: "like", emoji: "👍" },
  { key: "heart", emoji: "❤️" },
  { key: "wow", emoji: "😮" },
  { key: "sad", emoji: "😢" },
  { key: "fire", emoji: "🔥" }
];

const REGIONS_DATA = [
  { id: "uzbekistan", uz_lat: "Ózbekiston (Respublika)", uz_cyr: "Ўзбекистон (Республика)", ru: "Узбекистан (Республика)", districts: [] },
  {
    id: "toshkent_shahar",
    uz_lat: "Toşkent şahri", uz_cyr: "Тошкент шаҳри", ru: "г. Ташкент",
    districts: [
      { uz_lat: "Bektemir tumani", uz_cyr: "Бектемир тумани", ru: "Бектемирский район" },
      { uz_lat: "Çilonzor tumani", uz_cyr: "Чилонзор тумани", ru: "Чиланзарский район" },
      { uz_lat: "Mirobod tumani", uz_cyr: "Миробод тумани", ru: "Мирабадский район" },
      { uz_lat: "Mirzo Ulug'bek tumani", uz_cyr: "Мирзо Улуғбек тумани", ru: "Мирзо-Улугбекский район" },
      { uz_lat: "Olmazor tumani", uz_cyr: "Олмазор тумани", ru: "Алмазарский район" },
      { uz_lat: "Sergeli tumani", uz_cyr: "Сергели тумани", ru: "Сергелийский район" },
      { uz_lat: "Şayxontohur tumani", uz_cyr: "Шайхонтоҳур тумани", ru: "Шайхантахурский район" },
      { uz_lat: "Uçtepa tumani", uz_cyr: "Учтепа тумани", ru: "Учтепинский район" },
      { uz_lat: "Yakkasaroy tumani", uz_cyr: "Яккасарой тумани", ru: "Яккасарайский район" },
      { uz_lat: "Yangihayot tumani", uz_cyr: "Янгиҳаёт тумани", ru: "Янгихаётский район" },
      { uz_lat: "Yaşnobod tumani", uz_cyr: "Яшнобод тумани", ru: "Яшнабадский район" },
      { uz_lat: "Yunusobod tumani", uz_cyr: "Юнусобод тумани", ru: "Юнусабадский район" }
    ]
  },
  {
    id: "toshkent_viloyat",
    uz_lat: "Toşkent viloyati", uz_cyr: "Тошкент вилояти", ru: "Ташкентская область",
    districts: [
      { uz_lat: "Nurafşon şahri", uz_cyr: "Нурафшон шаҳри", ru: "г. Нурафшан" },
      { uz_lat: "Angren şahri", uz_cyr: "Ангрен шаҳри", ru: "г. Ангрен" },
      { uz_lat: "Bekobod şahri", uz_cyr: "Бекобод шаҳри", ru: "г. Бекабад" },
      { uz_lat: "Çirçiq şahri", uz_cyr: "Чирчиқ шаҳри", ru: "г. Чирчик" },
      { uz_lat: "Olmaliq şahri", uz_cyr: "Олмалиқ шаҳри", ru: "г. Алмалык" },
      { uz_lat: "Ohańaron şahri", uz_cyr: "Оҳангарон шаҳри", ru: "г. Ахангаран" },
      { uz_lat: "Yangiyól şahri", uz_cyr: "Янгийўл шаҳри", ru: "г. Янгиюль" },
      { uz_lat: "Bóka tumani", uz_cyr: "Бўка тумани", ru: "Букинский район" },
      { uz_lat: "Bóstonliq tumani", uz_cyr: "Бўстонлиқ тумани", ru: "Бостанлыкский район" },
      { uz_lat: "Çinoz tumani", uz_cyr: "Чиноз тумани", ru: "Чиназский район" },
      { uz_lat: "Qibray tumani", uz_cyr: "Қибрай тумани", ru: "Кибрайский район" },
      { uz_lat: "Oqqórǵon tumani", uz_cyr: "Оққўрғон тумани", ru: "Аккурганский район" },
      { uz_lat: "Parkent tumani", uz_cyr: "Паркент тумани", ru: "Паркентский район" },
      { uz_lat: "Piskent tumani", uz_cyr: "Пискент тумани", ru: "Пскентский район" },
      { uz_lat: "Quyi Çirçiq tumani", uz_cyr: "Қуйи Чирчиқ тумани", ru: "Куйичирчикский район" },
      { uz_lat: "Órta Çirçiq tumani", uz_cyr: "Ўрта Чирчиқ тумани", ru: "Уртачирчикский район" },
      { uz_lat: "Yuqori Çirçiq tumani", uz_cyr: "Юқори Чирчиқ тумани", ru: "Юкоричирчикский район" },
      { uz_lat: "Zangiota tumani", uz_cyr: "Зангиота тумани", ru: "Зангиатинский район" }
    ]
  },
  {
    id: "andijon",
    uz_lat: "Andijon viloyati", uz_cyr: "Андижон вилояти", ru: "Андижанская область",
    districts: [
      { uz_lat: "Andijon şahri", uz_cyr: "Андижон шаҳри", ru: "г. Андижан" },
      { uz_lat: "Xonobod şahri", uz_cyr: "Хонобод шаҳри", ru: "г. Ханабад" },
      { uz_lat: "Asaka tumani", uz_cyr: "Асака тумани", ru: "Асакинский район" },
      { uz_lat: "Baliqçi tumani", uz_cyr: "Балиқчи тумани", ru: "Балыкчинский район" },
      { uz_lat: "Bóston tumani", uz_cyr: "Бўстон тумани", ru: "Бостанский район" },
      { uz_lat: "Buloqboşi tumani", uz_cyr: "Булоқбоши тумани", ru: "Булакбашинский район" },
      { uz_lat: "Izboskan tumani", uz_cyr: "Избоскан тумани", ru: "Избасканский район" },
      { uz_lat: "Jalaquduq tumani", uz_cyr: "Жалақудуқ тумани", ru: "Джалакудукский район" },
      { uz_lat: "Marhamat tumani", uz_cyr: "Марҳамат тумани", ru: "Мархаматский район" },
      { uz_lat: "Oltinkól tumani", uz_cyr: "Олтинкўл тумани", ru: "Алтынкульский район" },
      { uz_lat: "Paxtaobod tumani", uz_cyr: "Пахтаобод тумани", ru: "Пахтаабадский район" },
      { uz_lat: "Qóŕontepa tumani", uz_cyr: "Қўрғонтепа тумани", ru: "Кургантепинский район" },
      { uz_lat: "Şahrixon tumani", uz_cyr: "Шаҳрихон тумани", ru: "Шахриханский район" },
      { uz_lat: "Uluǵnor tumani", uz_cyr: "Улуғнор тумани", ru: "Улугнорский район" },
      { uz_lat: "Xójaobod tumani", uz_cyr: "Хўжаобод тумани", ru: "Ходжаабадский район" }
    ]
  },
  {
    id: "buxoro",
    uz_lat: "Buxoro viloyati", uz_cyr: "Бухоро вилояти", ru: "Бухарская область",
    districts: [
      { uz_lat: "Buxoro şahri", uz_cyr: "Бухоро шаҳри", ru: "г. Бухара" },
      { uz_lat: "Kogon şahri", uz_cyr: "Когон шаҳри", ru: "г. Каган" },
      { uz_lat: "Ǵijduvon tumani", uz_cyr: "Ғиждувон тумани", ru: "Гиждуванский район" },
      { uz_lat: "Jondor tumani", uz_cyr: "Жондор тумани", ru: "Жондорский район" },
      { uz_lat: "Kogon tumani", uz_cyr: "Когон тумани", ru: "Каганский район" },
      { uz_lat: "Olot tumani", uz_cyr: "Олот тумани", ru: "Алатский район" },
      { uz_lat: "Peşku tumani", uz_cyr: "Пешку тумани", ru: "Пешкунский район" },
      { uz_lat: "Qorakól tumani", uz_cyr: "Қоракўл тумани", ru: "Каракульский район" },
      { uz_lat: "Qorovulbozor tumani", uz_cyr: "Қоровулбозор тумани", ru: "Караулбазарский район" },
      { uz_lat: "Romitan tumani", uz_cyr: "Ромитан тумани", ru: "Ромитанский район" },
      { uz_lat: "Şofirkon tumani", uz_cyr: "Шофиркон тумани", ru: "Шафирканский район" },
      { uz_lat: "Vobkent tumani", uz_cyr: "Вобкент тумани", ru: "Вабкентский район" }
    ]
  },
  {
    id: "fargona",
    uz_lat: "Farǵona viloyati", uz_cyr: "Фарғона вилояти", ru: "Ферганская область",
    districts: [
      { uz_lat: "Farǵona şahri", uz_cyr: "Фарғона шаҳри", ru: "г. Фергана" },
      { uz_lat: "Qóqon şahri", uz_cyr: "Қўқон шаҳри", ru: "г. Коканд" },
      { uz_lat: "Marǵilon şahri", uz_cyr: "Марғилон шаҳри", ru: "г. Маргилан" },
      { uz_lat: "Quvasoy şahri", uz_cyr: "Қувасой шаҳри", ru: "г. Кувасай" },
      { uz_lat: "Baǵdod tumani", uz_cyr: "Бағдод тумани", ru: "Багдадский район" },
      { uz_lat: "Beşariq tumani", uz_cyr: "Бешариқ тумани", ru: "Бешарыкский район" },
      { uz_lat: "Buvayda tumani", uz_cyr: "Бувайда тумани", ru: "Бувайдинский район" },
      { uz_lat: "Dańara tumani", uz_cyr: "Данғара тумани", ru: "Дангаринский район" },
      { uz_lat: "Furqat tumani", uz_cyr: "Фурқат тумани", ru: "Фуркатский район" },
      { uz_lat: "Oltiariq tumani", uz_cyr: "Олтиариқ тумани", ru: "Алтыарыкский район" },
      { uz_lat: "Qóştepa tumani", uz_cyr: "Қўштепа тумани", ru: "Куштепинский район" },
      { uz_lat: "Quva tumani", uz_cyr: "Қува тумани", ru: "Кувинский район" },
      { uz_lat: "Rişton tumani", uz_cyr: "Риштон тумани", ru: "Риштанский район" },
      { uz_lat: "Sóx tumani", uz_cyr: "Сўх тумани", ru: "Сохский район" },
      { uz_lat: "Toşloq tumani", uz_cyr: "Тошлоқ тумани", ru: "Ташлакский район" },
      { uz_lat: "Uçkóprik tumani", uz_cyr: "Учкўприк тумани", ru: "Учкуприкский район" },
      { uz_lat: "Ózbekiston tumani", uz_cyr: "Ўзбекистон тумани", ru: "Узбекистанский район" },
      { uz_lat: "Yozyovon tumani", uz_cyr: "Ёзёвон тумани", ru: "Язъяванский район" }
    ]
  },
  {
    id: "jizzax",
    uz_lat: "Jizzax viloyati", uz_cyr: "Жиззах вилояти", ru: "Джизакская область",
    districts: [
      { uz_lat: "Jizzax şahri", uz_cyr: "Жиззах шаҳри", ru: "г. Джизак" },
      { uz_lat: "Arnasoy tumani", uz_cyr: "Арнасой тумани", ru: "Арнасайский район" },
      { uz_lat: "Baxmal tumani", uz_cyr: "Бахмал тумани", ru: "Бахмальский район" },
      { uz_lat: "Dóstlik tumani", uz_cyr: "Дўстлик тумани", ru: "Дустликский район" },
      { uz_lat: "Foriş tumani", uz_cyr: "Фориш тумани", ru: "Фаришский район" },
      { uz_lat: "Ǵallaorol tumani", uz_cyr: "Ғаллаорол тумани", ru: "Галляаральский район" },
      { uz_lat: "Mirzaçól tumani", uz_cyr: "Мирзачўл тумани", ru: "Мирзачульский район" },
      { uz_lat: "Paxtakor tumani", uz_cyr: "Пахтакор тумани", ru: "Пахтакорский район" },
      { uz_lat: "Şarof Raşidov tumani", uz_cyr: "Шароф Рашидов тумани", ru: "Шараф-Рашидовский район" },
      { uz_lat: "Yangiobod tumani", uz_cyr: "Янгиобод тумани", ru: "Янгиабадский район" },
      { uz_lat: "Zafarobod tumani", uz_cyr: "Зафаробод тумани", ru: "Зафарабадский район" },
      { uz_lat: "Zarbdor tumani", uz_cyr: "Зарбдор тумани", ru: "Зарбдарский район" },
      { uz_lat: "Zomin tumani", uz_cyr: "Зомин тумани", ru: "Зааминский район" }
    ]
  },
  {
    id: "namangan",
    uz_lat: "Namangan viloyati", uz_cyr: "Наманган вилояти", ru: "Наманганская область",
    districts: [
      { uz_lat: "Namangan şahri", uz_cyr: "Наманган шаҳри", ru: "г. Наманган" },
      { uz_lat: "Çortoq tumani", uz_cyr: "Чортоқ тумани", ru: "Чартакский район" },
      { uz_lat: "Çust tumani", uz_cyr: "Чуст тумани", ru: "Чустский район" },
      { uz_lat: "Kosonsoy tumani", uz_cyr: "Косонсой тумани", ru: "Касансайский район" },
      { uz_lat: "Mińbuloq tumani", uz_cyr: "Мингбулоқ тумани", ru: "Мингбулакский район" },
      { uz_lat: "Norin tumani", uz_cyr: "Норин тумани", ru: "Нарынский район" },
      { uz_lat: "Pop tumani", uz_cyr: "Поп тумани", ru: "Папский район" },
      { uz_lat: "Tóraqórǵon tumani", uz_cyr: "Тўрақўрғон тумани", ru: "Туракурганский район" },
      { uz_lat: "Uçqórǵon tumani", uz_cyr: "Учқўрғон тумани", ru: "Учкурганский район" },
      { uz_lat: "Uyçi tumani", uz_cyr: "Уйчи тумани", ru: "Уйчинский район" },
      { uz_lat: "Yangiqórǵon tumani", uz_cyr: "Янгиқўрғон тумани", ru: "Янгикурганский район" }
    ]
  },
  {
    id: "navoiy",
    uz_lat: "Navoiy viloyati", uz_cyr: "Навоий вилояти", ru: "Навоийская область",
    districts: [
      { uz_lat: "Navoiy şahri", uz_cyr: "Навоий шаҳри", ru: "г. Навои" },
      { uz_lat: "Zarafşon şahri", uz_cyr: "Зарафшон шаҳри", ru: "г. Зарафшан" },
      { uz_lat: "Ǵózǵon şahri", uz_cyr: "Ғозғон шаҳри", ru: "г. Газган" },
      { uz_lat: "Karmana tumani", uz_cyr: "Кармана тумани", ru: "Карманинский район" },
      { uz_lat: "Konimex tumani", uz_cyr: "Конимех тумани", ru: "Канимехский район" },
      { uz_lat: "Navbahor tumani", uz_cyr: "Навбаҳор тумани", ru: "Навбахорский район" },
      { uz_lat: "Nurota tumani", uz_cyr: "Нурота тумани", ru: "Нуратинский район" },
      { uz_lat: "Qiziltepa tumani", uz_cyr: "Қизилтепа тумани", ru: "Кызылтепинский район" },
      { uz_lat: "Tomdi tumani", uz_cyr: "Томди тумани", ru: "Тамдынский район" },
      { uz_lat: "Uçquduq tumani", uz_cyr: "Учқудуқ тумани", ru: "Учкудукский район" },
      { uz_lat: "Xatirçi tumani", uz_cyr: "Хатирчи тумани", ru: "Хатырчинский район" }
    ]
  },
  {
    id: "qashqadaryo",
    uz_lat: "Qaşqadaryo viloyati", uz_cyr: "Қашқадарё вилояти", ru: "Кашкадарьинская область",
    districts: [
      { uz_lat: "Qarşi şahri", uz_cyr: "Қарши шаҳри", ru: "г. Карши" },
      { uz_lat: "Şahrisabz şahri", uz_cyr: "Шаҳрисабз шаҳри", ru: "г. Шахрисабз" },
      { uz_lat: "Çiroqçi tumani", uz_cyr: "Чироқчи тумани", ru: "Чиракчинский район" },
      { uz_lat: "Dehqonobod tumani", uz_cyr: "Деҳқонобод тумани", ru: "Дехканабадский район" },
      { uz_lat: "Ǵuzor tumani", uz_cyr: "Ғузор тумани", ru: "Гузарский район" },
      { uz_lat: "Kasbi tumani", uz_cyr: "Касби тумани", ru: "Касбийский район" },
      { uz_lat: "Kitob tumani", uz_cyr: "Китоб тумани", ru: "Китабский район" },
      { uz_lat: "Kókdale tumani", uz_cyr: "Кўкдала тумани", ru: "Кукдалинский район" },
      { uz_lat: "Koson tumani", uz_cyr: "Косон тумани", ru: "Касанский район" },
      { uz_lat: "Mirişkor tumani", uz_cyr: "Миришкор тумани", ru: "Миришкорский район" },
      { uz_lat: "Muborak tumani", uz_cyr: "Муборак тумани", ru: "Мубарекский район" },
      { uz_lat: "Nişon tumani", uz_cyr: "Нишон тумани", ru: "Нишанский район" },
      { uz_lat: "Qamaşi tumani", uz_cyr: "Қамаши тумани", ru: "Камашинский район" },
      { uz_lat: "Yakkaboǵ tumani", uz_cyr: "Яккабоғ тумани", ru: "Яккабагский район" }
    ]
  },
  {
    id: "qoraqalpogiston",
    uz_lat: "Qoraqalpóǵiston Respublikasi", uz_cyr: "Қорақалпоғистон Республикаси", ru: "Республика Каракалпакстан",
    districts: [
      { uz_lat: "Nukus şahri", uz_cyr: "Нукус шаҳри", ru: "г. Нукус" },
      { uz_lat: "Amudaryo tumani", uz_cyr: "Амударё тумани", ru: "Амударьинский район" },
      { uz_lat: "Beruniy tumani", uz_cyr: "Беруний тумани", ru: "Берунийский район" },
      { uz_lat: "Bózatóv tumani", uz_cyr: "Бўзатов тумани", ru: "Бозатауский район" },
      { uz_lat: "Çimboy tumani", uz_cyr: "Чимбой тумани", ru: "Чимбайский район" },
      { uz_lat: "Ellikqal'a tumani", uz_cyr: "Элликқалъа тумани", ru: "Элликкалинский район" },
      { uz_lat: "Kegeyli tumani", uz_cyr: "Кегейли тумани", ru: "Кегейлийский район" },
      { uz_lat: "Móynoq tumani", uz_cyr: "Мўйноқ тумани", ru: "Муйнакский район" },
      { uz_lat: "Qanlikól tumani", uz_cyr: "Қонликўл тумани", ru: "Канлыкульский район" },
      { uz_lat: "Qóńirot tumani", uz_cyr: "Қўнғирот тумани", ru: "Кунградский район" },
      { uz_lat: "Qorao'zak tumani", uz_cyr: "Қораўзак тумани", ru: "Караузякский район" },
      { uz_lat: "Şumanay tumani", uz_cyr: "Шуманай тумани", ru: "Шуманайский район" },
      { uz_lat: "Taxiatosh tumani", uz_cyr: "Тахиатош тумани", ru: "Тахиаташский район" },
      { uz_lat: "Taxtakópir tumani", uz_cyr: "Тахтакўпир тумани", ru: "Тахтакупырский район" },
      { uz_lat: "Tórtkól tumani", uz_cyr: "Тўрткўл тумани", ru: "Турткульский район" },
      { uz_lat: "Xójayli tumani", uz_cyr: "Хўжайли тумани", ru: "Ходжейлийский район" }
    ]
  },
  {
    id: "samarqand",
    uz_lat: "Samarqand viloyati", uz_cyr: "Самарқанд вилояти", ru: "Самаркандская область",
    districts: [
      { uz_lat: "Samarqand şahri", uz_cyr: "Самарқанд шаҳри", ru: "г. Самарканд" },
      { uz_lat: "Kattaqórǵon şahri", uz_cyr: "Каттақўрғон шаҳри", ru: "г. Каттакурган" },
      { uz_lat: "Buluńur tumani", uz_cyr: "Булунғур тумани", ru: "Булунгурский район" },
      { uz_lat: "Iştixon tumani", uz_cyr: "Иштихон тумани", ru: "Иштыханский район" },
      { uz_lat: "Jomboy tumani", uz_cyr: "Жомбой тумани", ru: "Джамбайский район" },
      { uz_lat: "Narpay tumani", uz_cyr: "Нарпай тумани", ru: "Нарпайский район" },
      { uz_lat: "Nurobod tumani", uz_cyr: "Нуробод тумани", ru: "Нурабадский район" },
      { uz_lat: "Oqdaryo tumani", uz_cyr: "Оқдарё тумани", ru: "Акдарьинский район" },
      { uz_lat: "Pastdarǵom tumani", uz_cyr: "Пастдарғом тумани", ru: "Пастдаргомский район" },
      { uz_lat: "Paxtaçi tumani", uz_cyr: "Пахтачи тумани", ru: "Пахтачийский район" },
      { uz_lat: "Payariq tumani", uz_cyr: "Пайариқ тумани", ru: "Пайарыкский район" },
      { uz_lat: "Qóşrabot tumani", uz_cyr: "Қўшработ тумани", ru: "Кушрабадский район" },
      { uz_lat: "Toyloq tumani", uz_cyr: "Тойлоқ тумани", ru: "Тайлакский район" },
      { uz_lat: "Urgut tumani", uz_cyr: "Ургут тумани", ru: "Ургутский район" }
    ]
  },
  {
    id: "sirdaryo",
    uz_lat: "Sirdaryo viloyati", uz_cyr: "Сирдарё вилояти", ru: "Сырдарьинская область",
    districts: [
      { uz_lat: "Guliston şahri", uz_cyr: "Гулистон шаҳри", ru: "г. Гулистан" },
      { uz_lat: "Şirin şahri", uz_cyr: "Ширин шаҳри", ru: "г. Ширин" },
      { uz_lat: "Yangiyer şahri", uz_cyr: "Янгиер шаҳри", ru: "г. Янгиер" },
      { uz_lat: "Boyovut tumani", uz_cyr: "Боёвут тумани", ru: "Баяутский район" },
      { uz_lat: "Mirzaobod tumani", uz_cyr: "Мирзаобод тумани", ru: "Мирзаабадский район" },
      { uz_lat: "Oqoltin tumani", uz_cyr: "Оқолтин тумани", ru: "Акалтынский район" },
      { uz_lat: "Sardoba tumani", uz_cyr: "Сардоба тумани", ru: "Сардобинский район" },
      { uz_lat: "Sayxunobod tumani", uz_cyr: "Сайхунобод тумани", ru: "Сайхунабадский район" },
      { uz_lat: "Xovos tumani", uz_cyr: "Ховос тумани", ru: "Хавастский район" }
    ]
  },
  {
    id: "surxondaryo",
    uz_lat: "Surxondaryo viloyati", uz_cyr: "Сурхондарё вилояти", ru: "Сурхандарьинская область",
    districts: [
      { uz_lat: "Termiz şahri", uz_cyr: "Термиз шаҳри", ru: "г. Термез" },
      { uz_lat: "Angor tumani", uz_cyr: "Ангор тумани", ru: "Ангорский район" },
      { uz_lat: "Bandixon tumani", uz_cyr: "Бандихон тумани", ru: "Бандиханский район" },
      { uz_lat: "Boysun tumani", uz_cyr: "Бойсун тумани", ru: "Байсунский район" },
      { uz_lat: "Denov tumani", uz_cyr: "Денов тумани", ru: "Денауский район" },
      { uz_lat: "Jarqórǵon tumani", uz_cyr: "Жарқўрғон тумани", ru: "Джаркурганский район" },
      { uz_lat: "Muzrabot tumani", uz_cyr: "Музработ тумани", ru: "Музрабадский район" },
      { uz_lat: "Oltinsoy tumani", uz_cyr: "Олтинсой тумани", ru: "Алтынсайский район" },
      { uz_lat: "Qiziriq tumani", uz_cyr: "Қизириқ тумани", ru: "Кизирикский район" },
      { uz_lat: "Qumqórǵon tumani", uz_cyr: "Қумқўрғон тумани", ru: "Кумкурганский район" },
      { uz_lat: "Sariosiyo tumani", uz_cyr: "Сариосиё тумани", ru: "Сариасийский район" },
      { uz_lat: "Şerobod tumani", uz_cyr: "Шеробод тумани", ru: "Шерабадский район" },
      { uz_lat: "Şórçi tumani", uz_cyr: "Шўрчи тумани", ru: "Шурчинский район" },
      { uz_lat: "Uzun tumani", uz_cyr: "Узун тумани", ru: "Узунский район" }
    ]
  },
  {
    id: "xorazm",
    uz_lat: "Xorazm viloyati", uz_cyr: "Хоразм вилояти", ru: "Хорезмская область",
    districts: [
      { uz_lat: "Urganç şahri", uz_cyr: "Урганч шаҳри", ru: "г. Ургенч" },
      { uz_lat: "Xiva şahri", uz_cyr: "Хива шаҳри", ru: "г. Хива" },
      { uz_lat: "Boǵot tumani", uz_cyr: "Боғот тумани", ru: "Багатский район" },
      { uz_lat: "Gurlan tumani", uz_cyr: "Гурлан тумани", ru: "Гурленский район" },
      { uz_lat: "Hazorasp tumani", uz_cyr: "Ҳазорасп тумани", ru: "Хазараспский район" },
      { uz_lat: "Qóşkopir tumani", uz_cyr: "Қўшкўпир тумани", ru: "Кошкупырский район" },
      { uz_lat: "Şovot tumani", uz_cyr: "Шовот тумани", ru: "Шаватский район" },
      { uz_lat: "Tuproqqal'a tumani", uz_cyr: "Тупроққалъа тумани", ru: "Тупраккалинский район" },
      { uz_lat: "Urganç tumani", uz_cyr: "Урганч тумани", ru: "Ургенчский район" },
      { uz_lat: "Xonqa tumani", uz_cyr: "Хонқа тумани", ru: "Ханкинский район" },
      { uz_lat: "Yangiariq tumani", uz_cyr: "Янгиариқ тумани", ru: "Янгиарыкский район" },
      { uz_lat: "Yangibozor tumani", uz_cyr: "Янгибазор тумани", ru: "Янгибазарский район" }
    ]
  }
];

const I18N = {
  uz_lat: {
    all_regions: "Barça hududlar",
    all_districts: "Barça şahar / tumanlar",
    cat_all: "Barçasi",
    cat_uz: "Ózbekiston yangiliklari",
    cat_world: "Dunyo yangiliklari",
    cat_sport: "Sport yangiliklari",
    cat_local: "Xalq reportaj",
    btn_back: "Orqaga",
    reels_title: "Xalq reportajlari",
    reels_sub: "3 daqiqalik videolar (30 kun saqlanadi)",
    obj_title: "Yangi oçilgan obyektlar",
    obj_sub: "Viloyat va tuman bÓyiça saralash",
    up_title: "Reportaj yuboriş",
    up_sub: "3 daqiqagaça video reportaj (admin tasdiqlagaç çiqadi)",
    need_profile_msg: "Reportaj yuboriş uçun avval Profil bÓlimida ism, yoş va hududingizni tóldirib róyxatdan óting.",
    go_profile_btn: "Profilga ótiş",
    lbl_region: "Viloyat / Hudud",
    lbl_district: "Şahar / Tuman",
    lbl_title: "Sarlavha",
    lbl_desc: "Tavsif",
    lbl_video_file: "Video fayl tańlań (3 daqiqagaça)",
    btn_submit_rep: "Reportajni yuboriş",
    prof_title: "Profil",
    prof_sub: "Ma'lumotlaringiz va joylagan videolaringiz",
    prof_form_title: "Róyxatdan ótiş / Tahrirlaș",
    lbl_fullname: "Ism va familiya",
    lbl_age: "Yoş",
    lbl_avatar: "Profil rasmi (ixtiyoriy)",
    btn_save_profile: "Profilni saqlaş",
    my_videos_title: "Mening videolarim",
    contact_admin_title: "Admin bilan boǵlaniş",
    adm_title: "Admin panel",
    adm_sub: "Yangiliklar, reportajlar, AI, slayd, reklama, obyekt va aloqa",
    st_users: "Foydalanuvçi",
    st_news: "Yangilik",
    st_rep: "Reportaj",
    st_obj: "Obyekt",
    nav_home: "Asosiy",
    nav_reels: "Reportaj",
    nav_obj: "Obyektlar",
    nav_upload: "Yuklaş",
    nav_profile: "Profil",
    nav_admin: "Admin",
    loading: "Yuklanmoqda...",
    uploading: "Yuklanmoqda...",
    empty_news: "Hozirça yangiliklar yóq",
    empty_reels: "Bu hududda tasdiqlangan reportajlar yóq",
    empty_obj: "Bu hududda yangi obyektlar yóq",
    ad_badge: "Reklama",
    details_btn: "Batafsil",
    days_30: "30 kun saqlanadi",
    new_obj_badge: "Yangi obyekt",
    unread_label: "Yangi"
  },
  uz_cyr: {
    all_regions: "Барча ҳудудлар",
    all_districts: "Барча шаҳар / туманлар",
    cat_all: "Барчаси",
    cat_uz: "Ўзбекистон янгиликлари",
    cat_world: "Дунё янгиликлари",
    cat_sport: "Спорт янгиликлари",
    cat_local: "Халқ репортаж",
    btn_back: "Орқага",
    reels_title: "Халқ репортажлари",
    reels_sub: "3 дақиқалик видеолар (30 кун сақланади)",
    obj_title: "Янги очилган объектлар",
    obj_sub: "Вилоят ва туман бўйича саралаш",
    up_title: "Репортаж юбориш",
    up_sub: "3 дақиқагача видео репортаж (админ тасдиқлагач чиқади)",
    need_profile_msg: "Репортаж юбориш учун аввал Профил бўлимида исм, ёш ва ҳудудингизни тўлдириб рўйхатдан ўтинг.",
    go_profile_btn: "Профилга ўтиш",
    lbl_region: "Вилоят / Ҳудуд",
    lbl_district: "Шаҳар / Туман",
    lbl_title: "Сарлавҳа",
    lbl_desc: "Тавсиф",
    lbl_video_file: "Видео файл танланг (3 дақиқагача)",
    btn_submit_rep: "Репортажни юбориш",
    prof_title: "Профил",
    prof_sub: "Маълумотларингиз ва жойлаган видеоларингиз",
    prof_form_title: "Рўйхатдан ўтиш / Таҳрирлаш",
    lbl_fullname: "Исм ва фамилия",
    lbl_age: "Ёш",
    lbl_avatar: "Профил расми (ихтиёрий)",
    btn_save_profile: "Профилни сақлаш",
    my_videos_title: "Менинг видеоларим",
    contact_admin_title: "Админ билан боғланиш",
    adm_title: "Админ панел",
    adm_sub: "Янгиликлар, репортажлар, АИ, слайд, реклама, объект ва алоқа",
    st_users: "Фойдаланувчи",
    st_news: "Янгилик",
    st_rep: "Репортаж",
    st_obj: "Объект",
    nav_home: "Асосий",
    nav_reels: "Репортаж",
    nav_obj: "Объектлар",
    nav_upload: "Юклаш",
    nav_profile: "Профил",
    nav_admin: "Админ",
    loading: "Юкланмоқда...",
    uploading: "Юкланмоқда...",
    empty_news: "Ҳозирча янгиликлар йўқ",
    empty_reels: "Бу ҳудудда тасдиқланган репортажлар йўқ",
    empty_obj: "Бу ҳудудда янги объектлар йўқ",
    ad_badge: "Реклама",
    details_btn: "Батафсил",
    days_30: "30 кун сақланади",
    new_obj_badge: "Янги объект",
    unread_label: "Янги"
  },
  ru: {
    all_regions: "Все регионы",
    all_districts: "Все города / районы",
    cat_all: "Все",
    cat_uz: "Узбекистон янгиликлари",
    cat_world: "Дунё янгиликлари",
    cat_sport: "Новости спорта",
    cat_local: "Народный репортаж",
    btn_back: "Назад",
    reels_title: "Народные репортажи",
    reels_sub: "Видео до 3 минут (хранятся 30 дней)",
    obj_title: "Новые объекты",
    obj_sub: "Фильтр по области и району",
    up_title: "Отправить репортаж",
    up_sub: "Видео до 3 минут (появляется после одобрения админа)",
    need_profile_msg: "Чтобы отправить репортаж, заполните имя, возраст и регион в разделе Профиль.",
    go_profile_btn: "Перейти в Профиль",
    lbl_region: "Область / Регион",
    lbl_district: "Город / Район",
    lbl_title: "Заголовок",
    lbl_desc: "Описание",
    lbl_video_file: "Выберите видео (до 3 минут)",
    btn_submit_rep: "Отправить репортаж",
    prof_title: "Профиль",
    prof_sub: "Ваши данные и загруженные видео",
    prof_form_title: "Регистрация / Редактирование",
    lbl_fullname: "Имя и фамилия",
    lbl_age: "Возраст",
    lbl_avatar: "Фото профиля (необязательно)",
    btn_save_profile: "Сохранить профиль",
    my_videos_title: "Мои видео",
    contact_admin_title: "Связь с админом",
    adm_title: "Админ панель",
    adm_sub: "Новости, репортажи, ИИ, слайды, реклама, объекты и контакты",
    st_users: "Пользователи",
    st_news: "Новости",
    st_rep: "Репортажи",
    st_obj: "Объекты",
    nav_home: "Главная",
    nav_reels: "Репортаж",
    nav_obj: "Объекты",
    nav_upload: "Загрузить",
    nav_profile: "Профиль",
    nav_admin: "Админ",
    loading: "Загрузка...",
    uploading: "Загрузка...",
    empty_news: "Пока новостей нет",
    empty_reels: "В этом регионе одобренных репортажей нет",
    empty_obj: "В этом регионе новых объектов нет",
    ad_badge: "Реклама",
    details_btn: "Подробнее",
    days_30: "Хранится 30 дней",
    new_obj_badge: "Новый объект",
    unread_label: "Новое"
  }
};

// O'ZBEK LOTIN <-> KIRILL TRANSLITERATSIYA (Ş, Ç, Ó, Ǵ harflari bilan)
const LAT_TO_CYR = {
  "ç": "ч", "ş": "ш", "ó": "ў", "ǵ": "ғ",
  "Ç": "Ч", "Ş": "Ш", "Ó": "Ў", "Ǵ": "Ғ",
  "ch": "ч", "sh": "ш", "o'": "ў", "g'": "ғ", "yo": "ё", "yu": "ю", "ya": "я", "ye": "е",
  "Ch": "Ч", "Sh": "Ш", "O'": "Ў", "G'": "Ғ", "Yo": "Ё", "Yu": "Ю", "Ya": "Я", "Ye": "Е",
  "CH": "Ч", "SH": "Ш", "YO": "Ё", "YU": "Ю", "YA": "Я", "YE": "Е",
  "a": "а", "b": "б", "d": "д", "e": "э", "f": "ф", "g": "г", "h": "ҳ", "i": "и", "j": "ж",
  "k": "к", "l": "л", "m": "м", "n": "н", "o": "о", "p": "п", "q": "қ", "r": "р", "s": "с",
  "t": "т", "u": "у", "v": "в", "x": "х", "y": "й", "z": "з", "'": "ъ",
  "A": "А", "B": "Б", "D": "Д", "E": "Э", "F": "Ф", "G": "Г", "H": "Ҳ", "I": "И", "J": "Ж",
  "K": "К", "L": "Л", "M": "М", "N": "Н", "O": "О", "P": "П", "Q": "Қ", "R": "Р", "S": "С",
  "T": "Т", "U": "У", "V": "В", "X": "Х", "Y": "Й", "Z": "З"
};

const CYR_TO_LAT = {
  "а": "a", "б": "b", "в": "v", "г": "g", "д": "d", "е": "e", "ё": "yo", "ж": "j",
  "з": "z", "и": "i", "й": "y", "к": "k", "л": "l", "м": "m", "н": "n", "о": "o",
  "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ф": "f", "х": "x", "ц": "ts",
  "ч": "ç", "ш": "ş", "щ": "şç", "ъ": "'", "ы": "i", "ь": "", "э": "e", "ю": "yu", "я": "ya",
  "ў": "ó", "қ": "q", "ғ": "ǵ", "ҳ": "h",
  "А": "A", "Б": "B", "В": "V", "Г": "G", "Д": "D", "Е": "E", "Ё": "Yo", "Ж": "J",
  "З": "Z", "И": "I", "Й": "Y", "К": "K", "Л": "L", "М": "M", "Н": "N", "О": "O",
  "П": "P", "Р": "R", "С": "S", "Т": "T", "У": "U", "Ф": "F", "Х": "X", "Ц": "Ts",
  "Ч": "Ç", "Ш": "Ş", "Щ": "Şç", "Ъ": "'", "Ы": "I", "Ь": "", "Э": "E", "Ю": "Yu", "Я": "Ya",
  "Ў": "Ó", "Қ": "Q", "Ғ": "Ǵ", "Ҳ": "H"
};

function latinToCyrillic(str = "") {
  if (!str) return "";
  const norm = toNewUzLatin(str);
  let res = norm;
  const multiKeys = [
    "o'", "g'", "sh", "ch", "yo", "yu", "ya", "ye",
    "O'", "G'", "Sh", "Ch", "Yo", "Yu", "Ya", "Ye",
    "SH", "CH", "YO", "YU", "YA", "YE"
  ];
  for (const k of multiKeys) {
    res = res.split(k).join(LAT_TO_CYR[k]);
  }
  return res.split("").map((ch) => (Object.prototype.hasOwnProperty.call(LAT_TO_CYR, ch) ? LAT_TO_CYR[ch] : ch)).join("");
}

function cyrillicToLatin(str = "") {
  if (!str) return "";
  const rawLat = decodeHtmlEntities(str)
    .split("")
    .map((ch) => (Object.prototype.hasOwnProperty.call(CYR_TO_LAT, ch) ? CYR_TO_LAT[ch] : ch))
    .join("");
  return toNewUzLatin(rawLat);
}

function hasCyrillic(str = "") {
  return /[а-яёўқғҳА-ЯЁЎҚҒҲ]/.test(str || "");
}

function hasRussianSpecificLetters(str = "") {
  return /[ыэюяёцщъьЫЭЮЯЁЦЩЪЬ]/.test(str || "");
}

// Tashqi tarjima API orqali matnni tarjima qilish (uz -> ru yoki boshqa til -> uz/ru)
async function translateTextApi(text, sourceLang = "uz", targetLang = "ru") {
  const clean = decodeHtmlEntities(text);
  if (!clean) return "";

  const cacheKey = `${sourceLang}->${targetLang}:${clean}`;
  if (RU_TRANSLATION_CACHE[cacheKey]) {
    const cachedClean = decodeHtmlEntities(RU_TRANSLATION_CACHE[cacheKey]);
    RU_TRANSLATION_CACHE[cacheKey] = cachedClean;
    saveRuCache();
    return cachedClean;
  }

  const chunks = [];
  const maxLen = 420;
  let rest = clean;
  while (rest.length > maxLen) {
    let splitAt = rest.lastIndexOf(". ", maxLen);
    if (splitAt < 80) splitAt = rest.lastIndexOf(" ", maxLen);
    if (splitAt < 1) splitAt = maxLen;
    chunks.push(rest.slice(0, splitAt + 1).trim());
    rest = rest.slice(splitAt + 1).trim();
  }
  if (rest) chunks.push(rest);

  const translatedParts = [];
  for (const part of chunks) {
    if (!part) continue;
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(part)}&langpair=${sourceLang}|${targetLang}`;
      const resp = await fetch(url);
      const data = await resp.json();
      const tr = decodeHtmlEntities(data?.responseData?.translatedText || "");
      if (tr && !tr.toUpperCase().includes("MYMEMORY WARNING")) {
        translatedParts.push(tr);
      } else {
        translatedParts.push(part);
      }
    } catch (_) {
      translatedParts.push(part);
    }
  }

  const finalStr = decodeHtmlEntities(translatedParts.join(" ").trim() || clean);
  RU_TRANSLATION_CACHE[cacheKey] = finalStr;
  saveRuCache();
  return finalStr;
}

// Bitta matn (lotin yoki kirillda kiritilsa ham) 3 tilda (ÓZB, ЎЗБ, РУС) qaytariladi
function resolveThreeLangText(sourceText = "", explicitRuText = "") {
  const cleanSrc = decodeHtmlEntities(sourceText);
  const cleanRu = decodeHtmlEntities(explicitRuText);
  const isCyr = hasCyrillic(cleanSrc);

  const uzLat = toNewUzLatin(isCyr ? cyrillicToLatin(cleanSrc) : cleanSrc);
  const uzCyr = isCyr ? cleanSrc : latinToCyrillic(cleanSrc);

  let ru = cleanRu;
  if (!ru) {
    const cacheKey = `uz->ru:${uzLat}`;
    ru = decodeHtmlEntities(RU_TRANSLATION_CACHE[cacheKey] || uzCyr);
  }

  return { uz_lat: uzLat, uz_cyr: uzCyr, ru };
}

function getDisplayTextByLang(item, fieldPrefix) {
  const uzRaw = item[`${fieldPrefix}_uz`] || "";
  const ruRaw = item[`${fieldPrefix}_ru`] || "";
  const pack = resolveThreeLangText(uzRaw, ruRaw);
  if (currentLang === "uz_cyr") return pack.uz_cyr;
  if (currentLang === "ru") return pack.ru;
  return pack.uz_lat;
}

// Yangiliklarda `РУС` tanlanganda `title_ru` / `content_ru` bo'sh bo'lsa avtomatik tarjima qilib ko'rsatish
async function hydrateRussianTranslationsForItems(items = []) {
  if (currentLang !== "ru" || !Array.isArray(items) || !items.length) return;

  const targets = items.slice(0, 15);
  await Promise.all(
    targets.map(async (item) => {
      const uzTitle = decodeHtmlEntities(item.title_uz || "");
      const uzContent = decodeHtmlEntities(item.content_uz || "");
      const curRuTitle = decodeHtmlEntities(item.title_ru || "");
      const curRuContent = decodeHtmlEntities(item.content_ru || "");

      const uzLatTitle = hasCyrillic(uzTitle) ? cyrillicToLatin(uzTitle) : toNewUzLatin(uzTitle);
      const uzLatContent = hasCyrillic(uzContent) ? cyrillicToLatin(uzContent) : toNewUzLatin(uzContent);

      if (!curRuTitle && uzLatTitle && !hasRussianSpecificLetters(curRuTitle)) {
        const trTitle = await translateTextApi(uzLatTitle, "uz", "ru");
        if (trTitle && trTitle !== uzLatTitle) {
          item.title_ru = trTitle;
        }
      }

      if (!curRuContent && uzLatContent && !hasRussianSpecificLetters(curRuContent)) {
        const trContent = await translateTextApi(uzLatContent, "uz", "ru");
        if (trContent && trContent !== uzLatContent) {
          item.content_ru = trContent;
        }
      }
    })
  );
}

// AI qayta yozish va tarjima (Edge Function orqali kirillni lotinga o'girmasdan, zaxira rejim bilan)
async function runAiRewrite() {
  const rawEl = document.getElementById("ai-raw-input");
  const titleUzEl = document.getElementById("adm-news-title-uz");
  const contentUzEl = document.getElementById("adm-news-content-uz");
  const titleRuEl = document.getElementById("adm-news-title-ru");
  const contentRuEl = document.getElementById("adm-news-content-ru");

  const rawText = decodeHtmlEntities(rawEl?.value || "");
  if (!rawText) {
    alert("Avval AI maydoniga matn tashlang!");
    return;
  }

  const aiBtn = document.querySelector(".ai-box button");
  const oldLabel = aiBtn ? aiBtn.textContent : "";
  if (aiBtn) {
    aiBtn.disabled = true;
    aiBtn.textContent = "AI tayyorlamoqda...";
  }

  try {
    if (AI_REWRITE_ENDPOINT) {
      const resp = await fetch(AI_REWRITE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ text: rawText })
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || "AI xizmatidan javob kelmadi");
      }

      const titleUz = decodeHtmlEntities(data.title_uz || "");
      const contentUz = decodeHtmlEntities(data.content_uz || "");
      const titleRu = decodeHtmlEntities(data.title_ru || "");
      const contentRu = decodeHtmlEntities(data.content_ru || "");

      if (titleUzEl && titleUz) titleUzEl.value = titleUz;
      if (contentUzEl && contentUz) contentUzEl.value = contentUz;
      if (titleRuEl && titleRu) titleRuEl.value = titleRu;
      if (contentRuEl && contentRu) contentRuEl.value = contentRu;

      const keyTitle = hasCyrillic(titleUz) ? cyrillicToLatin(titleUz) : toNewUzLatin(titleUz);
      const keyBody = hasCyrillic(contentUz) ? cyrillicToLatin(contentUz) : toNewUzLatin(contentUz);
      if (keyTitle && titleRu) RU_TRANSLATION_CACHE[`uz->ru:${keyTitle}`] = titleRu;
      if (keyBody && contentRu) RU_TRANSLATION_CACHE[`uz->ru:${keyBody}`] = contentRu;
      saveRuCache();

      alert("Matn AI orqali kirill va rus tillariga tayyorlandi!");
      return;
    }

    // Zaxira rejim: kirillni lotinga majburan o'girmasdan sarlavha va matnga ajratish
    const inputIsCyrillic = hasCyrillic(rawText);
    const lines = rawText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);

    let finalTitle = "";
    let finalBody = "";

    if (lines.length >= 2) {
      finalTitle = lines[0];
      finalBody = lines.slice(1).join("\n\n");
    } else {
      const sentences = rawText.match(/[^.!?]+[.!?]?/g) || [rawText];
      finalTitle = (sentences[0] || rawText).replace(/[.!?]+$/, "").trim();
      finalBody = sentences.length > 1 ? sentences.slice(1).join(" ").trim() : rawText;
    }

    if (titleUzEl) titleUzEl.value = finalTitle;
    if (contentUzEl) contentUzEl.value = finalBody;

    const latForRuTitle = inputIsCyrillic ? cyrillicToLatin(finalTitle) : toNewUzLatin(finalTitle);
    const latForRuBody = inputIsCyrillic ? cyrillicToLatin(finalBody) : toNewUzLatin(finalBody);

    const ruTitle = await translateTextApi(latForRuTitle, "uz", "ru");
    const ruBody = await translateTextApi(latForRuBody, "uz", "ru");

    if (titleRuEl) titleRuEl.value = ruTitle;
    if (contentRuEl) contentRuEl.value = ruBody;

    RU_TRANSLATION_CACHE[`uz->ru:${latForRuTitle}`] = ruTitle;
    RU_TRANSLATION_CACHE[`uz->ru:${latForRuBody}`] = ruBody;
    saveRuCache();

    alert("Matn kirill/asl holatida tayyorlandi!");
  } catch (err) {
    alert("Xato: " + err.message);
  } finally {
    if (aiBtn) {
      aiBtn.disabled = false;
      aiBtn.textContent = oldLabel || "AI orqali tayyorlash";
    }
  }
}

// Sana va aniq vaqtni birga formatlash: "12:33 / 17.12.2026"
function formatExactDateTime(dateInput) {
  const d = new Date(dateInput || Date.now());
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  const hh = pad(d.getHours());
  const mm = pad(d.getMinutes());
  const dd = pad(d.getDate());
  const mo = pad(d.getMonth() + 1);
  const yyyy = d.getFullYear();
  return `${hh}:${mm} / ${dd}.${mo}.${yyyy}`;
}

// Rasm / video preview bog'lash
function setupFilePreview(inputId, previewId, kind = "auto") {
  const inp = document.getElementById(inputId);
  const box = document.getElementById(previewId);
  if (!inp || !box) return;

  inp.addEventListener("change", () => {
    const file = inp.files?.[0];
    if (!file) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }

    const objUrl = URL.createObjectURL(file);
    const isVid = kind === "video" || (kind === "auto" && file.type.startsWith("video/"));

    box.style.display = "block";
    if (isVid) {
      box.innerHTML = `<video src="${objUrl}" controls playsinline></video>`;
    } else {
      box.innerHTML = `<img src="${objUrl}" alt="${file.name}" /><div style="font-size:11.5px;color:#475569;margin-top:4px;">${file.name}</div>`;
    }
  });
}

// To'liq ekran rasm/video ko'ruvchi
function openFullscreenMedia(url, mediaType = "image") {
  if (!url) return;
  const viewer = document.getElementById("fullscreen-media-viewer");
  const content = document.getElementById("fullscreen-media-content");
  if (!viewer || !content) return;

  content.innerHTML =
    mediaType === "video"
      ? `<video src="${url}" controls autoplay playsinline></video>`
      : `<img src="${url}" alt="Fullscreen media" />`;
  viewer.classList.add("open");
}

function closeFullscreenMedia() {
  const viewer = document.getElementById("fullscreen-media-viewer");
  const content = document.getElementById("fullscreen-media-content");
  if (viewer) viewer.classList.remove("open");
  if (content) content.innerHTML = "";
}

function t(key) {
  return I18N[currentLang]?.[key] || I18N.uz_lat[key] || key;
}

document.addEventListener("DOMContentLoaded", async () => {
  initRegionSelectors();
  applyLanguageUI();

  setupFilePreview("adm-news-img-file", "adm-news-img-preview", "image");
  setupFilePreview("adm-news-video-file", "adm-news-video-preview", "video");
  setupFilePreview("adm-slide-img-file", "adm-slide-img-preview", "image");
  setupFilePreview("adm-ad-img-file", "adm-ad-img-preview", "image");
  setupFilePreview("adm-obj-media-file", "adm-obj-media-preview", "auto");
  setupFilePreview("rep-media-file", "rep-video-preview", "video");
  setupFilePreview("prof-avatar-file", "prof-avatar-preview", "image");

  await initSessionAndProfile();
  loadLiveWidgets();
  await loadTopSlides();
  await loadNews();
  await refreshUnreadBadge();
});

function initRegionSelectors() {
  const filterConfigs = [
    { regId: "home-region-filter", distId: "home-district-filter", wrapId: "home-district-wrap" },
    { regId: "reels-region-filter", distId: "reels-district-filter", wrapId: "reels-district-wrap" },
    { regId: "objects-region-filter", distId: "objects-district-filter", wrapId: "objects-district-wrap" }
  ];

  filterConfigs.forEach(({ regId, distId, wrapId }) => {
    const regEl = document.getElementById(regId);
    if (!regEl) return;
    const prevReg = regEl.value || "ALL";
    regEl.innerHTML =
      `<option value="ALL">${t("all_regions")}</option>` +
      REGIONS_DATA.map((r) => `<option value="${r.id}">${r[currentLang]}</option>`).join("");
    regEl.value = prevReg;
    syncDistrictSelect(regId, distId, wrapId, true);
  });

  const formConfigs = [
    { regId: "rep-region", distId: "rep-district", wrapId: "rep-district-wrap", defReg: "uzbekistan" },
    { regId: "prof-region", distId: "prof-district", wrapId: "prof-district-wrap", defReg: "toshkent_shahar" },
    { regId: "adm-news-region", distId: "adm-news-district", wrapId: "adm-news-district-wrap", defReg: "uzbekistan" },
    { regId: "adm-obj-region", distId: "adm-obj-district", wrapId: "adm-obj-district-wrap", defReg: "uzbekistan" }
  ];

  formConfigs.forEach(({ regId, distId, wrapId, defReg }) => {
    const regEl = document.getElementById(regId);
    if (!regEl) return;
    const prevReg = regEl.value || defReg;
    regEl.innerHTML = REGIONS_DATA.map((r) => `<option value="${r.id}">${r[currentLang]}</option>`).join("");
    regEl.value = [...regEl.options].some((o) => o.value === prevReg) ? prevReg : defReg;
    syncDistrictSelect(regId, distId, wrapId, false);
  });
}

function syncDistrictSelect(regId, distId, wrapId, includeAll) {
  const regVal = document.getElementById(regId)?.value;
  const distEl = document.getElementById(distId);
  const wrapEl = document.getElementById(wrapId);
  if (!distEl || !wrapEl) return;

  const regionObj = REGIONS_DATA.find((r) => r.id === regVal);
  const districts = regionObj?.districts || [];

  if (!districts.length) {
    wrapEl.style.display = "none";
    distEl.innerHTML = "";
    return;
  }

  wrapEl.style.display = "flex";
  const prevDist = distEl.value || "ALL";
  const allOpt = includeAll ? `<option value="ALL">${t("all_districts")}</option>` : "";
  distEl.innerHTML = allOpt + districts.map((d) => `<option value="${d.uz_lat}">${d[currentLang]}</option>`).join("");
  if (prevDist && [...distEl.options].some((o) => o.value === prevDist)) {
    distEl.value = prevDist;
  }
}

function onRegionChange(scope) {
  if (scope === "home") {
    syncDistrictSelect("home-region-filter", "home-district-filter", "home-district-wrap", true);
    loadNews();
  } else if (scope === "reels") {
    syncDistrictSelect("reels-region-filter", "reels-district-filter", "reels-district-wrap", true);
    loadReels();
  } else if (scope === "objects") {
    syncDistrictSelect("objects-region-filter", "objects-district-filter", "objects-district-wrap", true);
    loadNewObjects();
  } else if (scope === "rep") {
    syncDistrictSelect("rep-region", "rep-district", "rep-district-wrap", false);
  } else if (scope === "prof") {
    syncDistrictSelect("prof-region", "prof-district", "prof-district-wrap", false);
  } else if (scope === "adm-news") {
    syncDistrictSelect("adm-news-region", "adm-news-district", "adm-news-district-wrap", false);
  } else if (scope === "adm-obj") {
    syncDistrictSelect("adm-obj-region", "adm-obj-district", "adm-obj-district-wrap", false);
  }
}

function getSelectedLocationString(regId, distId) {
  const regIdVal = document.getElementById(regId)?.value || "ALL";
  if (regIdVal === "ALL") return "ALL";
  const regionObj = REGIONS_DATA.find((r) => r.id === regIdVal);
  const distVal = document.getElementById(distId)?.value;
  if (distVal && distVal !== "ALL") {
    return `${regionObj ? regionObj.uz_lat : regIdVal} — ${distVal}`;
  }
  return regionObj ? regionObj.uz_lat : regIdVal;
}

function formatLocationDisplay(locStr = "") {
  if (!locStr) return "";
  const parts = locStr.split(" — ");
  const normPart0 = toNewUzLatin(parts[0]);
  const regObj = REGIONS_DATA.find((r) => r.uz_lat === parts[0] || toNewUzLatin(r.uz_lat) === normPart0);
  const regText = regObj ? regObj[currentLang] : currentLang === "uz_lat" ? normPart0 : parts[0];
  if (!parts[1]) return regText;
  const normPart1 = toNewUzLatin(parts[1]);
  const distObj = regObj?.districts?.find((d) => d.uz_lat === parts[1] || toNewUzLatin(d.uz_lat) === normPart1);
  const distText = distObj ? distObj[currentLang] : currentLang === "uz_lat" ? normPart1 : parts[1];
  return `${regText} • ${distText}`;
}

function setLanguage(lang) {
  if (currentLang === lang) return;
  currentLang = lang;
  initRegionSelectors();
  applyLanguageUI();
  loadTopSlides();
  loadNews();
  loadReels();
  loadNewObjects();
  renderProfileSection();
  loadContactsBox();
  if (isAdminUser && typeof loadAdminDashboard === "function") {
    loadAdminDashboard();
  }
}

function convertAdminDomScript(lang) {
  const adminPage = document.getElementById("page-admin");
  if (!adminPage) return;

  const walker = document.createTreeWalker(adminPage, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parentTag = node.parentElement?.tagName;
      if (!parentTag) return NodeFilter.FILTER_REJECT;
      if (["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "OPTION"].includes(parentTag)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (!node.nodeValue || !node.nodeValue.trim()) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const textNodes = [];
  let current = walker.nextNode();
  while (current) {
    textNodes.push(current);
    current = walker.nextNode();
  }

  for (const node of textNodes) {
    const val = node.nodeValue;
    if (lang === "uz_cyr") {
      if (!hasCyrillic(val)) {
        node.nodeValue = latinToCyrillic(val);
      }
    } else if (lang === "uz_lat") {
      if (hasCyrillic(val)) {
        node.nodeValue = cyrillicToLatin(val);
      } else {
        node.nodeValue = toNewUzLatin(val);
      }
    }
  }
}

function applyLanguageUI() {
  document.getElementById("btn-lang-uz-lat")?.classList.toggle("active", currentLang === "uz_lat");
  document.getElementById("btn-lang-uz-cyr")?.classList.toggle("active", currentLang === "uz_cyr");
  document.getElementById("btn-lang-ru")?.classList.toggle("active", currentLang === "ru");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });

  if (currentLang === "uz_cyr" || currentLang === "uz_lat") {
    convertAdminDomScript(currentLang);
  }
}

async function loadLiveWidgets() {
  try {
    const res = await fetch("https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/");
    const json = await res.json();
    if (Array.isArray(json) && json[0]?.Rate) {
      const rate = Math.round(Number(json[0].Rate)).toLocaleString("ru-RU");
      document.getElementById("usd-value").textContent = rate;
    }
  } catch (_) {
    document.getElementById("usd-value").textContent = "—";
  }

  try {
    const wRes = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=41.2995&longitude=69.2401&current_weather=true"
    );
    const wJson = await wRes.json();
    if (wJson?.current_weather?.temperature !== undefined) {
      const temp = Math.round(wJson.current_weather.temperature);
      const sign = temp > 0 ? `+${temp}` : `${temp}`;
      document.getElementById("weather-value").textContent = `${sign}°C`;
    }
  } catch (_) {
    document.getElementById("weather-value").textContent = "—";
  }
}

async function initSessionAndProfile() {
  const tgUser = tg?.initDataUnsafe?.user;
  const adminBtn = document.getElementById("nav-admin-btn");

  if (!tgUser || !tgUser.id) {
    isAdminUser = false;
    if (adminBtn) adminBtn.style.display = "none";
    const localId = localStorage.getItem("kun24_guest_id") || String(Date.now());
    localStorage.setItem("kun24_guest_id", localId);
    currentUser = { id: Number(localId) || 900001, isGuest: true };
  } else {
    currentUser = tgUser;
    isAdminUser = Number(tgUser.id) === Number(ADMIN_TELEGRAM_ID);
    if (adminBtn) adminBtn.style.display = isAdminUser ? "flex" : "none";

    try {
      await db.from("users").upsert(
        {
          id: tgUser.id,
          username: tgUser.username || "",
          full_name: [tgUser.first_name, tgUser.last_name].filter(Boolean).join(" ")
        },
        { onConflict: "id" }
      );
    } catch (_) {}
  }

  const { data: prof } = await db
    .from("profiles")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  userProfile = prof || null;
  isEditingProfile = false;
  renderProfileSection();
  updateUploadGate();
}

function updateUploadGate() {
  const notice = document.getElementById("upload-auth-notice");
  const form = document.getElementById("user-report-form");
  const hasProfile = Boolean(userProfile && userProfile.full_name && userProfile.age && userProfile.region);

  if (notice) notice.style.display = hasProfile ? "none" : "block";
  if (form) form.style.display = hasProfile ? "flex" : "none";
}

function getProfileFormElement() {
  return (
    document.getElementById("user-profile-form") ||
    document.getElementById("profile-form") ||
    document.querySelector("#page-profile form")
  );
}

function toggleProfileEdit(forceOpen = null) {
  isEditingProfile = typeof forceOpen === "boolean" ? forceOpen : !isEditingProfile;
  const formEl = getProfileFormElement();
  if (formEl) {
    formEl.style.display = isEditingProfile ? "flex" : "none";
  }
  renderProfileSection();
}

function renderProfileSection() {
  const card = document.getElementById("profile-summary-card");
  if (!card) return;

  const formEl = getProfileFormElement();

  if (!userProfile || !userProfile.full_name) {
    card.innerHTML = `<div style="font-size:13.5px;color:var(--text-secondary);">Hozirça profil tóldirilmagan. Pastdagi formadan róyxatdan ótiń.</div>`;
    if (formEl) formEl.style.display = "flex";
    return;
  }

  const displayFullName = currentLang === "uz_lat" ? toNewUzLatin(userProfile.full_name) : userProfile.full_name;
  const avatarHtml = userProfile.avatar_url
    ? `<img class="avatar-img" src="${userProfile.avatar_url}" alt="${displayFullName}" onclick="openFullscreenMedia('${userProfile.avatar_url}', 'image')" style="cursor:pointer;" />`
    : `<div class="avatar-placeholder">${(displayFullName || "U").slice(0, 1).toUpperCase()}</div>`;

  card.innerHTML = `
    <div class="profile-header" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
      <div style="display:flex;align-items:center;gap:12px;">
        ${avatarHtml}
        <div>
          <div style="font-size:16px;font-weight:800;">${displayFullName} (${userProfile.age} yoş)</div>
          <div style="font-size:13px;color:var(--text-muted);margin-top:2px;">${formatLocationDisplay(userProfile.region)}</div>
        </div>
      </div>
      <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12.5px;" onclick="toggleProfileEdit()">
        ${isEditingProfile ? "Yopish" : "Tahrirlash"}
      </button>
    </div>`;

  if (formEl) {
    formEl.style.display = isEditingProfile ? "flex" : "none";
  }

  const nameInp = document.getElementById("prof-name");
  const ageInp = document.getElementById("prof-age");
  if (nameInp && !nameInp.value) nameInp.value = displayFullName || "";
  if (ageInp && !ageInp.value) ageInp.value = userProfile.age || "";
}

async function saveUserProfile(e) {
  e.preventDefault();
  const btn = e.target.querySelector("button[type='submit']");
  const fullName = document.getElementById("prof-name").value.trim();
  const age = Number(document.getElementById("prof-age").value);
  const region = getSelectedLocationString("prof-region", "prof-district");
  const avatarFile = document.getElementById("prof-avatar-file").files?.[0];

  try {
    btn.disabled = true;
    btn.textContent = t("uploading");

    let avatarUrl = userProfile?.avatar_url || "";
    if (avatarFile) {
      avatarUrl = await uploadFileToStorage(avatarFile, "avatars");
    }

    const payload = {
      user_id: currentUser.id,
      full_name: fullName,
      age,
      region,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString()
    };

    const { error } = await db.from("profiles").upsert(payload, { onConflict: "user_id" });
    if (error) throw new Error(error.message);

    userProfile = payload;
    isEditingProfile = false;
    renderProfileSection();
    updateUploadGate();
    alert("Profil saqlandi!");
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = t("btn_save_profile");
  }
}

async function deleteMyVideo(videoId) {
  if (!videoId) return;
  const ok = confirm("Ushbu videoni rostdan ham o‘chirmoqchimisiz?");
  if (!ok) return;

  try {
    const { error } = await db
      .from("news")
      .delete()
      .eq("id", videoId)
      .eq("author_id", currentUser.id);

    if (error) throw new Error(error.message);
    alert("Video o‘chirildi!");
    await loadProfileVideos();
    await loadReels();
    await loadNews();
  } catch (err) {
    alert("O‘chirishda xato: " + err.message);
  }
}

async function loadProfileVideos() {
  const listEl = document.getElementById("profile-videos-list");
  if (!listEl) return;

  const { data, error } = await db
    .from("news")
    .select("*")
    .eq("category", "local")
    .eq("author_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    listEl.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const items = data || [];
  const headerTitle = document.querySelector("[data-i18n='my_videos_title']");
  if (headerTitle) {
    headerTitle.textContent = `${t("my_videos_title")} (${items.length})`;
  }

  if (!items.length) {
    listEl.innerHTML = `<div class="loader">Siz hali video reportaj joylamagansiz</div>`;
    return;
  }

  listEl.innerHTML = items
    .map((v) => {
      const isApp = v.status === "approved" || v.is_approved;
      const stClass = isApp ? "status-approved" : "status-pending";
      const stText = isApp ? "Tasdiqlangan" : "Kutilmoqda";
      return `
        <div class="admin-item-card">
          <div class="admin-item-top" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span>${getDisplayTextByLang(v, "title")}</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <span class="status-pill ${stClass}">${stText}</span>
              <button type="button" onclick="deleteMyVideo('${v.id}')" style="background:#fee2e2;color:#b91c1c;border:none;border-radius:8px;padding:4px 9px;font-size:12px;font-weight:700;cursor:pointer;">
                O‘chirish
              </button>
            </div>
          </div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">${formatLocationDisplay(v.region)} • ${formatExactDateTime(v.created_at)}</div>
        </div>`;
    })
    .join("");
}

async function loadContactsBox() {
  const box = document.getElementById("contacts-box");
  if (!box) return;

  const { data } = await db.from("app_contacts").select("*").eq("id", 1).maybeSingle();
  const c = data || {
    telegram: "@Kun_24_bot",
    phone: "+998 71 000 00 00",
    email: "info@kun24.uz",
    note: "Reklama va murojaatlar uçun boǵlaniń"
  };

  const noteText = currentLang === "uz_lat" ? toNewUzLatin(c.note || "") : c.note || "";
  const tgHandle = (c.telegram || "").replace(/^@/, "");
  const tgHref = tgHandle ? `https://t.me/${tgHandle}` : "#";

  box.innerHTML = `
    <p style="font-size:13.5px;color:var(--text-secondary);margin-bottom:10px;">${noteText}</p>
    <div style="font-size:13.5px;margin-bottom:6px;"><b>Telegram:</b> <a href="${tgHref}" target="_blank" style="color:var(--accent);font-weight:700;">${c.telegram}</a></div>
    <div style="font-size:13.5px;margin-bottom:6px;"><b>Telefon:</b> <a href="tel:${c.phone}" style="color:var(--text-primary);font-weight:700;">${c.phone}</a></div>
    ${c.email ? `<div style="font-size:13.5px;"><b>Email:</b> ${c.email}</div>` : ""}`;
}

async function uploadFileToStorage(file, folder = "general") {
  if (!file) return "";
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await db.storage.from(MEDIA_BUCKET).upload(filePath, file, {
    cacheControl: "3600",
    upsert: false
  });

  if (error) throw new Error("Fayl yuklaşda xato: " + error.message);
  const { data } = db.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
  return data?.publicUrl || "";
}

function getVideoDurationSec(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const vid = document.createElement("video");
    vid.preload = "metadata";
    vid.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number(vid.duration) || 0);
    };
    vid.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    vid.src = url;
  });
}

function goHomeTop() {
  const homeNav = document.querySelector('.nav-btn[data-page="home"]');
  openPage("home", homeNav);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goBackSection() {
  if (pageHistory.length > 1) {
    pageHistory.pop();
    const prevPage = pageHistory[pageHistory.length - 1] || "home";
    const navBtn = document.querySelector(`.nav-btn[data-page="${prevPage}"]`);
    openPage(prevPage, navBtn, true);
  } else {
    openPage("home", document.querySelector('.nav-btn[data-page="home"]'), true);
  }
}

function openPage(pageName, btnEl, isBackNavigation = false) {
  if (pageName === "admin" && !isAdminUser) {
    pageName = "home";
    btnEl = document.querySelector('.nav-btn[data-page="home"]');
  }

  if (!isBackNavigation) {
    const last = pageHistory[pageHistory.length - 1];
    if (last !== pageName) pageHistory.push(pageName);
  }

  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${pageName}`)?.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  const targetNav = btnEl || document.querySelector(`.nav-btn[data-page="${pageName}"]`);
  if (targetNav) targetNav.classList.add("active");

  if (pageName === "home") {
    loadNews();
    refreshUnreadBadge();
  }
  if (pageName === "reels") loadReels();
  if (pageName === "objects") loadNewObjects();
  if (pageName === "upload") updateUploadGate();
  if (pageName === "profile") {
    renderProfileSection();
    loadProfileVideos();
    loadContactsBox();
  }
  if (pageName === "admin" && isAdminUser && typeof loadAdminDashboard === "function") {
    loadAdminDashboard();
  }
}

/* 5 SLAYD (STREKLASIZ) */
async function loadTopSlides() {
  const track = document.getElementById("top-slider-track");
  const dots = document.getElementById("slider-dots");
  if (!track || !dots) return;
  if (slideAutoTimer) clearInterval(slideAutoTimer);

  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("top_slides")
    .select("*")
    .gt("expires_at", nowIso)
    .order("slot_number", { ascending: true });

  const defaults = [
    { slot_number: 1, image_url: "https://placehold.co/800x340/e0f2fe/0284c7?text=KUN24", link_url: "" },
    { slot_number: 2, image_url: "https://placehold.co/800x340/eff6ff/1d4ed8?text=KUN24", link_url: "" },
    { slot_number: 3, image_url: "https://placehold.co/800x340/f0f9ff/0369a1?text=KUN24", link_url: "" },
    { slot_number: 4, image_url: "https://placehold.co/800x340/e0f2fe/0284c7?text=KUN24", link_url: "" },
    { slot_number: 5, image_url: "https://placehold.co/800x340/eff6ff/1d4ed8?text=KUN24", link_url: "" }
  ];

  const slides = defaults.map((def) => {
    const found = (data || []).find((d) => Number(d.slot_number) === def.slot_number);
    return found || def;
  });

  slideCount = slides.length;
  slideIndex = 0;

  track.innerHTML = slides
    .map(
      (s) => `
      <div class="slide-item" onclick="handleSlideClick(${s.slot_number}, '${s.link_url || ""}')">
        <img src="${s.image_url}" alt="Banner" />
        <span class="slide-badge">${t("ad_badge")}</span>
      </div>`
    )
    .join("");

  dots.innerHTML = slides.map((_, idx) => `<span class="dot ${idx === 0 ? "active" : ""}"></span>`).join("");

  track.onscroll = () => {
    const activeIdx = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    slideIndex = activeIdx;
    dots.querySelectorAll(".dot").forEach((d, i) => d.classList.toggle("active", i === activeIdx));
  };

  slideAutoTimer = setInterval(() => {
    slideIndex = (slideIndex + 1) % slideCount;
    track.scrollTo({ left: slideIndex * track.clientWidth, behavior: "smooth" });
  }, 4500);
}

async function handleSlideClick(slotNumber, linkUrl) {
  try {
    await db.rpc("increment_slide_click", { slot_num: slotNumber });
  } catch (_) {}
  if (linkUrl && tg?.openLink) tg.openLink(linkUrl);
  else if (linkUrl) window.open(linkUrl, "_blank");
}

function selectCategory(el, cat) {
  currentCategory = cat;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
  el.classList.add("active");
  loadNews();
}

function matchesLocationFilter(itemRegion, regIdVal, distVal) {
  if (regIdVal === "ALL") return true;
  const regObj = REGIONS_DATA.find((r) => r.id === regIdVal);
  const regLat = regObj ? regObj.uz_lat : regIdVal;

  if (distVal && distVal !== "ALL") {
    return itemRegion === `${regLat} — ${distVal}` || itemRegion === distVal;
  }
  return itemRegion === regLat || itemRegion.startsWith(`${regLat} — `);
}

function getReadSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem("kun24_read_ids") || "[]"));
  } catch (_) {
    return new Set();
  }
}

function markAsRead(id) {
  const set = getReadSet();
  set.add(String(id));
  localStorage.setItem("kun24_read_ids", JSON.stringify([...set]));
  refreshUnreadBadge();
}

async function refreshUnreadBadge() {
  const btn = document.getElementById("unread-badge-btn");
  const numEl = document.getElementById("unread-count-num");
  if (!btn || !numEl) return;

  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("news")
    .select("id")
    .eq("status", "approved")
    .gt("expires_at", nowIso)
    .limit(50);

  const readSet = getReadSet();
  const unread = (data || []).filter((r) => !readSet.has(String(r.id))).length;

  if (unread > 0) {
    numEl.textContent = String(unread);
    btn.style.display = "inline-flex";
  } else {
    btn.style.display = "none";
  }
}

function markAllReadAndScroll() {
  const allIds = [...Object.keys(loadedNewsMap), ...Object.keys(loadedReelsMap)];
  const set = getReadSet();
  allIds.forEach((id) => set.add(String(id)));
  localStorage.setItem("kun24_read_ids", JSON.stringify([...set]));
  document.querySelectorAll(".unread-dot").forEach((el) => el.remove());
  refreshUnreadBadge();
}

function buildReactionsHtml(item) {
  const rx = item.reactions || {};
  const myChoice = localStorage.getItem(`kun24_rx_${item.id}`) || "";
  return `
    <div class="reactions-bar">
      ${REACTION_KEYS.map((r) => {
        const cnt = Number(rx[r.key] || 0);
        const activeClass = myChoice === r.key ? "active" : "";
        return `<button type="button" class="react-btn ${activeClass}" onclick="toggleReaction('${item.id}', '${r.key}', this)">${r.emoji} <span>${cnt}</span></button>`;
      }).join("")}
    </div>`;
}

async function toggleReaction(itemId, key, btnEl) {
  const prevChoice = localStorage.getItem(`kun24_rx_${itemId}`) || "";
  const item = loadedNewsMap[itemId] || loadedReelsMap[itemId];
  if (!item) return;

  const rx = { ...(item.reactions || {}) };
  rx[prevChoice] = Math.max(0, Number(rx[prevChoice] || 0) - 1);

  if (prevChoice === key) {
    localStorage.removeItem(`kun24_rx_${itemId}`);
  } else {
    rx[key] = Number(rx[key] || 0) + 1;
    localStorage.setItem(`kun24_rx_${itemId}`, key);
  }

  item.reactions = rx;

  const bar = btnEl.parentElement;
  if (bar) bar.outerHTML = buildReactionsHtml(item);

  await db.from("news").update({ reactions: rx }).eq("id", itemId);
}

// Rasm va/yoki videoni video_url bilan birgalikda chiqaruvchi yordamchi
function renderCardMediaBlock(item, title) {
  const parts = [];
  const mainVideo = item.video_url || (item.media_type === "video" ? item.media_url : "");
  const mainImage = item.media_type !== "video" && item.media_url ? item.media_url : "";

  if (mainImage) {
    parts.push(
      `<img class="news-media" src="${mainImage}" alt="${title}" loading="lazy" onclick="openFullscreenMedia('${mainImage}', 'image')" style="cursor:zoom-in;" />`
    );
  }

  if (mainVideo) {
    parts.push(
      `<video class="news-media" src="${mainVideo}" controls playsinline preload="metadata" ondblclick="openFullscreenMedia('${mainVideo}', 'video')" style="${mainImage ? "margin-top:8px;" : ""}"></video>`
    );
  }

  return parts.join("");
}

async function openDetailModal(itemId, sourceType = "news") {
  const item = sourceType === "reel" ? loadedReelsMap[itemId] : loadedNewsMap[itemId];
  if (!item) return;

  if (currentLang === "ru") {
    await hydrateRussianTranslationsForItems([item]);
  }

  markAsRead(itemId);

  const nextViews = Number(item.views_count || 0) + 1;
  item.views_count = nextViews;
  const viewDom = document.getElementById(`views-${itemId}`);
  if (viewDom) viewDom.textContent = String(nextViews);

  db.from("news").update({ views_count: nextViews }).eq("id", itemId).then(() => {});

  const title = getDisplayTextByLang(item, "title");
  const content = getDisplayTextByLang(item, "content");
  const mediaHtml = renderCardMediaBlock(item, title);

  document.getElementById("modal-tag").textContent = formatLocationDisplay(item.region);
  document.getElementById("modal-body-content").innerHTML = `
    ${mediaHtml}
    <h2 class="news-title" style="font-size:18px;margin-bottom:10px;margin-top:10px;">${title}</h2>
    <p class="news-text" style="white-space:pre-line;color:var(--text-primary);">${content}</p>
    <div class="news-footer-meta" style="margin-top:14px;">
      <span>${formatExactDateTime(item.created_at)}</span>
      <span>👁 ${nextViews}</span>
    </div>`;

  document.getElementById("news-detail-modal").classList.add("open");
}

function closeDetailModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById("news-detail-modal").classList.remove("open");
}

function renderShortNewsCard(item, sourceType = "news") {
  const title = getDisplayTextByLang(item, "title");
  const fullText = getDisplayTextByLang(item, "content");
  const shortText = fullText.length > 135 ? fullText.slice(0, 135).trim() + "..." : fullText;
  const isUnread = !getReadSet().has(String(item.id));
  const mediaHtml = renderCardMediaBlock(item, title);

  return `
    <article class="news-card" id="card-${item.id}">
      ${mediaHtml}
      <div class="news-body">
        <div class="news-top-row">
          <span class="tag-badge">${formatLocationDisplay(item.region)}</span>
          ${isUnread ? `<span class="unread-dot">${t("unread_label")}</span>` : ""}
        </div>
        <h3 class="news-title" onclick="openDetailModal('${item.id}', '${sourceType}')" style="cursor:pointer;">${title}</h3>
        <p class="news-excerpt">${shortText}</p>
        <button type="button" class="detail-link-btn" onclick="openDetailModal('${item.id}', '${sourceType}')">${t("details_btn")} →</button>
        ${buildReactionsHtml(item)}
        <div class="news-footer-meta">
          <span>${formatExactDateTime(item.created_at)}</span>
          <span class="views-pill">👁 <span id="views-${item.id}">${Number(item.views_count || 0)}</span></span>
        </div>
      </div>
    </article>`;
}

async function loadNews() {
  const feed = document.getElementById("news-feed");
  if (!feed) return;
  feed.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const regIdVal = document.getElementById("home-region-filter")?.value || "ALL";
  const distVal = document.getElementById("home-district-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  let query = db
    .from("news")
    .select("*")
    .eq("status", "approved")
    .gt("expires_at", nowIso)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);

  if (currentCategory !== "ALL") {
    query = query.eq("category", currentCategory);
  }

  const { data: rawNews, error } = await query;
  if (error) {
    feed.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const newsList = (rawNews || []).filter((n) => {
    if (currentCategory === "sport") {
      if (regIdVal === "ALL") return true;
      const isGlobalOrWorld =
        !n.region ||
        n.region === "ALL" ||
        n.region === "O'zbekiston (Respublika)" ||
        n.region === "Ózbekiston (Respublika)" ||
        n.region.toLowerCase().includes("dunyo") ||
        n.region.toLowerCase().includes("world");
      return matchesLocationFilter(n.region || "", regIdVal, distVal) || isGlobalOrWorld;
    }
    return matchesLocationFilter(n.region || "", regIdVal, distVal);
  });

  if (currentLang === "ru") {
    await hydrateRussianTranslationsForItems(newsList);
  }

  loadedNewsMap = {};
  newsList.forEach((n) => (loadedNewsMap[n.id] = n));

  const { data: adsList } = await db
    .from("feed_ads")
    .select("*")
    .eq("is_active", true)
    .gt("expires_at", nowIso);

  if (!newsList.length) {
    feed.innerHTML = `<div class="loader">${t("empty_news")}</div>`;
    return;
  }

  let html = "";
  let adIndex = 0;

  newsList.forEach((item, index) => {
    html += renderShortNewsCard(item, "news");

    if ((index + 1) % 4 === 0 && adsList && adsList.length > 0) {
      const ad = adsList[adIndex % adsList.length];
      adIndex++;
      const adTitle = currentLang === "uz_lat" ? toNewUzLatin(ad.title || "") : ad.title || "";
      const adDesc = currentLang === "uz_lat" ? toNewUzLatin(ad.description || "") : ad.description || "";
      html += `
        <div class="ad-card">
          <span class="ad-label">${t("ad_badge")}</span>
          ${ad.image_url ? `<img class="news-media" src="${ad.image_url}" alt="${adTitle}" onclick="openFullscreenMedia('${ad.image_url}', 'image')" style="margin-bottom:10px;border-radius:12px;cursor:zoom-in;" />` : ""}
          <h4 class="news-title">${adTitle}</h4>
          <p class="news-text">${adDesc}</p>
          ${ad.link_url ? `<a class="obj-link-btn" href="${ad.link_url}" target="_blank">${t("details_btn")}</a>` : ""}
        </div>`;
    }
  });

  feed.innerHTML = html;
}

async function loadReels() {
  const container = document.getElementById("reels-feed");
  if (!container) return;
  container.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const regIdVal = document.getElementById("reels-region-filter")?.value || "ALL";
  const distVal = document.getElementById("reels-district-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  const { data, error } = await db
    .from("news")
    .select("*")
    .eq("category", "local")
    .eq("status", "approved")
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const filtered = (data || []).filter((n) => matchesLocationFilter(n.region || "", regIdVal, distVal));
  if (currentLang === "ru") {
    await hydrateRussianTranslationsForItems(filtered);
  }

  loadedReelsMap = {};
  filtered.forEach((r) => (loadedReelsMap[r.id] = r));

  if (!filtered.length) {
    container.innerHTML = `<div class="loader">${t("empty_reels")}</div>`;
    return;
  }

  container.innerHTML = filtered.map((item) => renderShortNewsCard(item, "reel")).join("");
}

async function loadNewObjects() {
  const container = document.getElementById("objects-feed");
  if (!container) return;
  container.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const regIdVal = document.getElementById("objects-region-filter")?.value || "ALL";
  const distVal = document.getElementById("objects-district-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  const { data, error } = await db
    .from("new_objects")
    .select("*")
    .eq("is_paid_active", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const filtered = (data || []).filter((o) => matchesLocationFilter(o.region || "", regIdVal, distVal));
  if (!filtered.length) {
    container.innerHTML = `<div class="loader">${t("empty_obj")}</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((obj) => {
      const objTitle = currentLang === "uz_lat" ? toNewUzLatin(obj.title || "") : obj.title || "";
      const objDesc = currentLang === "uz_lat" ? toNewUzLatin(obj.description || "") : obj.description || "";
      const mediaHtml = obj.media_url
        ? obj.media_type === "video"
          ? `<video class="news-media" src="${obj.media_url}" controls playsinline preload="metadata"></video>`
          : `<img class="news-media" src="${obj.media_url}" alt="${objTitle}" loading="lazy" onclick="openFullscreenMedia('${obj.media_url}', 'image')" style="cursor:zoom-in;" />`
        : "";

      const linkBtn = obj.address_or_link
        ? obj.address_or_link.startsWith("http")
          ? `<a class="obj-link-btn" href="${obj.address_or_link}" target="_blank">${t("details_btn")}</a>`
          : `<div style="margin-top:8px;font-size:13px;font-weight:600;color:var(--accent-strong);">${currentLang === "uz_lat" ? toNewUzLatin(obj.address_or_link) : obj.address_or_link}</div>`
        : "";

      return `
        <article class="news-card">
          ${mediaHtml}
          <div class="news-body">
            <div class="news-top-row">
              <span class="tag-badge">${formatLocationDisplay(obj.region)}</span>
              <span style="font-size:12px;color:var(--text-muted);">${t("new_obj_badge")}</span>
            </div>
            <h3 class="news-title">${objTitle}</h3>
            <p class="news-excerpt">${objDesc}</p>
            ${linkBtn}
            <div class="news-footer-meta" style="margin-top:10px;">
              <span>${formatExactDateTime(obj.created_at)}</span>
            </div>
          </div>
        </article>`;
    })
    .join("");
}

async function submitUserReport(e) {
  e.preventDefault();
  if (!userProfile || !userProfile.full_name || !userProfile.age) {
    updateUploadGate();
    return;
  }

  const submitBtn = e.target.querySelector("button[type='submit']");
  const locationStr = getSelectedLocationString("rep-region", "rep-district");
  const title = document.getElementById("rep-title").value.trim();
  const content = document.getElementById("rep-content").value.trim();
  const file = document.getElementById("rep-media-file").files?.[0];

  if (!file) return;

  const durationSec = await getVideoDurationSec(file);
  if (durationSec > 180) {
    alert("Video 3 daqiqadan (180 soniya) uzun bólmasligi kerak!");
    return;
  }

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    const mediaUrl = await uploadFileToStorage(file, "reports");
    const expiresAt = new Date(Date.now() + 30 * 86400000).toISOString();

    const { error } = await db.from("news").insert({
      category: "local",
      region: locationStr,
      title_uz: title,
      content_uz: content,
      media_url: mediaUrl,
      video_url: mediaUrl,
      media_type: "video",
      author_id: currentUser.id,
      status: "pending",
      is_approved: false,
      expires_at: expiresAt
    });

    if (error) throw new Error(error.message);

    e.target.reset();
    const prevBox = document.getElementById("rep-video-preview");
    if (prevBox) {
      prevBox.style.display = "none";
      prevBox.innerHTML = "";
    }
    initRegionSelectors();
    alert("Reportaj yuborildi! Admin tasdiqlagandan keyin ilovada kórinadi.");
    openPage("profile", document.querySelector('.nav-btn[data-page="profile"]'));
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = t("btn_submit_rep");
  }
}
