const { Telegraf } = require('telegraf');

const BOT_TOKEN = process.env.BOT_TOKEN || '9270325701:AAHlbEAj7KPryG-PsH4CyvS54zDo9urvPUQ';
const ADMIN_ID = 5748925491;

const bot = new Telegraf(BOT_TOKEN);

const COOLDOWN_MINUTES = 20;
const lastReply = new Map();

function canReply(userId) {
  if (!userId) return true;
  const now = Date.now();
  const prev = lastReply.get(userId) || 0;
  if (now - prev >= COOLDOWN_MINUTES * 60 * 1000) {
    lastReply.set(userId, now);
    return true;
  }
  return false;
}

// تطبيع النص العربي واللهجة اليمنية لتوحيد الحروف والكلمات المتشابهة
function normalizeText(text = '') {
  return text
    .toLowerCase()
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ً-ٟـ]/g, '') // إزالة التشكيل والتطويل
    .replace(/(.)\1{2,}/g, '$1$1') // تقليل تكرار الحروف الزائد مثل هلااااا -> هلاا
    .trim();
}

// ردود طبيعية وبسيطة (تتضمن ردود باللهجة اليمنية والفصحى البسيطة)
const replies = {
  greeting: [
    'هلا والله، حياك الله، وصلت رسالتك وبرد عليك أول ما أفضى.',
    'حيا الله من جانا، شفت رسالتك وبرد عليك قريب إن شاء الله.',
    'أهلاً وسهلاً، تسلم على تواصلك، أول ما أتفرغ برد عليك.',
    'مراحب يا غالي، وصلت رسالتك وبرد عليك بأقرب وقت.'
  ],
  yemeni_check: [
    'بخير والحمد لله، تسلم يا غالي. أنا مشغول شوي حالياً وبرد عليك أول ما أفضى.',
    'الله يسلمك ويعافيك، الأمور طيبة. شفت رسالتك وبرد عليك قريب إن شاء الله.',
    'حياك الله يا طيب، كل شي تمام. أول ما أكون فاضي برد عليك.'
  ],
  busy_where: [
    'مشغول شوي حالياً، أول ما أفضى برد عليك.',
    'عندي شوية شغل الآن، بمجرد ما أخلص بدخل أرد عليك.',
    'الآن مش متفرغ والله، لكن رسالتك وصلت وبرد عليك قريب.'
  ],
  urgent: [
    'وصلت رسالتك، إذا الموضوع مستعجل اكتب لي التفاصيل برسالة واحدة وبشوفها أول ما أمسك الجوال.',
    'تمام، وصل التنبيه. أول ما أفضى بدخل أشوف موضوعك وأرد عليك.'
  ],
  thanks: [
    'حياك الله، ما سوينا إلا الواجب.',
    'الله يعافيك ويسلمك، تحت أمرك بأي وقت.',
    'العفو يا غالي، تسلم.'
  ],
  call_contact: [
    'حالياً ما أقدر أرد مكالمات، اكتب لي هنا اللي تبيه وبرد عليك أول ما أفضى.',
    'الجوال بعيد شوي أو مشغول، اترك رسالتك هنا وبرد عليك قريب.'
  ],
  apology: [
    'لا تشيل هم، حصل خير ولا يهمك.',
    'عادي يا رجال، مسموح وما صار إلا الخير.'
  ],
  farewell: [
    'في أمان الله وحفظه.',
    'الله يحفظك، نلتقي على خير.'
  ],
  fallback: [
    'وصلت رسالتك، برد عليك أول ما أدخل.',
    'تمام، شفت رسالتك وبرد عليك قريب إن شاء الله.',
    'حياك الله، استلمت رسالتك وبرد عليك أول ما أفضى.'
  ]
};

// قاعدة كلمات مفتاحية واسعة تشمل الفصحى واللهجة اليمنية (صنعاني، إب، تعزي، عدني، عام)
const keywordRules = [
  {
    category: 'yemeni_check',
    keywords: [
      'كيفك', 'كيف حالك', 'كيف انت', 'كيف انته', 'كيف انتو', 'كيفكم',
      'ايش اخبارك', 'وش اخبارك', 'اش اخبارك', 'شخبارك', 'اخبارك', 'علومك', 'ايش علومك',
      'كيف الامور', 'كيف الوضع', 'كيف الحال', 'عساك بخير', 'ان شاء الله بخير',
      'مشتاقين', 'وين الغيبه', 'فين الغيبه', 'طولت الغيبه', 'عاش من شافك',
      'كيف الصحه', 'كيف الدنيا معك', 'مساك الله بالخير', 'صبحك الله بالخير',
      'قواك الله', 'الله يقويك', 'حيابك', 'حيا بك', 'يا مرحبا الساع', 'ارحب', 'ارحبو'
    ]
  },
  {
    category: 'greeting',
    keywords: [
      'السلام عليكم', 'سلام عليكم', 'السلام', 'سلام', 'سلامو',
      'هلا', 'اهلا', 'اهلين', 'مرحبا', 'مراحب', 'يا هلا', 'هلا والله', 'هلا وغلا',
      'صباح الخير', 'صباح النور', 'صباح الورد', 'صباحو',
      'مساء الخير', 'مساء النور', 'مساء الورد', 'مساؤو',
      'هاي', 'الو', 'الوو', 'يا طيب', 'يا غالي', 'يا خوي', 'يا اخي', 'يا صاحبي', 'يا شيخ'
    ]
  },
  {
    category: 'busy_where',
    keywords: [
      'وينك', 'فينك', 'وين انت', 'فين انت', 'اين انت', 'وين رحت', 'فين رحت',
      'موجود', 'فاضي', 'متاح', 'صاحي', 'نايم', 'راقد', 'مشغول', 'ترد', 'رد',
      'ليش ما ترد', 'ليه ما ترد', 'مالكم ما تردو', 'مالك ما ترد', 'ليش متاخر', 'ليه متاخر',
      'تاخرت', 'طولت', 'افتح', 'ادخل', 'شوف الخاص', 'شوف الرسائل', 'رد عليا', 'رد علي',
      'معك شغل', 'مش فاضي', 'مو فاضي', 'ما ترد', 'وين اختفيت', 'فين اختفيت'
    ]
  },
  {
    category: 'urgent',
    keywords: [
      'ضروري', 'مستعجل', 'عاجل', 'مهم', 'موضوع مهم', 'طوارئ', 'بسرعه', 'حالا',
      'ابغاك', 'ابي منك', 'اشتي منك', 'اشتيك', 'ابيك', 'اريدك', 'محتاجك', 'محتاج لك',
      'فزعتك', 'تكفى', 'بالله عليك', 'لا تتاخر', 'مشكله', 'ورطه', 'ساعدني', 'مساعده'
    ]
  },
  {
    category: 'call_contact',
    keywords: [
      'اتصل', 'بتصل', 'دق علي', 'بدق عليك', 'رن علي', 'مكالمه', 'اتصال',
      'جوالك مغلق', 'تلفونك مغلق', 'خارج التغطيه', 'ما ترد على الجوال', 'رقمك', 'واتس', 'واتساب'
    ]
  },
  {
    category: 'thanks',
    keywords: [
      'شكرا', 'مشكور', 'مشكورين', 'تسلم', 'يسلمو', 'الله يسلمك', 'يعطيك العافيه',
      'الله يعافيك', 'ما قصرت', 'بيض الله وجهك', 'كفيت ووفيت', 'جزاك الله خير',
      'بارك الله فيك', 'رحم الله والديك', 'تسلم يدك', 'ممنون', 'لا هنت', 'لاهنت'
    ]
  },
  {
    category: 'apology',
    keywords: [
      'اسف', 'معليش', 'سامحني', 'العذر', 'اعتذر', 'حقك علي', 'حقك عليا',
      'لا تواخذني', 'لا تؤاخذني', 'ازعجتك', 'المعذره', 'السموحه'
    ]
  },
  {
    category: 'farewell',
    keywords: [
      'مع السلامه', 'في امان الله', 'بحفظ الله', 'فمان الله', 'باي',
      'تصبح على خير', 'نوم العوافي', 'نشوفك على خير', 'نلتقي', 'سلامات'
    ]
  }
];

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function getReply(rawText = '') {
  const clean = normalizeText(rawText);
  if (!clean) return pick(replies.fallback);

  for (const rule of keywordRules) {
    const matched = rule.keywords.some((kw) => {
      const normalizedKw = normalizeText(kw);
      return clean.includes(normalizedKw);
    });
    if (matched) {
      return pick(replies[rule.category]);
    }
  }

  return pick(replies.fallback);
}

bot.on('business_message', async (ctx) => {
  try {
    const msg = ctx.businessMessage;
    if (!msg) return;

    const ownerId = ctx.businessConnection?.user?.id;
    if (msg.from && ownerId && msg.from.id === ownerId) return;

    if (!canReply(msg.from?.id)) return;

    const replyText = getReply(msg.text || '');

    await ctx.telegram.sendMessage(msg.chat.id, replyText, {
      business_connection_id: msg.business_connection_id,
      reply_parameters: { message_id: msg.message_id }
    });

    const sender = msg.from?.first_name || 'مستخدم';
    const username = msg.from?.username ? `@${msg.from.username}` : 'بدون يوزر';
    const preview = msg.text ? msg.text.slice(0, 150) : '[مرفق / وسائط]';

    await bot.telegram.sendMessage(
      ADMIN_ID,
      `رسالة جديدة عبر المحادثة الآلية:
من: ${sender} (${username})
الرسالة: ${preview}`
    ).catch(() => {});
  } catch (err) {
    console.error('Business message error:', err);
  }
});

bot.start((ctx) => {
  ctx.reply('البوت شغال وجاهز للرد التلقائي.');
});

bot.launch().then(() => {
  console.log('Telegram auto-reply bot is running...');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
