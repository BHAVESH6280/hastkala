import type { Locale, Product, ProductTranslation } from "@/types/database";
import { getLanguageMeta } from "./languages";
import { INDIAN_LOCALE_PACKS } from "./indian-packs";

export interface Dictionary {
  brand: {
    name: string;
    tagline: string;
    subtitle: string;
  };
  nav: {
    home: string;
    shop: string;
    categories: string;
    artisans: string;
    about: string;
    contact: string;
    wishlist: string;
    cart: string;
    account: string;
    orders: string;
    sellerDashboard: string;
    adminDashboard: string;
    becomeArtisan: string;
    signIn: string;
    signOut: string;
  };
  home: {
    heroBadge: string;
    heroTitle: string;
    heroDesc: string;
    exploreCrafts: string;
    meetArtisans: string;
    categoriesEyebrow: string;
    categoriesTitle: string;
    categoriesDesc: string;
    featuredEyebrow: string;
    featuredTitle: string;
    featuredDesc: string;
    viewAllProducts: string;
    artisansEyebrow: string;
    artisansTitle: string;
    artisansDesc: string;
    viewAllArtisans: string;
    storyEyebrow: string;
    storyTitle: string;
    storyDesc: string;
    applyArtisan: string;
    trust1Title: string;
    trust1Desc: string;
    trust2Title: string;
    trust2Desc: string;
    trust3Title: string;
    trust3Desc: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCategories: string;
    minPrice: string;
    maxPrice: string;
    minRating: string;
    anyRating: string;
    sortNewest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortRating: string;
    applyFilters: string;
    clearFilters: string;
    showingResults: string;
    noProductsTitle: string;
    noProductsDesc: string;
    inStock: string;
    lowStock: string;
    outOfStock: string;
    addToCart: string;
    addedToCart: string;
    saveToWishlist: string;
    removeFromWishlist: string;
  };
  cart: {
    title: string;
    emptyTitle: string;
    emptyDesc: string;
    browseCrafts: string;
    subtotal: string;
    shipping: string;
    freeShipping: string;
    freeShippingNote: string;
    total: string;
    proceedCheckout: string;
    remove: string;
  };
  checkout: {
    title: string;
    shippingAddress: string;
    paymentMethod: string;
    codTitle: string;
    codDesc: string;
    placeOrder: string;
    placingOrder: string;
    orderSummary: string;
    notesPlaceholder: string;
  };
  orders: {
    title: string;
    emptyTitle: string;
    statuses: {
      placed: string;
      confirmed: string;
      packed: string;
      shipped: string;
      delivered: string;
      cancelled: string;
    };
  };
  notifications: {
    title: string;
    empty: string;
    markAllRead: string;
  };
  errors: {
    generic: string;
    unauthorized: string;
    network: string;
  };
  a11y: {
    languageSelector: string;
    openAssistant: string;
    micButton: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    placeholder: string;
    micStart: string;
    micStop: string;
    speak: string;
    stopSpeaking: string;
    clear: string;
    confirmAction: string;
    cancelAction: string;
  };
  footer: {
    marketplace: string;
    artisanCommunity: string;
    policies: string;
    craftPromise: string;
    copyright: string;
  };
}

export type DeepPartialDictionary = {
  [K in keyof Dictionary]?: Partial<{
    [P in keyof Dictionary[K]]: Dictionary[K][P] extends Record<string, string>
      ? Partial<Dictionary[K][P]>
      : Dictionary[K][P];
  }>;
};

const en: Dictionary = {
  brand: {
    name: "HASTKALA",
    tagline: "Every craft has a story.",
    subtitle: "Authentic Indian Handicrafts Marketplace",
  },
  nav: {
    home: "Home",
    shop: "Catalogue",
    categories: "Categories",
    artisans: "Artisans",
    about: "Our Story",
    contact: "Contact",
    wishlist: "Wishlist",
    cart: "Cart",
    account: "Account",
    orders: "Orders",
    sellerDashboard: "Seller Studio",
    adminDashboard: "Admin",
    becomeArtisan: "Become an Artisan",
    signIn: "Sign In",
    signOut: "Sign Out",
  },
  home: {
    heroBadge: "Direct from Master Artisans Across India",
    heroTitle: "Heirloom Craftsmanship, Woven with Living Heritage.",
    heroDesc:
      "Discover hand-thrown terracotta, handloom textiles, folk paintings, and carved woodcraft curated directly from verified craft clusters across India.",
    exploreCrafts: "Explore Handicrafts",
    meetArtisans: "Meet Our Artisans",
    categoriesEyebrow: "Curated Traditions",
    categoriesTitle: "Six Timeless Craft Disciplines",
    categoriesDesc:
      "Each category celebrates centuries-old regional techniques preserved by family workshops and master karigars.",
    featuredEyebrow: "Handpicked Creations",
    featuredTitle: "Featured Artisanal Pieces",
    featuredDesc:
      "Small-batch works crafted by hand with natural pigments, clay, brass, and handspun yarn.",
    viewAllProducts: "Browse Full Catalogue",
    artisansEyebrow: "The Makers",
    artisansTitle: "Voices from the Workshop",
    artisansDesc:
      "Every purchase sustains independent studios and preserves generational craft lineages.",
    viewAllArtisans: "View All Artisans",
    storyEyebrow: "Why HASTKALA",
    storyTitle: "Fair Provenance. Transparent Storytelling.",
    storyDesc:
      "We connect discerning patrons directly with verified Indian artisans—eliminating middlemen while honoring materials, origin, and time-tested craft.",
    applyArtisan: "Join as an Artisan",
    trust1Title: "Verified Artisan Studios",
    trust1Desc: "Every seller undergoes craft & studio verification before listing.",
    trust2Title: "Fair Karigar Earnings",
    trust2Desc: "Direct studio pricing with transparent craft provenance.",
    trust3Title: "Secure Ordering & COD",
    trust3Desc: "Real-time inventory checks, order tracking, and Cash on Delivery.",
  },
  catalog: {
    title: "Handicraft Catalogue",
    subtitle: "Explore authentic pieces crafted across India's heritage clusters.",
    searchPlaceholder: "Search pottery, Banarasi silk, Madhubani...",
    allCategories: "All Categories",
    minPrice: "Min ₹",
    maxPrice: "Max ₹",
    minRating: "Minimum Rating",
    anyRating: "Any Rating",
    sortNewest: "Newest Arrivals",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortRating: "Highest Rated",
    applyFilters: "Apply Filters",
    clearFilters: "Reset",
    showingResults: "Showing curated crafts",
    noProductsTitle: "No crafts match your current filters",
    noProductsDesc:
      "Try clearing filters or exploring another heritage craft discipline. New artisan listings appear here as studios publish approved creations.",
    inStock: "In Stock",
    lowStock: "Only a few left",
    outOfStock: "Sold Out",
    addToCart: "Add to Cart",
    addedToCart: "Added to Cart",
    saveToWishlist: "Save to Wishlist",
    removeFromWishlist: "Saved in Wishlist",
  },
  cart: {
    title: "Your Craft Basket",
    emptyTitle: "Your basket is empty",
    emptyDesc: "Explore handcrafted treasures from studios across India.",
    browseCrafts: "Explore Catalogue",
    subtotal: "Subtotal",
    shipping: "Shipping",
    freeShipping: "Free",
    freeShippingNote: "Complimentary pan-India shipping on orders above ₹1,499.",
    total: "Total",
    proceedCheckout: "Proceed to Checkout",
    remove: "Remove",
  },
  checkout: {
    title: "Checkout",
    shippingAddress: "Delivery Address",
    paymentMethod: "Payment Method",
    codTitle: "Cash on Delivery (COD)",
    codDesc: "Pay in cash or UPI upon doorstep delivery.",
    placeOrder: "Place Order",
    placingOrder: "Confirming Order...",
    orderSummary: "Order Summary",
    notesPlaceholder: "Delivery instructions or gift note (optional)",
  },
  orders: {
    title: "Your Orders",
    emptyTitle: "No orders placed yet",
    statuses: {
      placed: "Placed",
      confirmed: "Confirmed",
      packed: "Packed",
      shipped: "Shipped",
      delivered: "Delivered",
      cancelled: "Cancelled",
    },
  },
  notifications: {
    title: "Notifications",
    empty: "No notifications yet.",
    markAllRead: "Mark all read",
  },
  errors: {
    generic: "Something went wrong. Please try again.",
    unauthorized: "Please sign in to perform this action.",
    network: "Network error. Please check your connection and try again.",
  },
  a11y: {
    languageSelector: "Select website language",
    openAssistant: "Open HASTKALA AI & Voice Assistant",
    micButton: "Voice input microphone",
  },
  assistant: {
    title: "HASTKALA AI",
    subtitle: "Ask or speak in any Indian language",
    placeholder: "Ask for crafts, orders, artisans, or help listing...",
    micStart: "Speak",
    micStop: "Stop",
    speak: "Listen",
    stopSpeaking: "Stop",
    clear: "Clear",
    confirmAction: "Confirm",
    cancelAction: "Cancel",
  },
  footer: {
    marketplace: "Marketplace",
    artisanCommunity: "For Artisans",
    policies: "Policies & Trust",
    craftPromise:
      "Every piece on HASTKALA carries the signature, region, and lineage of the artisan who shaped it.",
    copyright: "HASTKALA. Every craft has a story.",
  },
};

const hi: Dictionary = {
  brand: {
    name: "हस्तकला (HASTKALA)",
    tagline: "हर शिल्प की अपनी एक कहानी है।",
    subtitle: "प्रामाणिक भारतीय हस्तशिल्प बाज़ार",
  },
  nav: {
    home: "होम",
    shop: "शिल्प संग्रह",
    categories: "श्रेणियाँ",
    artisans: "कारीगर",
    about: "हमारी कहानी",
    contact: "संपर्क",
    wishlist: "पसंद सूची",
    cart: "कार्ट",
    account: "खाता",
    orders: "ऑर्डर",
    sellerDashboard: "विक्रेता स्टूडियो",
    adminDashboard: "प्रबंधन",
    becomeArtisan: "कारीगर बनें",
    signIn: "साइन इन",
    signOut: "साइन आउट",
  },
  home: {
    heroBadge: "सीधे भारत भर के सिद्धस्त कारीगरों से",
    heroTitle: "जीवंत विरासत से बुनी, कालजयी हस्तकला।",
    heroDesc:
      "भारत के पारंपरिक शिल्प केंद्रों से सीधे प्राप्त हस्तनिर्मित मिट्टी के बर्तन, हथकरघा वस्त्र, लोक चित्रकला और काष्ठकला खोजें।",
    exploreCrafts: "हस्तशिल्प देखें",
    meetArtisans: "कारीगरों से मिलें",
    categoriesEyebrow: "विरासत परंपराएँ",
    categoriesTitle: "छह प्रमुख शिल्प विधाएँ",
    categoriesDesc:
      "प्रत्येक श्रेणी पीढ़ियों से सहेजी गई क्षेत्रीय भारतीय कारीगरी का सम्मान करती है।",
    featuredEyebrow: "चयनित कृतियाँ",
    featuredTitle: "विशेष हस्तनिर्मित शिल्प",
    featuredDesc:
      "प्राकृतिक रंगों, मिट्टी, पीतल और हथकरघा सूत से सीमित मात्रा में निर्मित कृतियाँ।",
    viewAllProducts: "पूरा संग्रह देखें",
    artisansEyebrow: "शिल्पकार",
    artisansTitle: "कार्यशालाओं की आवाज़",
    artisansDesc:
      "आपकी हर खरीद स्वतंत्र कारीगर स्टूडियो और पारंपरिक कला को सशक्त बनाती है।",
    viewAllArtisans: "सभी कारीगर देखें",
    storyEyebrow: "हस्तकला क्यों",
    storyTitle: "सच्ची पहचान। पारदर्शी शिल्प कथा।",
    storyDesc:
      "हम ग्राहकों को सीधे सत्यापित भारतीय शिल्पकारों से जोड़ते हैं—ताकि प्रत्येक कला को उचित सम्मान और पारिश्रमिक मिले।",
    applyArtisan: "कारीगर के रूप में जुड़ें",
    trust1Title: "सत्यापित कारीगर स्टूडियो",
    trust1Desc: "प्रत्येक विक्रेता का शिल्प और कार्यशाला सत्यापन किया जाता है।",
    trust2Title: "कारीगरों को उचित मूल्य",
    trust2Desc: "बिना बिचौलियों के सीधा स्टूडियो मूल्य और पारदर्शिता।",
    trust3Title: "सुरक्षित ऑर्डर और COD",
    trust3Desc: "लाइव स्टॉक जांच, ऑर्डर ट्रैकिंग और कैश ऑन डिलीवरी उपलब्ध।",
  },
  catalog: {
    title: "हस्तशिल्प संग्रह",
    subtitle: "भारत के शिल्प केंद्रों से प्रामाणिक हस्तनिर्मित कृतियाँ।",
    searchPlaceholder: "मिट्टी के बर्तन, बनारसी साड़ी, मधुबनी खोजें...",
    allCategories: "सभी श्रेणियाँ",
    minPrice: "न्यूनतम ₹",
    maxPrice: "अधिकतम ₹",
    minRating: "न्यूनतम रेटिंग",
    anyRating: "कोई भी रेटिंग",
    sortNewest: "नवीनतम",
    sortPriceAsc: "मूल्य: कम से अधिक",
    sortPriceDesc: "मूल्य: अधिक से कम",
    sortRating: "सर्वोच्च रेटिंग",
    applyFilters: "फ़िल्टर लागू करें",
    clearFilters: "रीसेट करें",
    showingResults: "चयनित शिल्प कृतियाँ",
    noProductsTitle: "आपके फ़िल्टर से कोई शिल्प नहीं मिला",
    noProductsDesc:
      "कृपया फ़िल्टर बदलें या अन्य शिल्प श्रेणी देखें। सत्यापित कारीगरों द्वारा नए उत्पाद यहाँ प्रकाशित होते हैं।",
    inStock: "स्टॉक में उपलब्ध",
    lowStock: "केवल कुछ शेष",
    outOfStock: "स्टॉक समाप्त",
    addToCart: "कार्ट में जोड़ें",
    addedToCart: "कार्ट में जोड़ा गया",
    saveToWishlist: "पसंद में सहेजें",
    removeFromWishlist: "पसंद सूची में सहेजा गया",
  },
  cart: {
    title: "आपकी शिल्प टोकरी",
    emptyTitle: "आपकी टोकरी खाली है",
    emptyDesc: "भारत भर के कारीगरों की हस्तनिर्मित कृतियाँ देखें।",
    browseCrafts: "संग्रह देखें",
    subtotal: "उप-योग",
    shipping: "शिपिंग शुल्क",
    freeShipping: "निःशुल्क",
    freeShippingNote: "₹1,499 से अधिक के ऑर्डर पर भारत भर में निःशुल्क डिलीवरी।",
    total: "कुल राशि",
    proceedCheckout: "चेकआउट पर जाएं",
    remove: "हटाएं",
  },
  checkout: {
    title: "चेकआउट",
    shippingAddress: "डिलीवरी पता",
    paymentMethod: "भुगतान का तरीका",
    codTitle: "कैश ऑन डिलीवरी (COD)",
    codDesc: "डिलीवरी के समय नकद या UPI से भुगतान करें।",
    placeOrder: "ऑर्डर पक्का करें",
    placingOrder: "ऑर्डर दर्ज हो रहा है...",
    orderSummary: "ऑर्डर सारांश",
    notesPlaceholder: "डिलीवरी निर्देश या उपहार संदेश (वैकल्पिक)",
  },
  orders: {
    title: "आपके ऑर्डर",
    emptyTitle: "अभी तक कोई ऑर्डर नहीं है",
    statuses: {
      placed: "दर्ज",
      confirmed: "पुष्ट",
      packed: "पैक किया गया",
      shipped: "भेजा गया",
      delivered: "डिलीवर हुआ",
      cancelled: "रद्द",
    },
  },
  notifications: {
    title: "सूचनाएँ",
    empty: "अभी कोई सूचना नहीं है।",
    markAllRead: "सभी पढ़ी हुई मानें",
  },
  errors: {
    generic: "कुछ गड़बड़ हो गई। कृपया पुनः प्रयास करें।",
    unauthorized: "यह कार्य करने के लिए कृपया साइन इन करें।",
    network: "नेटवर्क त्रुटि। कृपया अपना इंटरनेट कनेक्शन जांचें।",
  },
  a11y: {
    languageSelector: "वेबसाइट की भाषा चुनें",
    openAssistant: "हस्तकला AI और वॉयस असिस्टेंट खोलें",
    micButton: "वॉयस इनपुट माइक्रोफ़ोन",
  },
  assistant: {
    title: "हस्तकला AI",
    subtitle: "अपनी भाषा में बोलें या लिखें",
    placeholder: "शिल्प, ऑर्डर, कारीगर या उत्पाद जोड़ने में मदद पूछें...",
    micStart: "बोलें",
    micStop: "रोकें",
    speak: "सुनें",
    stopSpeaking: "रोकें",
    clear: "साफ़ करें",
    confirmAction: "पुष्टि करें",
    cancelAction: "रद्द करें",
  },
  footer: {
    marketplace: "बाज़ार",
    artisanCommunity: "कारीगरों के लिए",
    policies: "नीतियाँ और विश्वास",
    craftPromise:
      "हस्तकला पर प्रत्येक कृति अपने शिल्पकार के क्षेत्र, परंपरा और हस्ताक्षर को संजोती है।",
    copyright: "HASTKALA. हर शिल्प की अपनी एक कहानी है।",
  },
};

export const dictionaries: Record<string, Dictionary> = {
  en,
  hi,
};

function mergeDictionary(base: Dictionary, partial?: DeepPartialDictionary): Dictionary {
  if (!partial) return base;
  return {
    brand: { ...base.brand, ...partial.brand },
    nav: { ...base.nav, ...partial.nav },
    home: { ...base.home, ...partial.home },
    catalog: { ...base.catalog, ...partial.catalog },
    cart: { ...base.cart, ...partial.cart },
    checkout: { ...base.checkout, ...partial.checkout },
    orders: {
      ...base.orders,
      ...partial.orders,
      statuses: {
        ...base.orders.statuses,
        ...(partial.orders?.statuses ?? {}),
      },
    },
    notifications: { ...base.notifications, ...partial.notifications },
    errors: { ...base.errors, ...partial.errors },
    a11y: { ...base.a11y, ...partial.a11y },
    assistant: { ...base.assistant, ...partial.assistant },
    footer: { ...base.footer, ...partial.footer },
  };
}

const cachedDictionaries = new Map<string, Dictionary>([
  ["en", en],
  ["hi", hi],
]);

export function getDictionary(locale: Locale): Dictionary {
  const baseCode = getLanguageMeta(locale).code;
  const cached = cachedDictionaries.get(baseCode);
  if (cached) return cached;

  const pack = INDIAN_LOCALE_PACKS[baseCode];
  const merged = mergeDictionary(en, pack);
  cachedDictionaries.set(baseCode, merged);
  return merged;
}

export function getLocalizedProductContent(product: Product, locale: Locale) {
  const baseCode = getLanguageMeta(locale).code;
  const translation: ProductTranslation | undefined = (
    product.translations ?? []
  ).find((tr) => tr.locale === locale || tr.locale === baseCode);

  if (translation) {
    return {
      title: translation.title || product.title,
      shortDescription:
        translation.short_description || product.short_description,
      description: translation.description || product.description,
      craftStory: translation.craft_story || product.craft_story,
      materials: translation.materials ?? product.materials,
      careInstructions:
        translation.care_instructions ?? product.care_instructions,
      isAiTranslated:
        translation.is_ai_generated && !translation.is_edited_by_seller,
      translatedLocale: translation.locale,
    };
  }

  return {
    title:
      baseCode === "hi" && product.title_hi ? product.title_hi : product.title,
    shortDescription: product.short_description,
    description: product.description,
    craftStory: product.craft_story,
    materials: product.materials,
    careInstructions: product.care_instructions,
    isAiTranslated: false,
    translatedLocale: null,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
