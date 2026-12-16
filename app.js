const SUPABASE_URL = "https://jblffjpplymscvxjnkwz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KuIISaYHAxxeSVlxz8BQiQ_jY1jjjzh";
const ADMIN_TELEGRAM_ID = 8495733514;
const MEDIA_BUCKET = "media";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

let currentLang = "uz"; // 'uz' | 'ru'
let currentCategory = "ALL";
let currentUser = null;
let isAdminUser = false;
let slideIndex = 0;
let slideCount = 5;
let slideAutoTimer = null;

// VILOYATLAR VA ULARNING SHAHAR/TUMANLARI ALOHIDA
const REGIONS_DATA = [
  {
    id: "uzbekistan",
    uz: "O'zbekiston (Respublika)",
    ru: "Узбекистан (Республика)",
    districts: []
  },
  {
    id: "toshkent_shahar",
    uz: "Toshkent shahri",
    ru: "г. Ташкент",
    districts: [
      { uz: "Bektemir tumani", ru: "Бектемирский район" },
      { uz: "Chilonzor tumani", ru: "Чиланзарский район" },
      { uz: "Mirobod tumani", ru: "Мирабадский район" },
      { uz: "Mirzo Ulug'bek tumani", ru: "Мирзо-Улугбекский район" },
      { uz: "Olmazor tumani", ru: "Алмазарский район" },
      { uz: "Sergeli tumani", ru: "Сергелийский район" },
      { uz: "Shayxontohur tumani", ru: "Шайхантахурский район" },
      { uz: "Uchtepa tumani", ru: "Учтепинский район" },
      { uz: "Yakkasaroy tumani", ru: "Яккасарайский район" },
      { uz: "Yangihayot tumani", ru: "Янгихаётский район" },
      { uz: "Yashnobod tumani", ru: "Яшнабадский район" },
      { uz: "Yunusobod tumani", ru: "Юнусабадский район" }
    ]
  },
  {
    id: "toshkent_viloyat",
    uz: "Toshkent viloyati",
    ru: "Ташкентская область",
    districts: [
      { uz: "Nurafshon shahri", ru: "г. Нурафшан" },
      { uz: "Angren shahri", ru: "г. Ангрен" },
      { uz: "Bekobod shahri", ru: "г. Бекабад" },
      { uz: "Chirchiq shahri", ru: "г. Чирчик" },
      { uz: "Olmaliq shahri", ru: "г. Алмалык" },
      { uz: "Ohangaron shahri", ru: "г. Ахангаран" },
      { uz: "Yangiyo'l shahri", ru: "г. Янгиюль" },
      { uz: "Bo'ka tumani", ru: "Букинский район" },
      { uz: "Bo'stonliq tumani", ru: "Бостанлыкский район" },
      { uz: "Chinoz tumani", ru: "Чиназский район" },
      { uz: "Qibray tumani", ru: "Кибрайский район" },
      { uz: "Oqqo'rg'on tumani", ru: "Аккурганский район" },
      { uz: "Parkent tumani", ru: "Паркентский район" },
      { uz: "Piskent tumani", ru: "Пскентский район" },
      { uz: "Quyi Chirchiq tumani", ru: "Куйичирчикский район" },
      { uz: "O'rta Chirchiq tumani", ru: "Уртачирчикский район" },
      { uz: "Yuqori Chirchiq tumani", ru: "Юкоричирчикский район" },
      { uz: "Zangiota tumani", ru: "Зангиатинский район" }
    ]
  },
  {
    id: "andijon",
    uz: "Andijon viloyati",
    ru: "Андижанская область",
    districts: [
      { uz: "Andijon shahri", ru: "г. Андижан" },
      { uz: "Xonobod shahri", ru: "г. Ханабад" },
      { uz: "Asaka tumani", ru: "Асакинский район" },
      { uz: "Baliqchi tumani", ru: "Балыкчинский район" },
      { uz: "Bo'ston tumani", ru: "Бостанский район" },
      { uz: "Buloqboshi tumani", ru: "Булакбашинский район" },
      { uz: "Izboskan tumani", ru: "Избасканский район" },
      { uz: "Jalaquduq tumani", ru: "Джалакудукский район" },
      { uz: "Marhamat tumani", ru: "Мархаматский район" },
      { uz: "Oltinko'l tumani", ru: "Алтынкульский район" },
      { uz: "Paxtaobod tumani", ru: "Пахтаабадский район" },
      { uz: "Qo'rg'ontepa tumani", ru: "Кургантепинский район" },
      { uz: "Shahrixon tumani", ru: "Шахриханский район" },
      { uz: "Ulug'nor tumani", ru: "Улугнорский район" },
      { uz: "Xo'jaobod tumani", ru: "Ходжаабадский район" }
    ]
  },
  {
    id: "buxoro",
    uz: "Buxoro viloyati",
    ru: "Бухарская область",
    districts: [
      { uz: "Buxoro shahri", ru: "г. Бухара" },
      { uz: "Kogon shahri", ru: "г. Каган" },
      { uz: "G'ijduvon tumani", ru: "Гиждуванский район" },
      { uz: "Jondor tumani", ru: "Жондорский район" },
      { uz: "Kogon tumani", ru: "Каганский район" },
      { uz: "Olot tumani", ru: "Алатский район" },
      { uz: "Peshku tumani", ru: "Пешкунский район" },
      { uz: "Qorako'l tumani", ru: "Каракульский район" },
      { uz: "Qorovulbozor tumani", ru: "Караулбазарский район" },
      { uz: "Romitan tumani", ru: "Ромитанский район" },
      { uz: "Shofirkon tumani", ru: "Шафирканский район" },
      { uz: "Vobkent tumani", ru: "Вабкентский район" }
    ]
  },
  {
    id: "fargona",
    uz: "Farg'ona viloyati",
    ru: "Ферганская область",
    districts: [
      { uz: "Farg'ona shahri", ru: "г. Фергана" },
      { uz: "Qo'qon shahri", ru: "г. Коканд" },
      { uz: "Marg'ilon shahri", ru: "г. Маргилан" },
      { uz: "Quvasoy shahri", ru: "г. Кувасай" },
      { uz: "Bag'dod tumani", ru: "Багдадский район" },
      { uz: "Beshariq tumani", ru: "Бешарыкский район" },
      { uz: "Buvayda tumani", ru: "Бувайдинский район" },
      { uz: "Dang'ara tumani", ru: "Дангаринский район" },
      { uz: "Furqat tumani", ru: "Фуркатский район" },
      { uz: "Oltiariq tumani", ru: "Алтыарыкский район" },
      { uz: "Qo'shtepa tumani", ru: "Куштепинский район" },
      { uz: "Quva tumani", ru: "Кувинский район" },
      { uz: "Rishton tumani", ru: "Риштанский район" },
      { uz: "So'x tumani", ru: "Сохский район" },
      { uz: "Toshloq tumani", ru: "Ташлакский район" },
      { uz: "Uchko'prik tumani", ru: "Учкуприкский район" },
      { uz: "O'zbekiston tumani", ru: "Узбекистанский район" },
      { uz: "Yozyovon tumani", ru: "Язъяванский район" }
    ]
  },
  {
    id: "jizzax",
    uz: "Jizzax viloyati",
    ru: "Джизакская область",
    districts: [
      { uz: "Jizzax shahri", ru: "г. Джизак" },
      { uz: "Arnasoy tumani", ru: "Арнасайский район" },
      { uz: "Baxmal tumani", ru: "Бахмальский район" },
      { uz: "Do'stlik tumani", ru: "Дустликский район" },
      { uz: "Forish tumani", ru: "Фаришский район" },
      { uz: "G'allaorol tumani", ru: "Галляаральский район" },
      { uz: "Mirzacho'l tumani", ru: "Мирзачульский район" },
      { uz: "Paxtakor tumani", ru: "Пахтакорский район" },
      { uz: "Sharof Rashidov tumani", ru: "Шараф-Рашидовский район" },
      { uz: "Yangiobod tumani", ru: "Янгиабадский район" },
      { uz: "Zafarobod tumani", ru: "Зафарабадский район" },
      { uz: "Zarbdor tumani", ru: "Зарбдарский район" },
      { uz: "Zomin tumani", ru: "Зааминский район" }
    ]
  },
  {
    id: "namangan",
    uz: "Namangan viloyati",
    ru: "Наманганская область",
    districts: [
      { uz: "Namangan shahri", ru: "г. Наманган" },
      { uz: "Chortoq tumani", ru: "Чартакский район" },
      { uz: "Chust tumani", ru: "Чустский район" },
      { uz: "Kosonsoy tumani", ru: "Касансайский район" },
      { uz: "Mingbuloq tumani", ru: "Мингбулакский район" },
      { uz: "Norin tumani", ru: "Нарынский район" },
      { uz: "Pop tumani", ru: "Папский район" },
      { uz: "To'raqo'rg'on tumani", ru: "Туракурганский район" },
      { uz: "Uchqo'rg'on tumani", ru: "Учкурганский район" },
      { uz: "Uychi tumani", ru: "Уйчинский район" },
      { uz: "Yangiqo'rg'on tumani", ru: "Янгикурганский район" }
    ]
  },
  {
    id: "navoiy",
    uz: "Navoiy viloyati",
    ru: "Навоийская область",
    districts: [
      { uz: "Navoiy shahri", ru: "г. Навои" },
      { uz: "Zarafshon shahri", ru: "г. Зарафшан" },
      { uz: "G'ozg'on shahri", ru: "г. Газган" },
      { uz: "Karmana tumani", ru: "Карманинский район" },
      { uz: "Konimex tumani", ru: "Канимехский район" },
      { uz: "Navbahor tumani", ru: "Навбахорский район" },
      { uz: "Nurota tumani", ru: "Нуратинский район" },
      { uz: "Qiziltepa tumani", ru: "Кызылтепинский район" },
      { uz: "Tomdi tumani", ru: "Тамдынский район" },
      { uz: "Uchquduq tumani", ru: "Учкудукский район" },
      { uz: "Xatirchi tumani", ru: "Хатырчинский район" }
    ]
  },
  {
    id: "qashqadaryo",
    uz: "Qashqadaryo viloyati",
    ru: "Кашкадарьинская область",
    districts: [
      { uz: "Qarshi shahri", ru: "г. Карши" },
      { uz: "Shahrisabz shahri", ru: "г. Шахрисабз" },
      { uz: "Chiroqchi tumani", ru: "Чиракчинский район" },
      { uz: "Dehqonobod tumani", ru: "Дехканабадский район" },
      { uz: "G'uzor tumani", ru: "Гузарский район" },
      { uz: "Kasbi tumani", ru: "Касбийский район" },
      { uz: "Kitob tumani", ru: "Китабский район" },
      { uz: "Ko'kdala tumani", ru: "Кукдалинский район" },
      { uz: "Koson tumani", ru: "Касанский район" },
      { uz: "Mirishkor tumani", ru: "Миришкорский район" },
      { uz: "Muborak tumani", ru: "Мубарекский район" },
      { uz: "Nishon tumani", ru: "Нишанский район" },
      { uz: "Qamashi tumani", ru: "Камашинский район" },
      { uz: "Yakkabog' tumani", ru: "Яккабагский район" }
    ]
  },
  {
    id: "qoraqalpogiston",
    uz: "Qoraqalpog'iston Respublikasi",
    ru: "Республика Каракалпакстан",
    districts: [
      { uz: "Nukus shahri", ru: "г. Нукус" },
      { uz: "Amudaryo tumani", ru: "Амударьинский район" },
      { uz: "Beruniy tumani", ru: "Берунийский район" },
      { uz: "Bo'zatov tumani", ru: "Бозатауский район" },
      { uz: "Chimboy tumani", ru: "Чимбайский район" },
      { uz: "Ellikqal'a tumani", ru: "Элликкалинский район" },
      { uz: "Kegeyli tumani", ru: "Кегейлийский район" },
      { uz: "Mo'ynoq tumani", ru: "Муйнакский район" },
      { uz: "Qanliko'l tumani", ru: "Канлыкульский район" },
      { uz: "Qo'ng'irot tumani", ru: "Кунградский район" },
      { uz: "Qorao'zak tumani", ru: "Караузякский район" },
      { uz: "Shumanay tumani", ru: "Шуманайский район" },
      { uz: "Taxiatosh tumani", ru: "Тахиаташский район" },
      { uz: "Taxtako'pir tumani", ru: "Тахтакупырский район" },
      { uz: "To'rtko'l tumani", ru: "Турткульский район" },
      { uz: "Xo'jayli tumani", ru: "Ходжейлийский район" }
    ]
  },
  {
    id: "samarqand",
    uz: "Samarqand viloyati",
    ru: "Самаркандская область",
    districts: [
      { uz: "Samarqand shahri", ru: "г. Самарканд" },
      { uz: "Kattaqo'rg'on shahri", ru: "г. Каттакурган" },
      { uz: "Bulung'ur tumani", ru: "Булунгурский район" },
      { uz: "Ishtixon tumani", ru: "Иштыханский район" },
      { uz: "Jomboy tumani", ru: "Джамбайский район" },
      { uz: "Narpay tumani", ru: "Нарпайский район" },
      { uz: "Nurobod tumani", ru: "Нурабадский район" },
      { uz: "Oqdaryo tumani", ru: "Акдарьинский район" },
      { uz: "Pastdarg'om tumani", ru: "Пастдаргомский район" },
      { uz: "Paxtachi tumani", ru: "Пахтачийский район" },
      { uz: "Payariq tumani", ru: "Пайарыкский район" },
      { uz: "Qo'shrabot tumani", ru: "Кушрабадский район" },
      { uz: "Toyloq tumani", ru: "Тайлакский район" },
      { uz: "Urgut tumani", ru: "Ургутский район" }
    ]
  },
  {
    id: "sirdaryo",
    uz: "Sirdaryo viloyati",
    ru: "Сырдарьинская область",
    districts: [
      { uz: "Guliston shahri", ru: "г. Гулистан" },
      { uz: "Shirin shahri", ru: "г. Ширин" },
      { uz: "Yangiyer shahri", ru: "г. Янгиер" },
      { uz: "Boyovut tumani", ru: "Баяутский район" },
      { uz: "Mirzaobod tumani", ru: "Мирзаабадский район" },
      { uz: "Oqoltin tumani", ru: "Акалтынский район" },
      { uz: "Sardoba tumani", ru: "Сардобинский район" },
      { uz: "Sayxunobod tumani", ru: "Сайхунабадский район" },
      { uz: "Xovos tumani", ru: "Хавастский район" }
    ]
  },
  {
    id: "surxondaryo",
    uz: "Surxondaryo viloyati",
    ru: "Сурхандарьинская область",
    districts: [
      { uz: "Termiz shahri", ru: "г. Термез" },
      { uz: "Angor tumani", ru: "Ангорский район" },
      { uz: "Bandixon tumani", ru: "Бандиханский район" },
      { uz: "Boysun tumani", ru: "Байсунский район" },
      { uz: "Denov tumani", ru: "Денауский район" },
      { uz: "Jarqo'rg'on tumani", ru: "Джаркурганский район" },
      { uz: "Muzrabot tumani", ru: "Музрабадский район" },
      { uz: "Oltinsoy tumani", ru: "Алтынсайский район" },
      { uz: "Qiziriq tumani", ru: "Кизирикский район" },
      { uz: "Qumqo'rg'on tumani", ru: "Кумкурганский район" },
      { uz: "Sariosiyo tumani", ru: "Сариасийский район" },
      { uz: "Sherobod tumani", ru: "Шерабадский район" },
      { uz: "Sho'rchi tumani", ru: "Шурчинский район" },
      { uz: "Uzun tumani", ru: "Узунский район" }
    ]
  },
  {
    id: "xorazm",
    uz: "Xorazm viloyati",
    ru: "Хорезмская область",
    districts: [
      { uz: "Urganch shahri", ru: "г. Ургенч" },
      { uz: "Xiva shahri", ru: "г. Хива" },
      { uz: "Bog'ot tumani", ru: "Багатский район" },
      { uz: "Gurlan tumani", ru: "Гурленский район" },
      { uz: "Hazorasp tumani", ru: "Хазараспский район" },
      { uz: "Qo'shko'pir tumani", ru: "Кошкупырский район" },
      { uz: "Shovot tumani", ru: "Шаватский район" },
      { uz: "Tuproqqal'a tumani", ru: "Тупраккалинский район" },
      { uz: "Urganch tumani", ru: "Ургенчский район" },
      { uz: "Xonqa tumani", ru: "Ханкинский район" },
      { uz: "Yangiariq tumani", ru: "Янгиарыкский район" },
      { uz: "Yangibozor tumani", ru: "Янгибазарский район" }
    ]
  }
];

const I18N = {
  uz: {
    all_regions: "Barcha hududlar",
    all_districts: "Barcha shahar / tumanlar",
    cat_all: "Barchasi",
    cat_uz: "O'zbekiston",
    cat_world: "Dunyo",
    cat_local: "Xalq reportaj",
    reels_title: "Xalq reportajlari",
    reels_sub: "3 daqiqalik videolar (30 kun saqlanadi)",
    obj_title: "Yangi ochilgan obyektlar",
    obj_sub: "Viloyat va tuman bo'yicha saralash",
    up_title: "Reportaj yuborish",
    up_sub: "Hududingizdagi yangilik yoki video reportajni yuboring",
    lbl_region: "Viloyat / Hudud",
    lbl_district: "Shahar / Tuman",
    lbl_title: "Sarlavha",
    lbl_desc: "Tavsif",
    lbl_video_file: "Video fayl tanlang (.mp4)",
    btn_submit_rep: "Reportajni joylash",
    adm_title: "Admin panel",
    adm_sub: "Yangiliklar, 5 ta slayd, lenta reklama va obyektlar",
    st_users: "Foydalanuvchi",
    st_news: "Yangilik",
    st_obj: "Obyekt",
    tab_news: "Yangilik",
    tab_slides: "5 Slayd",
    tab_ads: "Lenta reklama",
    tab_obj: "Obyektlar",
    lbl_cat: "Bo'lim",
    btn_pub_news: "Yangilikni chiqarish",
    btn_save_slide: "Slaydni saqlash",
    btn_add_ad: "Lenta reklama qo'shish",
    btn_add_obj: "Obyektni joylash",
    nav_home: "Asosiy",
    nav_reels: "Reportaj",
    nav_obj: "Obyektlar",
    nav_upload: "Yuklash",
    nav_admin: "Admin",
    loading: "Yuklanmoqda...",
    uploading: "Fayl yuklanmoqda...",
    empty_news: "Hozircha yangiliklar yo'q",
    empty_reels: "Bu hududda xalq reportajlari yo'q",
    empty_obj: "Bu hududda yangi obyektlar yo'q",
    ad_badge: "Reklama",
    details_btn: "Batafsil",
    delete_btn: "O'chirish",
    days_30: "30 kun saqlanadi",
    new_obj_badge: "Yangi obyekt"
  },
  ru: {
    all_regions: "Все регионы",
    all_districts: "Все города / районы",
    cat_all: "Все",
    cat_uz: "Узбекистан",
    cat_world: "Мир",
    cat_local: "Народный репортаж",
    reels_title: "Народные репортажи",
    reels_sub: "Видео до 3 минут (хранятся 30 дней)",
    obj_title: "Новые объекты",
    obj_sub: "Фильтр по области и району",
    up_title: "Отправить репортаж",
    up_sub: "Отправьте новость или видеорепортаж из вашего региона",
    lbl_region: "Область / Регион",
    lbl_district: "Город / Район",
    lbl_title: "Заголовок",
    lbl_desc: "Описание",
    lbl_video_file: "Выберите видеофайл (.mp4)",
    btn_submit_rep: "Опубликовать репортаж",
    adm_title: "Админ панель",
    adm_sub: "Новости, 5 слайдов, реклама в ленте и объекты",
    st_users: "Пользователи",
    st_news: "Новости",
    st_obj: "Объекты",
    tab_news: "Новости",
    tab_slides: "5 Слайдов",
    tab_ads: "Реклама в ленте",
    tab_obj: "Объекты",
    lbl_cat: "Раздел",
    btn_pub_news: "Опубликовать новость",
    btn_save_slide: "Сохранить слайд",
    btn_add_ad: "Добавить рекламу",
    btn_add_obj: "Добавить объект",
    nav_home: "Главная",
    nav_reels: "Репортаж",
    nav_obj: "Объекты",
    nav_upload: "Загрузить",
    nav_admin: "Админ",
    loading: "Загрузка...",
    uploading: "Загрузка файла...",
    empty_news: "Пока новостей нет",
    empty_reels: "В этом регионе народных репортажей нет",
    empty_obj: "В этом регионе новых объектов нет",
    ad_badge: "Реклама",
    details_btn: "Подробнее",
    delete_btn: "Удалить",
    days_30: "Хранится 30 дней",
    new_obj_badge: "Новый объект"
  }
};

function t(key) {
  return I18N[currentLang]?.[key] || I18N.uz[key] || key;
}

document.addEventListener("DOMContentLoaded", async () => {
  initRegionSelectors();
  applyLanguageUI();
  await checkTelegramUserAndAdmin();
  loadLiveWidgets();
  await loadTopSlides();
  await loadNews();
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
    { regId: "rep-region", distId: "rep-district", wrapId: "rep-district-wrap" },
    { regId: "adm-news-region", distId: "adm-news-district", wrapId: "adm-news-district-wrap" },
    { regId: "adm-obj-region", distId: "adm-obj-district", wrapId: "adm-obj-district-wrap" }
  ];

  formConfigs.forEach(({ regId, distId, wrapId }) => {
    const regEl = document.getElementById(regId);
    if (!regEl) return;
    const prevReg = regEl.value || "toshkent_shahar";
    regEl.innerHTML = REGIONS_DATA.map((r) => `<option value="${r.id}">${r[currentLang]}</option>`).join("");
    regEl.value = prevReg;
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
  distEl.innerHTML =
    allOpt +
    districts.map((d) => `<option value="${d.uz}">${d[currentLang]}</option>`).join("");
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
    return `${regionObj ? regionObj.uz : regIdVal} — ${distVal}`;
  }
  return regionObj ? regionObj.uz : regIdVal;
}

function formatLocationDisplay(locStr = "") {
  if (!locStr) return "";
  const parts = locStr.split(" — ");
  const regObj = REGIONS_DATA.find((r) => r.uz === parts[0]);
  const regText = regObj ? regObj[currentLang] : parts[0];

  if (!parts[1]) return regText;
  const distObj = regObj?.districts?.find((d) => d.uz === parts[1]);
  const distText = distObj ? distObj[currentLang] : parts[1];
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
}

function applyLanguageUI() {
  document.getElementById("btn-lang-uz")?.classList.toggle("active", currentLang === "uz");
  document.getElementById("btn-lang-ru")?.classList.toggle("active", currentLang === "ru");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });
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

/* FAQAT TELEGRAM MINI APP ICHIDA VA 8495733514 ID UCHUN ADMIN OCHILADI */
async function checkTelegramUserAndAdmin() {
  const tgUser = tg?.initDataUnsafe?.user;
  const adminBtn = document.getElementById("nav-admin-btn");

  if (!tgUser || !tgUser.id) {
    isAdminUser = false;
    if (adminBtn) adminBtn.style.display = "none";
    return;
  }

  currentUser = tgUser;
  isAdminUser = Number(tgUser.id) === Number(ADMIN_TELEGRAM_ID);

  if (adminBtn) {
    adminBtn.style.display = isAdminUser ? "flex" : "none";
  }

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

/* FAYLNI TO'G'RIDAN-TO'G'RI SUPABASE STORAGE GA YUKLASH */
async function uploadFileToStorage(file, folder = "general") {
  if (!file) return "";
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const filePath = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await db.storage.from(MEDIA_BUCKET).upload(filePath, file, {
    cacheControl: "3600",
    upsert: false
  });

  if (error) {
    throw new Error("Fayl yuklashda xato: " + error.message);
  }

  const { data } = db.storage.from(MEDIA_BUCKET).getPublicUrl(filePath);
  return data?.publicUrl || "";
}

function goHomeTop() {
  const homeNav = document.querySelector('.nav-btn[data-page="home"]');
  openPage("home", homeNav);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openPage(pageName, btnEl) {
  if (pageName === "admin" && !isAdminUser) {
    pageName = "home";
    btnEl = document.querySelector('.nav-btn[data-page="home"]');
  }

  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${pageName}`)?.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  if (pageName === "home") loadNews();
  if (pageName === "reels") loadReels();
  if (pageName === "objects") loadNewObjects();
  if (pageName === "admin" && isAdminUser) loadAdminDashboard();
}

/* 5 SLAYD */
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

  dots.innerHTML = slides
    .map((_, idx) => `<span class="dot ${idx === 0 ? "active" : ""}"></span>`)
    .join("");

  track.onscroll = () => {
    const activeIdx = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    slideIndex = activeIdx;
    dots.querySelectorAll(".dot").forEach((d, i) => d.classList.toggle("active", i === activeIdx));
  };

  slideAutoTimer = setInterval(() => moveSlide(1), 4500);
}

function moveSlide(step) {
  const track = document.getElementById("top-slider-track");
  if (!track || slideCount <= 1) return;
  slideIndex = (slideIndex + step + slideCount) % slideCount;
  track.scrollTo({ left: slideIndex * track.clientWidth, behavior: "smooth" });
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

function pickLocalized(uzVal = "", ruVal = "") {
  if (currentLang === "ru" && ruVal && ruVal.trim()) return ruVal;
  return uzVal;
}

function matchesLocationFilter(itemRegion, regIdVal, distVal) {
  if (regIdVal === "ALL") return true;
  const regObj = REGIONS_DATA.find((r) => r.id === regIdVal);
  const regUz = regObj ? regObj.uz : regIdVal;

  if (distVal && distVal !== "ALL") {
    return itemRegion === `${regUz} — ${distVal}` || itemRegion === distVal;
  }
  return itemRegion === regUz || itemRegion.startsWith(`${regUz} — `);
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
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);

  if (currentCategory !== "ALL") query = query.eq("category", currentCategory);

  const { data: rawNews, error } = await query;
  if (error) {
    feed.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const newsList = (rawNews || []).filter((n) => matchesLocationFilter(n.region || "", regIdVal, distVal));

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
    const title = pickLocalized(item.title_uz, item.title_ru);
    const content = pickLocalized(item.content_uz, item.content_ru);
    const mediaHtml = item.media_url
      ? item.media_type === "video"
        ? `<video class="news-media" src="${item.media_url}" controls playsinline preload="metadata"></video>`
        : `<img class="news-media" src="${item.media_url}" alt="${title}" loading="lazy" />`
      : "";

    html += `
      <article class="news-card">
        ${mediaHtml}
        <div class="news-body">
          <div class="news-meta">
            <span class="tag-badge">${formatLocationDisplay(item.region)}</span>
            <span>${new Date(item.created_at).toLocaleDateString()}</span>
          </div>
          <h3 class="news-title">${title}</h3>
          <p class="news-text">${content}</p>
        </div>
      </article>`;

    if ((index + 1) % 4 === 0 && adsList && adsList.length > 0) {
      const ad = adsList[adIndex % adsList.length];
      adIndex++;
      html += `
        <div class="ad-card">
          <span class="ad-label">${t("ad_badge")}</span>
          ${ad.image_url ? `<img class="news-media" src="${ad.image_url}" alt="${ad.title}" style="margin-bottom:10px;border-radius:12px;" />` : ""}
          <h4 class="news-title">${ad.title}</h4>
          <p class="news-text">${ad.description || ""}</p>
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
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const filtered = (data || []).filter((n) => matchesLocationFilter(n.region || "", regIdVal, distVal));
  if (!filtered.length) {
    container.innerHTML = `<div class="loader">${t("empty_reels")}</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const title = pickLocalized(item.title_uz, item.title_ru);
      const content = pickLocalized(item.content_uz, item.content_ru);
      return `
        <article class="news-card">
          ${item.media_url ? `<video class="news-media" src="${item.media_url}" controls playsinline preload="metadata"></video>` : ""}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">${formatLocationDisplay(item.region)}</span>
              <span>${t("days_30")}</span>
            </div>
            <h3 class="news-title">${title}</h3>
            <p class="news-text">${content}</p>
          </div>
        </article>`;
    })
    .join("");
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
      const mediaHtml = obj.media_url
        ? obj.media_type === "video"
          ? `<video class="news-media" src="${obj.media_url}" controls playsinline preload="metadata"></video>`
          : `<img class="news-media" src="${obj.media_url}" alt="${obj.title}" loading="lazy" />`
        : "";

      const linkBtn = obj.address_or_link
        ? obj.address_or_link.startsWith("http")
          ? `<a class="obj-link-btn" href="${obj.address_or_link}" target="_blank">${t("details_btn")}</a>`
          : `<div style="margin-top:8px;font-size:13px;font-weight:600;color:var(--accent-strong);">${obj.address_or_link}</div>`
        : "";

      return `
        <article class="news-card">
          ${mediaHtml}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">${formatLocationDisplay(obj.region)}</span>
              <span>${t("new_obj_badge")}</span>
            </div>
            <h3 class="news-title">${obj.title}</h3>
            <p class="news-text">${obj.description}</p>
            ${linkBtn}
          </div>
        </article>`;
    })
    .join("");
}

async function submitUserReport(e) {
  e.preventDefault();
  const submitBtn = e.target.querySelector("button[type='submit']");
  const locationStr = getSelectedLocationString("rep-region", "rep-district");
  const title = document.getElementById("rep-title").value.trim();
  const content = document.getElementById("rep-content").value.trim();
  const file = document.getElementById("rep-media-file").files?.[0];

  if (!file) return;

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    const mediaUrl = await uploadFileToStorage(file, "reports");
    const { error } = await db.from("news").insert({
      category: "local",
      region: locationStr,
      title_uz: title,
      content_uz: content,
      media_url: mediaUrl,
      media_type: "video",
      author_id: currentUser?.id || null,
      is_approved: true
    });

    if (error) throw new Error(error.message);

    e.target.reset();
    initRegionSelectors();
    const reelsNav = document.querySelector('.nav-btn[data-page="reels"]');
    openPage("reels", reelsNav);
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = t("btn_submit_rep");
  }
}

/* ADMIN */
function switchAdminTab(btnEl, tabName) {
  document.querySelectorAll(".a-tab").forEach((tab) => tab.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById(`admin-tab-${tabName}`)?.classList.add("active");
}

async function loadAdminDashboard() {
  if (!isAdminUser) return;

  const [{ count: uCount }, { count: nCount }, { count: oCount }] = await Promise.all([
    db.from("users").select("*", { count: "exact", head: true }),
    db.from("news").select("*", { count: "exact", head: true }),
    db.from("new_objects").select("*", { count: "exact", head: true })
  ]);

  document.getElementById("stat-users").textContent = uCount || 0;
  document.getElementById("stat-news").textContent = nCount || 0;
  document.getElementById("stat-objects").textContent = oCount || 0;

  await loadAdminLists();
}

async function loadAdminLists() {
  const { data: slides } = await db.from("top_slides").select("*").order("slot_number");
  document.getElementById("adm-slides-list").innerHTML = (slides || [])
    .map(
      (s) => `
      <div class="admin-item">
        <span>#${s.slot_number} (${new Date(s.expires_at).toLocaleDateString()})</span>
        <button class="del-btn" onclick="deleteRow('top_slides', 'slot_number', ${s.slot_number})">${t("delete_btn")}</button>
      </div>`
    )
    .join("");

  const { data: ads } = await db.from("feed_ads").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-feedads-list").innerHTML = (ads || [])
    .map(
      (a) => `
      <div class="admin-item">
        <span>${a.title}</span>
        <button class="del-btn" onclick="deleteRow('feed_ads', 'id', '${a.id}')">${t("delete_btn")}</button>
      </div>`
    )
    .join("");

  const { data: objs } = await db.from("new_objects").select("*").order("created_at", { ascending: false });
  document.getElementById("adm-objects-list").innerHTML = (objs || [])
    .map(
      (o) => `
      <div class="admin-item">
        <span>[${formatLocationDisplay(o.region)}] ${o.title}</span>
        <button class="del-btn" onclick="deleteRow('new_objects', 'id', '${o.id}')">${t("delete_btn")}</button>
      </div>`
    )
    .join("");

  const { data: newsRows } = await db.from("news").select("*").order("created_at", { ascending: false }).limit(25);
  document.getElementById("adm-news-list").innerHTML = (newsRows || [])
    .map(
      (n) => `
      <div class="admin-item">
        <span>${pickLocalized(n.title_uz, n.title_ru)}</span>
        <button class="del-btn" onclick="deleteRow('news', 'id', '${n.id}')">${t("delete_btn")}</button>
      </div>`
    )
    .join("");
}

async function saveAdminNews(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const submitBtn = e.target.querySelector("button[type='submit']");
  const category = document.getElementById("adm-news-cat").value;
  const locationStr = getSelectedLocationString("adm-news-region", "adm-news-district");
  const titleUz = document.getElementById("adm-news-title-uz").value.trim();
  const titleRu = document.getElementById("adm-news-title-ru").value.trim();
  const contentUz = document.getElementById("adm-news-content-uz").value.trim();
  const contentRu = document.getElementById("adm-news-content-ru").value.trim();
  const file = document.getElementById("adm-news-media-file").files?.[0];

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    let mediaUrl = "";
    let mediaType = null;
    if (file) {
      mediaUrl = await uploadFileToStorage(file, "news");
      mediaType = file.type.startsWith("video/") ? "video" : "image";
    }

    const { error } = await db.from("news").insert({
      category,
      region: locationStr,
      title_uz: titleUz,
      title_ru: titleRu,
      content_uz: contentUz,
      content_ru: contentRu,
      media_url: mediaUrl,
      media_type: mediaType,
      author_id: ADMIN_TELEGRAM_ID,
      is_approved: true
    });

    if (error) throw new Error(error.message);

    e.target.reset();
    initRegionSelectors();
    loadAdminDashboard();
    loadNews();
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = t("btn_pub_news");
  }
}

async function saveTopSlide(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const submitBtn = e.target.querySelector("button[type='submit']");
  const slot = Number(document.getElementById("adm-slide-slot").value);
  const file = document.getElementById("adm-slide-img-file").files?.[0];
  const link = document.getElementById("adm-slide-link").value.trim();
  const days = Number(document.getElementById("adm-slide-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  if (!file) return;

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    const imgUrl = await uploadFileToStorage(file, "slides");
    const { error } = await db.from("top_slides").upsert({
      slot_number: slot,
      image_url: imgUrl,
      link_url: link,
      expires_at: expiresAt
    });

    if (error) throw new Error(error.message);

    e.target.reset();
    loadTopSlides();
    loadAdminLists();
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = t("btn_save_slide");
  }
}

async function saveFeedAd(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const submitBtn = e.target.querySelector("button[type='submit']");
  const title = document.getElementById("adm-ad-title").value.trim();
  const desc = document.getElementById("adm-ad-desc").value.trim();
  const file = document.getElementById("adm-ad-img-file").files?.[0];
  const link = document.getElementById("adm-ad-link").value.trim();
  const days = Number(document.getElementById("adm-ad-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    let imgUrl = "";
    if (file) {
      imgUrl = await uploadFileToStorage(file, "ads");
    }

    const { error } = await db.from("feed_ads").insert({
      title,
      description: desc,
      image_url: imgUrl,
      link_url: link,
      expires_at: expiresAt
    });

    if (error) throw new Error(error.message);

    e.target.reset();
    loadAdminLists();
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = t("btn_add_ad");
  }
}

async function saveNewObject(e) {
  e.preventDefault();
  if (!isAdminUser) return;

  const submitBtn = e.target.querySelector("button[type='submit']");
  const locationStr = getSelectedLocationString("adm-obj-region", "adm-obj-district");
  const title = document.getElementById("adm-obj-title").value.trim();
  const desc = document.getElementById("adm-obj-desc").value.trim();
  const file = document.getElementById("adm-obj-media-file").files?.[0];
  const link = document.getElementById("adm-obj-link").value.trim();
  const days = Number(document.getElementById("adm-obj-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  if (!file) return;

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = t("uploading");

    const mediaUrl = await uploadFileToStorage(file, "objects");
    const mediaType = file.type.startsWith("video/") ? "video" : "image";

    const { error } = await db.from("new_objects").insert({
      region: locationStr,
      title,
      description: desc,
      media_type: mediaType,
      media_url: mediaUrl,
      address_or_link: link,
      is_paid_active: true,
      expires_at: expiresAt
    });

    if (error) throw new Error(error.message);

    e.target.reset();
    initRegionSelectors();
    loadAdminDashboard();
  } catch (err) {
    alert(err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = t("btn_add_obj");
  }
}

async function deleteRow(tableName, column, value) {
  if (!isAdminUser) return;
  if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
  const { error } = await db.from(tableName).delete().eq(column, value);
  if (error) return alert(error.message);
  loadAdminDashboard();
  loadTopSlides();
}
