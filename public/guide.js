export const sources = {
  entitlement: {
    url: 'https://dfpd.gov.in/pradhan-mantri-garib-kalyan-anna-yojana/en',
    en: 'Food & Public Distribution Department',
    hi: 'खाद्य और सार्वजनिक वितरण विभाग',
  },
  portability: {
    url: 'https://dfpd.gov.in/faqs/en',
    en: 'Official ration portability FAQ',
    hi: 'राशन पोर्टेबिलिटी के आधिकारिक सवाल-जवाब',
  },
  cards: {
    url: 'https://nfsa.gov.in/portal/appl/',
    en: 'NFSA state food portals',
    hi: 'NFSA के राज्य खाद्य पोर्टल',
  },
  delhi: {
    url: 'https://www.nfsa.gov.in/State/DL',
    en: 'NFSA directory for Delhi',
    hi: 'दिल्ली की NFSA निर्देशिका',
  },
  grievances: {
    url: 'https://www.nfsa.gov.in/portal/State_UT_Online_Grievance_AA',
    en: 'State grievance portals',
    hi: 'राज्य शिकायत पोर्टल',
  },
  mera: {
    url: 'https://nfsa.gov.in/doc/FAQ_for_Mera_Ration_2.pdf',
    en: 'Official Mera Ration 2.0 FAQ',
    hi: 'मेरा राशन 2.0 के आधिकारिक सवाल-जवाब',
  },
};

export const topics = {
  entitlement: {
    icon: 'scale',
    pattern: /\b(how much|entitle\w*|quantity|phh|aay|kitna|kitne|kitni|[0-9]+\s*kg)\b|कितना|कितने|कितनी|मात्रा|अंत्योदय|अन्त्योदय/ui,
    en: {
      title: 'How much ration do I get?',
      label: 'Monthly entitlement',
      answer: 'A Priority Household (PHH) gets 5 kg of foodgrains per listed person each month. An Antyodaya Anna Yojana (AAY) household gets 35 kg per household each month.',
      next: 'Use the calculator with the category and number of people listed on your card. Check your state portal for the grain mix.',
    },
    hi: {
      title: 'मुझे कितना राशन मिलेगा?',
      label: 'महीने का राशन',
      answer: 'प्राथमिकता परिवार (PHH) को कार्ड में दर्ज हर सदस्य के लिए हर महीने 5 किलो अनाज मिलता है। अंत्योदय अन्न योजना (AAY) में पूरे परिवार को हर महीने 35 किलो अनाज मिलता है।',
      next: 'अपने कार्ड की श्रेणी और दर्ज सदस्यों की संख्या डालकर हिसाब देखें। किस अनाज की कितनी मात्रा मिलेगी, यह राज्य के पोर्टल पर देखें।',
    },
    links: ['entitlement'],
  },
  portability: {
    icon: 'location_on',
    pattern: /\b(another|other|different|outside|portab\w*|moved|migrant|onorc|one nation|dusre|doosre|dusri)\b|दूसर[ेीा]|अन्य राज्य|राज्य से बाहर|पोर्टेबिलिटी|वन नेशन/ui,
    en: {
      title: 'Can I collect in another state?',
      label: 'Ration portability',
      answer: 'One Nation One Ration Card lets NFSA cardholders collect foodgrains at a participating Fair Price Shop in another state using their existing ration card.',
      next: 'Ask the shop if it can process portability through its electronic point-of-sale device. Carry your ration card details and check that the collecting member’s Aadhaar is linked for authentication.',
    },
    hi: {
      title: 'क्या दूसरे राज्य में राशन मिल सकता है?',
      label: 'दूसरे राज्य में राशन',
      answer: 'वन नेशन वन राशन कार्ड के तहत NFSA कार्डधारक अपने मौजूदा राशन कार्ड से दूसरे राज्य की भाग लेने वाली राशन दुकान से अनाज ले सकते हैं।',
      next: 'दुकानदार से पूछें कि उसकी ई-पॉस मशीन पर दूसरे राज्य का राशन कार्ड चलेगा या नहीं। कार्ड की जानकारी साथ रखें और जाँचें कि राशन लेने वाले सदस्य का आधार कार्ड से जुड़ा हो।',
    },
    links: ['portability', 'mera'],
  },
  visit: {
    icon: 'badge',
    pattern: /\b(bring|carry|take with|document\w*|before|take to|proof|kya le|saath|visit)\b|साथ|लाना|ले जाऊँ|ले जाना|दस्तावेज़|दस्तावेज/ui,
    en: {
      title: 'What should I bring to the shop?',
      label: 'Before your visit',
      answer: 'Keep your ration card or card details handy. If your collection needs Aadhaar authentication, a listed household member whose Aadhaar is linked may need to be present.',
      next: 'Confirm shop hours and any local requirements with your Fair Price Shop. Ask for a receipt after collecting.',
    },
    hi: {
      title: 'दुकान पर क्या साथ ले जाऊँ?',
      label: 'दुकान जाने से पहले',
      answer: 'राशन कार्ड या उसकी जानकारी साथ रखें। अगर आधार प्रमाणीकरण ज़रूरी हो, तो कार्ड में दर्ज उस सदस्य को जाना पड़ सकता है जिसका आधार जुड़ा है।',
      next: 'दुकान का समय और ज़रूरी जानकारी दुकानदार से पूछें। राशन लेने के बाद रसीद माँगें।',
    },
    links: ['portability', 'cards'],
  },
  grievance: {
    icon: 'support_agent',
    pattern: /\b(complain\w*|grievance|denied|refus\w*|helpline|shortage|overcharg\w*|less ration|no ration|shikayat)\b|शिकायत|राशन नहीं|कम राशन|हेल्पलाइन|मना कर/ui,
    en: {
      title: 'What if I get less ration?',
      label: 'Get help',
      answer: 'If a shop gives you less than expected or refuses service, write down the date, shop details and what happened. Keep any receipt you received.',
      next: 'If you are in Delhi, call 1967 or 1800-11-0841. Elsewhere, use the NFSA directory of state grievance portals.',
    },
    hi: {
      title: 'अगर कम राशन मिले तो क्या करूँ?',
      label: 'शिकायत और मदद',
      answer: 'अगर दुकान से कम राशन मिले या राशन देने से मना किया जाए, तो तारीख, दुकान की जानकारी और क्या हुआ, लिख लें। रसीद मिले तो उसे संभालकर रखें।',
      next: 'दिल्ली में 1967 या 1800-11-0841 पर फ़ोन करें। दूसरे राज्यों के लिए NFSA की राज्य शिकायत पोर्टल सूची देखें।',
    },
    links: ['delhi', 'grievances'],
  },
  card: {
    icon: 'badge',
    pattern: /\b(apply|card (application|status)|new (ration )?card|lost (my )?(ration )?card|no (ration )?card|without (a )?(ration )?card|banwa\w*)\b|नया कार्ड|कार्ड बन|कार्ड नहीं|कार्ड खो|आवेदन/ui,
    en: {
      title: 'How do I apply for a ration card?',
      label: 'Ration card application',
      answer: 'Your state or union territory issues ration cards and sets the application procedure. Select your state in the NFSA directory to find its official food portal.',
      next: 'Use that portal or contact the local food office for current requirements and application status.',
    },
    hi: {
      title: 'राशन कार्ड के लिए आवेदन कैसे करूँ?',
      label: 'राशन कार्ड का आवेदन',
      answer: 'राशन कार्ड आपका राज्य या केंद्र शासित प्रदेश जारी करता है। अपने राज्य का आधिकारिक खाद्य पोर्टल NFSA की सूची में खोजें।',
      next: 'ज़रूरी दस्तावेज़ या आवेदन की स्थिति की जानकारी के लिए राज्य पोर्टल या स्थानीय खाद्य कार्यालय से संपर्क करें।',
    },
    links: ['cards'],
  },
  shop: {
    icon: 'storefront',
    pattern: /\b(nearest|nearby|near me|shop (locator|hours|open|location)|where.{0,30}(shop|ration)|dukaan kahan)\b|नज़दीकी|नजदीकी|पास की दुकान|दुकान कहाँ|दुकान कहां/ui,
    en: {
      title: 'Where is my nearest ration shop?',
      label: 'Find a ration shop',
      answer: 'Use the Locate Nearest FPS feature in the official Mera Ration 2.0 app. FPS means Fair Price Shop, the official name for a ration shop.',
      next: 'Confirm opening times and stock with the shop before going.',
    },
    hi: {
      title: 'मेरी नज़दीकी राशन दुकान कहाँ है?',
      label: 'राशन दुकान खोजें',
      answer: 'आधिकारिक मेरा राशन 2.0 ऐप में नज़दीकी FPS खोजें। FPS का मतलब उचित मूल्य की दुकान है, जिसे राशन दुकान भी कहते हैं।',
      next: 'जाने से पहले दुकान का समय और स्टॉक पता कर लें।',
    },
    links: ['mera'],
  },
  balance: {
    icon: 'receipt_long',
    pattern: /\b(balance|left|remaining|already collected|stock|transaction\w*)\b|बाकी|बचा|शेष|स्टॉक|लेनदेन/ui,
    en: {
      title: 'How can I check what ration is left?',
      label: 'Check what you collected',
      answer: 'RationSaathi estimates the full monthly entitlement. For your actual allotment and past collections, check the official Mera Ration 2.0 app or ask the shop for your transaction receipt.',
      next: 'Confirm current stock with your shop. Keep card numbers and OTPs out of this guide.',
    },
    hi: {
      title: 'बचा हुआ राशन कैसे देखें?',
      label: 'लिया हुआ राशन जाँचें',
      answer: 'राशनसाथी पूरे महीने के राशन का अनुमान देता है। असली आवंटन और पिछले लेनदेन के लिए आधिकारिक मेरा राशन 2.0 ऐप देखें या दुकान से रसीद माँगें।',
      next: 'स्टॉक की जानकारी दुकान से लें। इस गाइड में कार्ड नंबर या ओटीपी न लिखें।',
    },
    links: ['mera'],
  },
};

export const quickTopics = ['entitlement', 'portability', 'visit', 'grievance'];

const intentOrder = ['grievance', 'balance', 'card', 'shop', 'portability', 'visit', 'entitlement'];

export function identifyTopic(question) {
  const normalized = question.normalize('NFKC').toLowerCase();
  return intentOrder.find(key => topics[key].pattern.test(normalized)) ?? null;
}

export function monthlyGrain(category, members) {
  if (category === 'aay') return 35;
  if (category !== 'phh' || !Number.isInteger(members) || members < 1 || members > 99) {
    return null;
  }
  return members * 5;
}
