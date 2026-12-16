const SUPABASE_URL = "https://jblffjpplymscvxjnkwz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_KuIISaYHAxxeSVlxz8BQiQ_jY1jjjzh";
const ADMIN_TELEGRAM_ID = 8495733514;

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const tg = window.Telegram?.WebApp;

if (tg) {
  tg.ready();
  tg.expand();
}

let currentLang = "uz"; // 'uz' | 'ru'
let currentCategory = "ALL";
let currentUser = null;
let slideIndex = 0;
let slideCount = 5;
let slideAutoTimer = null;

// O'ZBEKISTON + BARCHA VILOYATLAR + SHAHAR VA TUMANLAR
const REGIONS_GROUPED = [
  {
    groupUz: "Umumiy",
    groupRu: "Общее",
    items: [
      { val: "O'zbekiston", uz: "O'zbekiston (Respublika)", ru: "Узбекистан (Республика)" }
    ]
  },
  {
    groupUz: "Toshkent shahri (tumanlar)",
    groupRu: "г. Ташкент (районы)",
    items: [
      { val: "Toshkent shahri", uz: "Toshkent shahri (Barchasi)", ru: "г. Ташкент (Все)" },
      { val: "Bektemir tumani", uz: "Bektemir tumani", ru: "Бектемирский район" },
      { val: "Chilonzor tumani", uz: "Chilonzor tumani", ru: "Чиланзарский район" },
      { val: "Mirobod tumani", uz: "Mirobod tumani", ru: "Мирабадский район" },
      { val: "Mirzo Ulug'bek tumani", uz: "Mirzo Ulug'bek tumani", ru: "Мирзо-Улугбекский район" },
      { val: "Olmazor tumani", uz: "Olmazor tumani", ru: "Алмазарский район" },
      { val: "Sergeli tumani", uz: "Sergeli tumani", ru: "Сергелийский район" },
      { val: "Shayxontohur tumani", uz: "Shayxontohur tumani", ru: "Шайхантахурский район" },
      { val: "Uchtepa tumani", uz: "Uchtepa tumani", ru: "Учтепинский район" },
      { val: "Yakkasaroy tumani", uz: "Yakkasaroy tumani", ru: "Яккасарайский район" },
      { val: "Yangihayot tumani", uz: "Yangihayot tumani", ru: "Янгихаётский район" },
      { val: "Yashnobod tumani", uz: "Yashnobod tumani", ru: "Яшнабадский район" },
      { val: "Yunusobod tumani", uz: "Yunusobod tumani", ru: "Юнусабадский район" }
    ]
  },
  {
    groupUz: "Toshkent viloyati (shahar va tumanlar)",
    groupRu: "Ташкентская область (города и районы)",
    items: [
      { val: "Toshkent viloyati", uz: "Toshkent viloyati (Barchasi)", ru: "Ташкентская область (Все)" },
      { val: "Nurafshon shahri", uz: "Nurafshon shahri", ru: "г. Нурафшан" },
      { val: "Angren shahri", uz: "Angren shahri", ru: "г. Ангрен" },
      { val: "Bekobod shahri", uz: "Bekobod shahri", ru: "г. Бекабад" },
      { val: "Chirchiq shahri", uz: "Chirchiq shahri", ru: "г. Чирчик" },
      { val: "Olmaliq shahri", uz: "Olmaliq shahri", ru: "г. Алмалык" },
      { val: "Ohangaron shahri", uz: "Ohangaron shahri", ru: "г. Ахангаран" },
      { val: "Yangiyo'l shahri", uz: "Yangiyo'l shahri", ru: "г. Янгиюль" },
      { val: "Bo'ka tumani", uz: "Bo'ka tumani", ru: "Букинский район" },
      { val: "Bo'stonliq tumani", uz: "Bo'stonliq tumani", ru: "Бостанлыкский район" },
      { val: "Chinoz tumani", uz: "Chinoz tumani", ru: "Чиназский район" },
      { val: "Qibray tumani", uz: "Qibray tumani", ru: "Кибрайский район" },
      { val: "Oqqo'rg'on tumani", uz: "Oqqo'rg'on tumani", ru: "Аккурганский район" },
      { val: "Parkent tumani", uz: "Parkent tumani", ru: "Паркентский район" },
      { val: "Piskent tumani", uz: "Piskent tumani", ru: "Пскентский район" },
      { val: "Quyi Chirchiq tumani", uz: "Quyi Chirchiq tumani", ru: "Куйичирчикский район" },
      { val: "O'rta Chirchiq tumani", uz: "O'rta Chirchiq tumani", ru: "Уртачирчикский район" },
      { val: "Yuqori Chirchiq tumani", uz: "Yuqori Chirchiq tumani", ru: "Юкоричирчикский район" },
      { val: "Zangiota tumani", uz: "Zangiota tumani", ru: "Зангиатинский район" }
    ]
  },
  {
    groupUz: "Andijon viloyati",
    groupRu: "Андижанская область",
    items: [
      { val: "Andijon", uz: "Andijon viloyati (Barchasi)", ru: "Андижанская область (Все)" },
      { val: "Andijon shahri", uz: "Andijon shahri", ru: "г. Андижан" },
      { val: "Xonobod shahri", uz: "Xonobod shahri", ru: "г. Ханабад" },
      { val: "Asaka tumani", uz: "Asaka tumani", ru: "Асакинский район" },
      { val: "Baliqchi tumani", uz: "Baliqchi tumani", ru: "Балыкчинский район" },
      { val: "Bo'ston tumani", uz: "Bo'ston tumani", ru: "Бостанский район" },
      { val: "Buloqboshi tumani", uz: "Buloqboshi tumani", ru: "Булакбашинский район" },
      { val: "Izboskan tumani", uz: "Izboskan tumani", ru: "Избасканский район" },
      { val: "Jalaquduq tumani", uz: "Jalaquduq tumani", ru: "Джалакудукский район" },
      { val: "Marhamat tumani", uz: "Marhamat tumani", ru: "Мархаматский район" },
      { val: "Oltinko'l tumani", uz: "Oltinko'l tumani", ru: "Алтынкульский район" },
      { val: "Paxtaobod tumani", uz: "Paxtaobod tumani", ru: "Пахтаабадский район" },
      { val: "Qo'rg'ontepa tumani", uz: "Qo'rg'ontepa tumani", ru: "Кургантепинский район" },
      { val: "Shahrixon tumani", uz: "Shahrixon tumani", ru: "Шахриханский район" },
      { val: "Ulug'nor tumani", uz: "Ulug'nor tumani", ru: "Улугнорский район" },
      { val: "Xo'jaobod tumani", uz: "Xo'jaobod tumani", ru: "Ходжаабадский район" }
    ]
  },
  {
    groupUz: "Buxoro viloyati",
    groupRu: "Бухарская область",
    items: [
      { val: "Buxoro", uz: "Buxoro viloyati (Barchasi)", ru: "Бухарская область (Все)" },
      { val: "Buxoro shahri", uz: "Buxoro shahri", ru: "г. Бухара" },
      { val: "Kogon shahri", uz: "Kogon shahri", ru: "г. Каган" },
      { val: "G'ijduvon tumani", uz: "G'ijduvon tumani", ru: "Гиждуванский район" },
      { val: "Jondor tumani", uz: "Jondor tumani", ru: "Жондорский район" },
      { val: "Kogon tumani", uz: "Kogon tumani", ru: "Каганский район" },
      { val: "Olot tumani", uz: "Olot tumani", ru: "Алатский район" },
      { val: "Peshku tumani", uz: "Peshku tumani", ru: "Пешкунский район" },
      { val: "Qorako'l tumani", uz: "Qorako'l tumani", ru: "Каракульский район" },
      { val: "Qorovulbozor tumani", uz: "Qorovulbozor tumani", ru: "Караулбазарский район" },
      { val: "Romitan tumani", uz: "Romitan tumani", ru: "Ромитанский район" },
      { val: "Shofirkon tumani", uz: "Shofirkon tumani", ru: "Шафирканский район" },
      { val: "Vobkent tumani", uz: "Vobkent tumani", ru: "Вабкентский район" }
    ]
  },
  {
    groupUz: "Farg'ona viloyati",
    groupRu: "Ферганская область",
    items: [
      { val: "Farg'ona", uz: "Farg'ona viloyati (Barchasi)", ru: "Ферганская область (Все)" },
      { val: "Farg'ona shahri", uz: "Farg'ona shahri", ru: "г. Фергана" },
      { val: "Qo'qon shahri", uz: "Qo'qon shahri", ru: "г. Коканд" },
      { val: "Marg'ilon shahri", uz: "Marg'ilon shahri", ru: "г. Маргилан" },
      { val: "Quvasoy shahri", uz: "Quvasoy shahri", ru: "г. Кувасай" },
      { val: "Bag'dod tumani", uz: "Bag'dod tumani", ru: "Багдадский район" },
      { val: "Beshariq tumani", uz: "Beshariq tumani", ru: "Бешарыкский район" },
      { val: "Buvayda tumani", uz: "Buvayda tumani", ru: "Бувайдинский район" },
      { val: "Dang'ara tumani", uz: "Dang'ara tumani", ru: "Дангаринский район" },
      { val: "Furqat tumani", uz: "Furqat tumani", ru: "Фуркатский район" },
      { val: "Oltiariq tumani", uz: "Oltiariq tumani", ru: "Алтыарыкский район" },
      { val: "Qo'shtepa tumani", uz: "Qo'shtepa tumani", ru: "Куштепинский район" },
      { val: "Quva tumani", uz: "Quva tumani", ru: "Кувинский район" },
      { val: "Rishton tumani", uz: "Rishton tumani", ru: "Риштанский район" },
      { val: "So'x tumani", uz: "So'x tumani", ru: "Сохский район" },
      { val: "Toshloq tumani", uz: "Toshloq tumani", ru: "Ташлакский район" },
      { val: "Uchko'prik tumani", uz: "Uchko'prik tumani", ru: "Учкуприкский район" },
      { val: "O'zbekiston tumani", uz: "O'zbekiston tumani", ru: "Узбекистанский район" },
      { val: "Yozyovon tumani", uz: "Yozyovon tumani", ru: "Язъяванский район" }
    ]
  },
  {
    groupUz: "Jizzax viloyati",
    groupRu: "Джизакская область",
    items: [
      { val: "Jizzax", uz: "Jizzax viloyati (Barchasi)", ru: "Джизакская область (Все)" },
      { val: "Jizzax shahri", uz: "Jizzax shahri", ru: "г. Джизак" },
      { val: "Arnasoy tumani", uz: "Arnasoy tumani", ru: "Арнасайский район" },
      { val: "Baxmal tumani", uz: "Baxmal tumani", ru: "Бахмальский район" },
      { val: "Do'stlik tumani", uz: "Do'stlik tumani", ru: "Дустликский район" },
      { val: "Forish tumani", uz: "Forish tumani", ru: "Фаришский район" },
      { val: "G'allaorol tumani", uz: "G'allaorol tumani", ru: "Галляаральский район" },
      { val: "Mirzacho'l tumani", uz: "Mirzacho'l tumani", ru: "Мирзачульский район" },
      { val: "Paxtakor tumani", uz: "Paxtakor tumani", ru: "Пахтакорский район" },
      { val: "Sharof Rashidov tumani", uz: "Sharof Rashidov tumani", ru: "Шараф-Рашидовский район" },
      { val: "Yangiobod tumani", uz: "Yangiobod tumani", ru: "Янгиабадский район" },
      { val: "Zafarobod tumani", uz: "Zafarobod tumani", ru: "Зафарабадский район" },
      { val: "Zarbdor tumani", uz: "Zarbdor tumani", ru: "Зарбдарский район" },
      { val: "Zomin tumani", uz: "Zomin tumani", ru: "Зааминский район" }
    ]
  },
  {
    groupUz: "Namangan viloyati",
    groupRu: "Наманганская область",
    items: [
      { val: "Namangan", uz: "Namangan viloyati (Barchasi)", ru: "Наманганская область (Все)" },
      { val: "Namangan shahri", uz: "Namangan shahri", ru: "г. Наманган" },
      { val: "Chortoq tumani", uz: "Chortoq tumani", ru: "Чартакский район" },
      { val: "Chust tumani", uz: "Chust tumani", ru: "Чустский район" },
      { val: "Kosonsoy tumani", uz: "Kosonsoy tumani", ru: "Касансайский район" },
      { val: "Mingbuloq tumani", uz: "Mingbuloq tumani", ru: "Мингбулакский район" },
      { val: "Norin tumani", uz: "Norin tumani", ru: "Нарынский район" },
      { val: "Pop tumani", uz: "Pop tumani", ru: "Папский район" },
      { val: "To'raqo'rg'on tumani", uz: "To'raqo'rg'on tumani", ru: "Туракурганский район" },
      { val: "Uchqo'rg'on tumani", uz: "Uchqo'rg'on tumani", ru: "Учкурганский район" },
      { val: "Uychi tumani", uz: "Uychi tumani", ru: "Уйчинский район" },
      { val: "Yangiqo'rg'on tumani", uz: "Yangiqo'rg'on tumani", ru: "Янгикурганский район" }
    ]
  },
  {
    groupUz: "Navoiy viloyati",
    groupRu: "Навоийская область",
    items: [
      { val: "Navoiy", uz: "Navoiy viloyati (Barchasi)", ru: "Навоийская область (Все)" },
      { val: "Navoiy shahri", uz: "Navoiy shahri", ru: "г. Навои" },
      { val: "Zarafshon shahri", uz: "Zarafshon shahri", ru: "г. Зарафшан" },
      { val: "G'ozg'on shahri", uz: "G'ozg'on shahri", ru: "г. Газган" },
      { val: "Karmana tumani", uz: "Karmana tumani", ru: "Карманинский район" },
      { val: "Konimex tumani", uz: "Konimex tumani", ru: "Канимехский район" },
      { val: "Navbahor tumani", uz: "Navbahor tumani", ru: "Навбахорский район" },
      { val: "Nurota tumani", uz: "Nurota tumani", ru: "Нуратинский район" },
      { val: "Qiziltepa tumani", uz: "Qiziltepa tumani", ru: "Кызылтепинский район" },
      { val: "Tomdi tumani", uz: "Tomdi tumani", ru: "Тамдынский район" },
      { val: "Uchquduq tumani", uz: "Uchquduq tumani", ru: "Учкудукский район" },
      { val: "Xatirchi tumani", uz: "Xatirchi tumani", ru: "Хатырчинский район" }
    ]
  },
  {
    groupUz: "Qashqadaryo viloyati",
    groupRu: "Кашкадарьинская область",
    items: [
      { val: "Qashqadaryo", uz: "Qashqadaryo viloyati (Barchasi)", ru: "Кашкадарьинская область (Все)" },
      { val: "Qarshi shahri", uz: "Qarshi shahri", ru: "г. Карши" },
      { val: "Shahrisabz shahri", uz: "Shahrisabz shahri", ru: "г. Шахрисабз" },
      { val: "Chiroqchi tumani", uz: "Chiroqchi tumani", ru: "Чиракчинский район" },
      { val: "Dehqonobod tumani", uz: "Dehqonobod tumani", ru: "Дехканабадский район" },
      { val: "G'uzor tumani", uz: "G'uzor tumani", ru: "Гузарский район" },
      { val: "Kasbi tumani", uz: "Kasbi tumani", ru: "Касбийский район" },
      { val: "Kitob tumani", uz: "Kitob tumani", ru: "Китабский район" },
      { val: "Ko'kdala tumani", uz: "Ko'kdala tumani", ru: "Кукдалинский район" },
      { val: "Koson tumani", uz: "Koson tumani", ru: "Касанский район" },
      { val: "Mirishkor tumani", uz: "Mirishkor tumani", ru: "Миришкорский район" },
      { val: "Muborak tumani", uz: "Muborak tumani", ru: "Мубарекский район" },
      { val: "Nishon tumani", uz: "Nishon tumani", ru: "Нишанский район" },
      { val: "Qamashi tumani", uz: "Qamashi tumani", ru: "Камашинский район" },
      { val: "Yakkabog' tumani", uz: "Yakkabog' tumani", ru: "Яккабагский район" }
    ]
  },
  {
    groupUz: "Qoraqalpog'iston Respublikasi",
    groupRu: "Республика Каракалпакстан",
    items: [
      { val: "Qoraqalpog'iston", uz: "Qoraqalpog'iston (Barchasi)", ru: "Каракалпакстан (Все)" },
      { val: "Nukus shahri", uz: "Nukus shahri", ru: "г. Нукус" },
      { val: "Amudaryo tumani", uz: "Amudaryo tumani", ru: "Амударьинский район" },
      { val: "Beruniy tumani", uz: "Beruniy tumani", ru: "Берунийский район" },
      { val: "Bo'zatov tumani", uz: "Bo'zatov tumani", ru: "Бозатауский район" },
      { val: "Chimboy tumani", uz: "Chimboy tumani", ru: "Чимбайский район" },
      { val: "Ellikqal'a tumani", uz: "Ellikqal'a tumani", ru: "Элликкалинский район" },
      { val: "Kegeyli tumani", uz: "Kegeyli tumani", ru: "Кегейлийский район" },
      { val: "Mo'ynoq tumani", uz: "Mo'ynoq tumani", ru: "Муйнакский район" },
      { val: "Qanliko'l tumani", uz: "Qanliko'l tumani", ru: "Канлыкульский район" },
      { val: "Qo'ng'irot tumani", uz: "Qo'ng'irot tumani", ru: "Кунградский район" },
      { val: "Qorao'zak tumani", uz: "Qorao'zak tumani", ru: "Караузякский район" },
      { val: "Shumanay tumani", uz: "Shumanay tumani", ru: "Шуманайский район" },
      { val: "Taxiatosh tumani", uz: "Taxiatosh tumani", ru: "Тахиаташский район" },
      { val: "Taxtako'pir tumani", uz: "Taxtako'pir tumani", ru: "Тахтакупырский район" },
      { val: "To'rtko'l tumani", uz: "To'rtko'l tumani", ru: "Турткульский район" },
      { val: "Xo'jayli tumani", uz: "Xo'jayli tumani", ru: "Ходжейлийский район" }
    ]
  },
  {
    groupUz: "Samarqand viloyati",
    groupRu: "Самаркандская область",
    items: [
      { val: "Samarqand", uz: "Samarqand viloyati (Barchasi)", ru: "Самаркандская область (Все)" },
      { val: "Samarqand shahri", uz: "Samarqand shahri", ru: "г. Самарканд" },
      { val: "Kattaqo'rg'on shahri", uz: "Kattaqo'rg'on shahri", ru: "г. Каттакурган" },
      { val: "Bulung'ur tumani", uz: "Bulung'ur tumani", ru: "Булунгурский район" },
      { val: "Ishtixon tumani", uz: "Ishtixon tumani", ru: "Иштыханский район" },
      { val: "Jomboy tumani", uz: "Jomboy tumani", ru: "Джамбайский район" },
      { val: "Narpay tumani", uz: "Narpay tumani", ru: "Нарпайский район" },
      { val: "Nurobod tumani", uz: "Nurobod tumani", ru: "Нурабадский район" },
      { val: "Oqdaryo tumani", uz: "Oqdaryo tumani", ru: "Акдарьинский район" },
      { val: "Pastdarg'om tumani", uz: "Pastdarg'om tumani", ru: "Пастдаргомский район" },
      { val: "Paxtachi tumani", uz: "Paxtachi tumani", ru: "Пахтачийский район" },
      { val: "Payariq tumani", uz: "Payariq tumani", ru: "Пайарыкский район" },
      { val: "Qo'shrabot tumani", uz: "Qo'shrabot tumani", ru: "Кушрабадский район" },
      { val: "Toyloq tumani", uz: "Toyloq tumani", ru: "Тайлакский район" },
      { val: "Urgut tumani", uz: "Urgut tumani", ru: "Ургутский район" }
    ]
  },
  {
    groupUz: "Sirdaryo viloyati",
    groupRu: "Сырдарьинская область",
    items: [
      { val: "Sirdaryo", uz: "Sirdaryo viloyati (Barchasi)", ru: "Сырдарьинская область (Все)" },
      { val: "Guliston shahri", uz: "Guliston shahri", ru: "г. Гулистан" },
      { val: "Shirin shahri", uz: "Shirin shahri", ru: "г. Ширин" },
      { val: "Yangiyer shahri", uz: "Yangiyer shahri", ru: "г. Янгиер" },
      { val: "Boyovut tumani", uz: "Boyovut tumani", ru: "Баяутский район" },
      { val: "Mirzaobod tumani", uz: "Mirzaobod tumani", ru: "Мирзаабадский район" },
      { val: "Oqoltin tumani", uz: "Oqoltin tumani", ru: "Акалтынский район" },
      { val: "Sardoba tumani", uz: "Sardoba tumani", ru: "Сардобинский район" },
      { val: "Sayxunobod tumani", uz: "Sayxunobod tumani", ru: "Сайхунабадский район" },
      { val: "Xovos tumani", uz: "Xovos tumani", ru: "Хавастский район" }
    ]
  },
  {
    groupUz: "Surxondaryo viloyati",
    groupRu: "Сурхандарьинская область",
    items: [
      { val: "Surxondaryo", uz: "Surxondaryo viloyati (Barchasi)", ru: "Сурхандарьинская область (Все)" },
      { val: "Termiz shahri", uz: "Termiz shahri", ru: "г. Термез" },
      { val: "Angor tumani", uz: "Angor tumani", ru: "Ангорский район" },
      { val: "Bandixon tumani", uz: "Bandixon tumani", ru: "Бандиханский район" },
      { val: "Boysun tumani", uz: "Boysun tumani", ru: "Байсунский район" },
      { val: "Denov tumani", uz: "Denov tumani", ru: "Денауский район" },
      { val: "Jarqo'rg'on tumani", uz: "Jarqo'rg'on tumani", ru: "Джаркурганский район" },
      { val: "Muzrabot tumani", uz: "Muzrabot tumani", ru: "Музрабадский район" },
      { val: "Oltinsoy tumani", uz: "Oltinsoy tumani", ru: "Алтынсайский район" },
      { val: "Qiziriq tumani", uz: "Qiziriq tumani", ru: "Кизирикский район" },
      { val: "Qumqo'rg'on tumani", uz: "Qumqo'rg'on tumani", ru: "Кумкурганский район" },
      { val: "Sariosiyo tumani", uz: "Sariosiyo tumani", ru: "Сариасийский район" },
      { val: "Sherobod tumani", uz: "Sherobod tumani", ru: "Шерабадский район" },
      { val: "Sho'rchi tumani", uz: "Sho'rchi tumani", ru: "Шурчинский район" },
      { val: "Uzun tumani", uz: "Uzun tumani", ru: "Узунский район" }
    ]
  },
  {
    groupUz: "Xorazm viloyati",
    groupRu: "Хорезмская область",
    items: [
      { val: "Xorazm", uz: "Xorazm viloyati (Barchasi)", ru: "Хорезмская область (Все)" },
      { val: "Urganch shahri", uz: "Urganch shahri", ru: "г. Ургенч" },
      { val: "Xiva shahri", uz: "Xiva shahri", ru: "г. Хива" },
      { val: "Bog'ot tumani", uz: "Bog'ot tumani", ru: "Багатский район" },
      { val: "Gurlan tumani", uz: "Gurlan tumani", ru: "Гурленский район" },
      { val: "Hazorasp tumani", uz: "Hazorasp tumani", ru: "Хазараспский район" },
      { val: "Qo'shko'pir tumani", uz: "Qo'shko'pir tumani", ru: "Кошкупырский район" },
      { val: "Shovot tumani", uz: "Shovot tumani", ru: "Шаватский район" },
      { val: "Tuproqqal'a tumani", uz: "Tuproqqal'a tumani", ru: "Тупраккалинский район" },
      { val: "Urganch tumani", uz: "Urganch tumani", ru: "Ургенчский район" },
      { val: "Xonqa tumani", uz: "Xonqa tumani", ru: "Ханкинский район" },
      { val: "Yangiariq tumani", uz: "Yangiariq tumani", ru: "Янгиарыкский район" },
      { val: "Yangibozor tumani", uz: "Yangibozor tumani", ru: "Янгибазарский район" }
    ]
  }
];

const FLAT_REGIONS = REGIONS_GROUPED.flatMap((g) => g.items);

const I18N = {
  uz: {
    all_regions: "Barcha hududlar (O'zbekiston)",
    cat_all: "Barchasi",
    cat_uz: "O'zbekiston",
    cat_world: "Dunyo",
    cat_local: "Xalq reportaj",
    reels_title: "Xalq reportajlari",
    reels_sub: "3 daqiqalik videolar (30 kun saqlanadi)",
    obj_title: "Yangi ochilgan obyektlar",
    obj_sub: "Hudud bo'yicha saralash",
    up_title: "Reportaj yuborish",
    up_sub: "Hududingizdagi yangilik yoki video reportajni yuboring",
    lbl_region: "Hudud",
    lbl_title: "Sarlavha",
    lbl_desc: "Tavsif",
    lbl_video: "Video havolasi (.mp4)",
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
    all_regions: "Все регионы (Узбекистан)",
    cat_all: "Все",
    cat_uz: "Узбекистан",
    cat_world: "Мир",
    cat_local: "Народный репортаж",
    reels_title: "Народные репортажи",
    reels_sub: "Видео до 3 минут (хранятся 30 дней)",
    obj_title: "Новые объекты",
    obj_sub: "Фильтр по регионам",
    up_title: "Отправить репортаж",
    up_sub: "Отправьте новость или видеорепортаж из вашего региона",
    lbl_region: "Регион",
    lbl_title: "Заголовок",
    lbl_desc: "Описание",
    lbl_video: "Ссылка на видео (.mp4)",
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

function getRegionLabel(val) {
  const found = FLAT_REGIONS.find((r) => r.val === val);
  return found ? found[currentLang] : val;
}

document.addEventListener("DOMContentLoaded", async () => {
  populateRegionSelects();
  applyLanguageUI();
  await registerTelegramUser();
  loadLiveWidgets();
  await loadTopSlides();
  await loadNews();
});

function buildGroupedOptions(includeAll) {
  let html = includeAll ? `<option value="ALL">${t("all_regions")}</option>` : "";
  REGIONS_GROUPED.forEach((grp) => {
    const label = currentLang === "ru" ? grp.groupRu : grp.groupUz;
    html += `<optgroup label="${label}">`;
    grp.items.forEach((item) => {
      html += `<option value="${item.val}">${item[currentLang]}</option>`;
    });
    html += `</optgroup>`;
  });
  return html;
}

function populateRegionSelects() {
  ["home-region-filter", "reels-region-filter", "objects-region-filter"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value || "ALL";
    el.innerHTML = buildGroupedOptions(true);
    el.value = prev;
  });

  ["rep-region", "adm-news-region", "adm-obj-region"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const prev = el.value || "O'zbekiston";
    el.innerHTML = buildGroupedOptions(false);
    el.value = prev;
  });
}

function setLanguage(lang) {
  if (currentLang === lang) return;
  currentLang = lang;
  populateRegionSelects();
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

async function registerTelegramUser() {
  const tgUser = tg?.initDataUnsafe?.user;
  const effectiveId = tgUser?.id ? Number(tgUser.id) : Number(ADMIN_TELEGRAM_ID);

  if (effectiveId === Number(ADMIN_TELEGRAM_ID)) {
    const adminBtn = document.getElementById("nav-admin-btn");
    if (adminBtn) adminBtn.style.display = "flex";
  }

  if (!tgUser) return;
  currentUser = tgUser;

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

function goHomeTop() {
  const homeNav = document.querySelector('.nav-btn[data-page="home"]');
  openPage("home", homeNav);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openPage(pageName, btnEl) {
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${pageName}`)?.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  if (pageName === "home") loadNews();
  if (pageName === "reels") loadReels();
  if (pageName === "objects") loadNewObjects();
  if (pageName === "admin") loadAdminDashboard();
}

/* 5 SLAYD — TOZA BANNERLAR ("1-Slayd" MATNISIZ) */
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

  // Agar bazada 1-4 ta slayd bo'lsa ham jami 5 ta slot to'liq ko'rinadi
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

async function loadNews() {
  const feed = document.getElementById("news-feed");
  if (!feed) return;
  feed.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const region = document.getElementById("home-region-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  let query = db
    .from("news")
    .select("*")
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(40);

  if (currentCategory !== "ALL") query = query.eq("category", currentCategory);
  if (region !== "ALL") query = query.eq("region", region);

  const { data: newsList, error } = await query;
  if (error) {
    feed.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  const { data: adsList } = await db
    .from("feed_ads")
    .select("*")
    .eq("is_active", true)
    .gt("expires_at", nowIso);

  if (!newsList || newsList.length === 0) {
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
            <span class="tag-badge">${getRegionLabel(item.region)}</span>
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

/* REPORTAJ BO'LIMI (HUDUD FILTRI BILAN) */
async function loadReels() {
  const container = document.getElementById("reels-feed");
  if (!container) return;
  container.innerHTML = `<div class="loader">${t("loading")}</div>`;

  const region = document.getElementById("reels-region-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  let query = db
    .from("news")
    .select("*")
    .eq("category", "local")
    .eq("is_approved", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (region !== "ALL") query = query.eq("region", region);

  const { data, error } = await query;
  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="loader">${t("empty_reels")}</div>`;
    return;
  }

  container.innerHTML = data
    .map((item) => {
      const title = pickLocalized(item.title_uz, item.title_ru);
      const content = pickLocalized(item.content_uz, item.content_ru);
      return `
        <article class="news-card">
          ${item.media_url ? `<video class="news-media" src="${item.media_url}" controls playsinline preload="metadata"></video>` : ""}
          <div class="news-body">
            <div class="news-meta">
              <span class="tag-badge">${getRegionLabel(item.region)}</span>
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

  const region = document.getElementById("objects-region-filter")?.value || "ALL";
  const nowIso = new Date().toISOString();

  let query = db
    .from("new_objects")
    .select("*")
    .eq("is_paid_active", true)
    .gt("expires_at", nowIso)
    .order("created_at", { ascending: false });

  if (region !== "ALL") query = query.eq("region", region);

  const { data, error } = await query;
  if (error) {
    container.innerHTML = `<div class="loader">${error.message}</div>`;
    return;
  }

  if (!data || data.length === 0) {
    container.innerHTML = `<div class="loader">${t("empty_obj")}</div>`;
    return;
  }

  container.innerHTML = data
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
              <span class="tag-badge">${getRegionLabel(obj.region)}</span>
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
  const region = document.getElementById("rep-region").value;
  const title = document.getElementById("rep-title").value.trim();
  const content = document.getElementById("rep-content").value.trim();
  const mediaUrl = document.getElementById("rep-media").value.trim();

  const { error } = await db.from("news").insert({
    category: "local",
    region,
    title_uz: title,
    content_uz: content,
    media_url: mediaUrl,
    media_type: "video",
    author_id: currentUser?.id || ADMIN_TELEGRAM_ID,
    is_approved: true
  });

  if (error) return alert(error.message);
  e.target.reset();
  populateRegionSelects();
  const reelsNav = document.querySelector('.nav-btn[data-page="reels"]');
  openPage("reels", reelsNav);
}

/* ADMIN */
function switchAdminTab(btnEl, tabName) {
  document.querySelectorAll(".a-tab").forEach((tab) => tab.classList.remove("active"));
  if (btnEl) btnEl.classList.add("active");

  document.querySelectorAll(".admin-panel").forEach((p) => p.classList.remove("active"));
  document.getElementById(`admin-tab-${tabName}`)?.classList.add("active");
}

async function loadAdminDashboard() {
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
        <span>[${getRegionLabel(o.region)}] ${o.title}</span>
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
  const category = document.getElementById("adm-news-cat").value;
  const region = document.getElementById("adm-news-region").value;
  const titleUz = document.getElementById("adm-news-title-uz").value.trim();
  const titleRu = document.getElementById("adm-news-title-ru").value.trim();
  const contentUz = document.getElementById("adm-news-content-uz").value.trim();
  const contentRu = document.getElementById("adm-news-content-ru").value.trim();
  const mediaUrl = document.getElementById("adm-news-media").value.trim();
  const mediaType = /\.(mp4|mov|webm)$/i.test(mediaUrl) ? "video" : "image";

  const { error } = await db.from("news").insert({
    category,
    region,
    title_uz: titleUz,
    title_ru: titleRu,
    content_uz: contentUz,
    content_ru: contentRu,
    media_url: mediaUrl,
    media_type: mediaUrl ? mediaType : null,
    author_id: ADMIN_TELEGRAM_ID,
    is_approved: true
  });

  if (error) return alert(error.message);
  e.target.reset();
  populateRegionSelects();
  loadAdminDashboard();
  loadNews();
}

async function saveTopSlide(e) {
  e.preventDefault();
  const slot = Number(document.getElementById("adm-slide-slot").value);
  const img = document.getElementById("adm-slide-img").value.trim();
  const link = document.getElementById("adm-slide-link").value.trim();
  const days = Number(document.getElementById("adm-slide-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const { error } = await db.from("top_slides").upsert({
    slot_number: slot,
    image_url: img,
    link_url: link,
    expires_at: expiresAt
  });

  if (error) return alert(error.message);
  e.target.reset();
  loadTopSlides();
  loadAdminLists();
}

async function saveFeedAd(e) {
  e.preventDefault();
  const title = document.getElementById("adm-ad-title").value.trim();
  const desc = document.getElementById("adm-ad-desc").value.trim();
  const img = document.getElementById("adm-ad-img").value.trim();
  const link = document.getElementById("adm-ad-link").value.trim();
  const days = Number(document.getElementById("adm-ad-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const { error } = await db.from("feed_ads").insert({
    title,
    description: desc,
    image_url: img,
    link_url: link,
    expires_at: expiresAt
  });

  if (error) return alert(error.message);
  e.target.reset();
  loadAdminLists();
}

async function saveNewObject(e) {
  e.preventDefault();
  const region = document.getElementById("adm-obj-region").value;
  const title = document.getElementById("adm-obj-title").value.trim();
  const desc = document.getElementById("adm-obj-desc").value.trim();
  const type = document.getElementById("adm-obj-type").value;
  const media = document.getElementById("adm-obj-media").value.trim();
  const link = document.getElementById("adm-obj-link").value.trim();
  const days = Number(document.getElementById("adm-obj-days").value);
  const expiresAt = new Date(Date.now() + days * 86400000).toISOString();

  const { error } = await db.from("new_objects").insert({
    region,
    title,
    description: desc,
    media_type: type,
    media_url: media,
    address_or_link: link,
    is_paid_active: true,
    expires_at: expiresAt
  });

  if (error) return alert(error.message);
  e.target.reset();
  populateRegionSelects();
  loadAdminDashboard();
}

async function deleteRow(tableName, column, value) {
  if (!confirm("Rostdan ham o'chirmoqchimisiz?")) return;
  const { error } = await db.from(tableName).delete().eq(column, value);
  if (error) return alert(error.message);
  loadAdminDashboard();
  loadTopSlides();
}
