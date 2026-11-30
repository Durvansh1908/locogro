/**
 * LocoGro Multilingual Localization Engine
 * Supports: English ('en'), Hindi ('hi'), Marathi ('mr')
 */

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export interface TranslationDictionary {
  // Brand & Nav
  appName: string;
  kiranaOs: string;
  tagline: string;
  storefront: string;
  shopkeeperPos: string;
  signOut: string;
  enterShopCode: string;
  shopCode: string;
  buyProducts: string;
  myOrders: string;
  myStore: string;
  findShop: string;
  account: string;
  verifiedCustomer: string;
  verifiedShopkeeper: string;

  // Hero Section
  heroBadge: string;
  heroTitle1: string;
  heroTitle2: string;
  heroSubtitle: string;
  findShopBtn: string;
  registerShopBtn: string;
  activeCartAt: string;
  badgeZeroInstall: string;
  badgeIsolation: string;
  badgeNpciUpi: string;

  // Discovery Section
  customerDiscovery: string;
  findKirana: string;
  findKiranaDesc: string;
  enterCodeTab: string;
  scanQrTab: string;
  browseStoresTab: string;
  cameraQrScanner: string;
  scanStandeeDesc: string;
  launchScanner: string;
  manualCodeEntry: string;
  cameraPrivacyTitle: string;
  cameraPrivacyDesc: string;

  // Customer Storefront
  storeTitle: string;
  searchPlaceholder: string;
  voiceOrder: string;
  voiceOrderDesc: string;
  allCategories: string;
  save: string;
  inStock: string;
  outOfStock: string;
  optionB: string;
  addToCart: string;
  added: string;
  yourCart: string;
  emptyCart: string;
  orderViaWhatsApp: string;
  fastDelivery: string;
  homeDelivery: string;
  counterPickup: string;
  orderType: string;
  totalPayable: string;
  subtotal: string;
  deliveryFee: string;
  freeDelivery: string;
  signInRequired: string;
  signInDesc: string;
  signInBtn: string;
  clearCart: string;
  proceedToCheckout: string;
  verifiedWhatsAppOrder: string;

  // Live Order Tracking Modal
  orderConfirmed: string;
  orderPacked: string;
  outForDelivery: string;
  orderDelivered: string;
  liveTracking: string;
  callShopkeeper: string;

  // Shopkeeper POS Sidebar & Dashboard
  posCounter: string;
  inventoryExpiry: string;
  scanWholesaleBill: string;
  udhaarLedger: string;
  whatsAppOrders: string;
  storeStandeeQr: string;
  analyticsReports: string;
  posTerminal: string;
  customerMobile: string;
  customerName: string;
  paymentMode: string;
  cashPayment: string;
  upiPayment: string;
  udhaarPayment: string;
  completeSale: string;
  printBill: string;
  quickAdd: string;
  stockQty: string;
  expiryAlert: string;
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    appName: 'LocoGro',
    kiranaOs: 'Kirana OS',
    tagline: 'WhatsApp-First Kirana Tech',
    storefront: 'Storefront',
    shopkeeperPos: 'Shopkeeper POS',
    signOut: 'Sign Out',
    enterShopCode: 'Enter Shop Code',
    shopCode: 'Shop Code',
    buyProducts: 'Buy Products',
    myOrders: 'My Orders',
    myStore: 'My Store',
    findShop: 'Find Your Shop',
    account: 'Account',
    verifiedCustomer: 'Verified Customer',
    verifiedShopkeeper: 'Verified Shopkeeper',

    heroBadge: 'Hyperlocal Kirana Network • Multi-Store Platform',
    heroTitle1: 'Your Local Kirana Store,',
    heroTitle2: 'Just a Scan Away',
    heroSubtitle: 'Discover local grocery stores, browse available products, and order directly from your preferred shop. Digitize wholesale bills, undated bulk expiry, and customer Udhaar with zero friction.',
    findShopBtn: 'Find Your Shop',
    registerShopBtn: 'Register Your Shop',
    activeCartAt: 'Active Cart at',
    badgeZeroInstall: 'Zero app install for customers',
    badgeIsolation: 'Verified store inventory isolation',
    badgeNpciUpi: 'NPCI UPI & WhatsApp compatible',

    customerDiscovery: 'Customer Store Discovery',
    findKirana: 'Find Your Local Kirana Store',
    findKiranaDesc: 'Enter a Shop Code or scan the QR code standee to instantly load live inventory, prices, and fast delivery.',
    enterCodeTab: 'Enter Shop Code',
    scanQrTab: 'Scan Shop QR',
    browseStoresTab: 'Browse All Shops',
    cameraQrScanner: 'Camera-Based Shop QR Scanner',
    scanStandeeDesc: 'Scan the QR code printed on the storefront standee or poster. Camera permission will only be requested when you click the button.',
    launchScanner: 'Launch QR Camera Scanner',
    manualCodeEntry: 'Manual Shop Code Entry',
    cameraPrivacyTitle: 'Privacy & Camera Guarantee',
    cameraPrivacyDesc: 'Your camera is used strictly in your browser to decode the QR token and stops immediately after scanning. If camera access is denied, you can also upload a photo of the QR code or type the Shop Code manually.',

    storeTitle: 'Kirana Storefront',
    searchPlaceholder: 'Search atta, oil, sugar, spices, dal, maggi...',
    voiceOrder: 'Voice Order',
    voiceOrderDesc: 'Tap to speak your grocery order in English or Hindi',
    allCategories: 'All',
    save: 'Save',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    optionB: 'Option B Alternative',
    addToCart: 'Add to Cart',
    added: 'Added',
    yourCart: 'Your Grocery Cart',
    emptyCart: 'Your cart is empty',
    orderViaWhatsApp: 'Order via WhatsApp',
    fastDelivery: '⚡ 10-Min Fast Kirana Delivery',
    homeDelivery: '🛵 Home Delivery',
    counterPickup: '🏪 Counter Pickup',
    orderType: 'Order Type',
    totalPayable: 'Total Payable',
    subtotal: 'Subtotal',
    deliveryFee: 'Delivery Fee',
    freeDelivery: 'FREE',
    signInRequired: 'Sign In / Register',
    signInDesc: 'Required to place order at this Kirana store',
    signInBtn: 'Sign In Now',
    clearCart: 'Clear Cart',
    proceedToCheckout: 'Proceed to Checkout',
    verifiedWhatsAppOrder: 'Verified WhatsApp order — Direct to',

    orderConfirmed: 'Order Confirmed! 🎉',
    orderPacked: 'Order Being Packed 🛍️',
    outForDelivery: 'Out for 10-Min Delivery 🛵',
    orderDelivered: 'Delivered Successfully! ✅',
    liveTracking: 'Live Order Tracker',
    callShopkeeper: 'Call Store Owner',

    posCounter: 'Billing POS Counter',
    inventoryExpiry: 'Inventory & Expiry',
    scanWholesaleBill: 'Scan Wholesale Bill',
    udhaarLedger: 'Udhaar Khata Ledger',
    whatsAppOrders: 'WhatsApp Orders',
    storeStandeeQr: 'Store Standee & QR',
    analyticsReports: 'Analytics & Reports',
    posTerminal: 'POS Terminal',
    customerMobile: 'Customer Phone (10-digit)',
    customerName: 'Customer Name',
    paymentMode: 'Payment Mode',
    cashPayment: 'Cash',
    upiPayment: 'UPI QR',
    udhaarPayment: 'Udhaar (Khata)',
    completeSale: 'Complete Sale & Print Bill',
    printBill: 'Print Receipt',
    quickAdd: 'Quick Add Item',
    stockQty: 'In Stock',
    expiryAlert: 'Expiry Alert',
  },

  hi: {
    appName: 'लोकोड्रो',
    kiranaOs: 'किराना ओएस',
    tagline: 'व्हाट्सएप-आधारित किराना तकनीक',
    storefront: 'स्टोरफ्रंट',
    shopkeeperPos: 'दुकानदार POS',
    signOut: 'साइन आउट',
    enterShopCode: 'दुकान कोड दर्ज करें',
    shopCode: 'दुकान कोड',
    buyProducts: 'सामान खरीदें',
    myOrders: 'मेरे ऑर्डर',
    myStore: 'मेरी दुकान',
    findShop: 'दुकान खोजें',
    account: 'खाता',
    verifiedCustomer: 'सत्यापित ग्राहक',
    verifiedShopkeeper: 'सत्यापित दुकानदार',

    heroBadge: 'हाइपरलोकल किराना नेटवर्क • मल्टी-स्टोर प्लेटफॉर्म',
    heroTitle1: 'आपकी स्थानीय किराना दुकान,',
    heroTitle2: 'बस एक स्कैन दूर',
    heroSubtitle: 'स्थानीय किराना दुकानें खोजें, उपलब्ध सामान देखें और सीधे अपनी पसंदीदा दुकान से ऑर्डर करें। थोक बिल, एक्सपायरी और ग्राहकों का उधार खाता बिना किसी झंझट के डिजिटल करें।',
    findShopBtn: 'अपनी दुकान खोजें',
    registerShopBtn: 'अपनी दुकान रजिस्टर करें',
    activeCartAt: 'सक्रिय कार्ट:',
    badgeZeroInstall: 'ग्राहकों के लिए किसी ऐप इंस्टॉल की जरूरत नहीं',
    badgeIsolation: 'सत्यापित अलग-अलग दुकान इन्वेंटरी',
    badgeNpciUpi: 'NPCI UPI और व्हाट्सएप अनुकूल',

    customerDiscovery: 'ग्राहक स्टोर खोज',
    findKirana: 'अपनी स्थानीय किराना दुकान खोजें',
    findKiranaDesc: 'लाइव सामान, कीमतें और 10 मिनट की तेज़ डिलीवरी देखने के लिए दुकान कोड दर्ज करें या QR स्कैन करें।',
    enterCodeTab: 'दुकान कोड',
    scanQrTab: 'QR स्कैन',
    browseStoresTab: 'सभी दुकानें',
    cameraQrScanner: 'कैमरा आधारित दुकान QR स्कैनर',
    scanStandeeDesc: 'दुकान के स्टैंडी या पोस्टर पर छपा QR कोड स्कैन करें। बटन दबाने पर ही कैमरा अनुमति मांगी जाएगी।',
    launchScanner: 'QR कैमरा स्कैनर चालू करें',
    manualCodeEntry: 'दुकान कोड खुद लिखें',
    cameraPrivacyTitle: 'प्राइवेसी और कैमरा गारंटी',
    cameraPrivacyDesc: 'कैमरा केवल QR कोड स्कैन करने के लिए आपके ब्राउज़र में उपयोग किया जाता है और स्कैन होते ही तुरंत बंद हो जाता है।',

    storeTitle: 'किराना स्टोर',
    searchPlaceholder: 'आटा, तेल, चीनी, मसाले, दाल, मैगी खोजें...',
    voiceOrder: 'बोलकर ऑर्डर करें',
    voiceOrderDesc: 'किराना सामान का नाम बोलकर कार्ट में जोड़ें',
    allCategories: 'सभी',
    save: 'बचत',
    inStock: 'स्टॉक में उपलब्ध',
    outOfStock: 'स्टॉक समाप्त',
    optionB: 'विकल्प बी (उपलब्ध विकल्प)',
    addToCart: 'कार्ट में जोड़ें',
    added: 'जोड़ दिया गया',
    yourCart: 'आपकी किराना कार्ट',
    emptyCart: 'आपकी कार्ट खाली है',
    orderViaWhatsApp: 'व्हाट्सएप पर ऑर्डर भेजें',
    fastDelivery: '⚡ 10 मिनट में तेज़ किराना डिलीवरी',
    homeDelivery: '🛵 होम डिलीवरी',
    counterPickup: '🏪 दुकान से पिकअप',
    orderType: 'ऑर्डर का प्रकार',
    totalPayable: 'कुल देय राशि',
    subtotal: 'सामान का मूल्य',
    deliveryFee: 'डिलीवरी शुल्क',
    freeDelivery: 'मुफ्त',
    signInRequired: 'साइन इन / रजिस्टर करें',
    signInDesc: 'इस किराना दुकान से खरीदने के लिए अनिवार्य है',
    signInBtn: 'अभी साइन इन करें',
    clearCart: 'कार्ट खाली करें',
    proceedToCheckout: 'ऑर्डर पूरा करें',
    verifiedWhatsAppOrder: 'सत्यापित व्हाट्सएप ऑर्डर — सीधे',

    orderConfirmed: 'ऑर्डर कन्फर्म हुआ! 🎉',
    orderPacked: 'सामान पैक किया जा रहा है 🛍️',
    outForDelivery: '10 मिनट की डिलीवरी के लिए निकला 🛵',
    orderDelivered: 'सफलतापूर्वक डिलीवर हो गया! ✅',
    liveTracking: 'लाइव ऑर्डर ट्रैकर',
    callShopkeeper: 'दुकानदार को कॉल करें',

    posCounter: 'बिलिंग POS काउंटर',
    inventoryExpiry: 'इन्वेंटरी और एक्सपायरी',
    scanWholesaleBill: 'थोक बिल स्कैन (OCR)',
    udhaarLedger: 'उधार खाता रजिस्टर',
    whatsAppOrders: 'व्हाट्सएप ऑर्डर्स',
    storeStandeeQr: 'दुकान स्टैंडी व QR कोड',
    analyticsReports: 'बिक्री रिपोर्ट व विश्लेषण',
    posTerminal: 'दुकानदार POS',
    customerMobile: 'ग्राहक का मोबाइल नंबर (10 अंक)',
    customerName: 'ग्राहक का नाम',
    paymentMode: 'भुगतान का प्रकार',
    cashPayment: 'नकद (Cash)',
    upiPayment: 'UPI क्यूआर',
    udhaarPayment: 'उधार खाता',
    completeSale: 'बिल पूरा करें और रसीद दें',
    printBill: 'रसीद प्रिंट करें',
    quickAdd: 'त्वरित सामान जोड़ें',
    stockQty: 'स्टॉक में',
    expiryAlert: 'एक्सपायरी चेतावनी',
  },

  mr: {
    appName: 'लोकोड्रो',
    kiranaOs: 'किराणा ओएस',
    tagline: 'व्हॉट्सॲप-आधारित किराणा तंत्रज्ञान',
    storefront: 'स्टोअरफ्रंट',
    shopkeeperPos: 'दुकानदार POS',
    signOut: 'लॉग आउट',
    enterShopCode: 'दुकान कोड टाका',
    shopCode: 'दुकान कोड',
    buyProducts: 'खरेदी करा',
    myOrders: 'माझ्या ऑर्डर्स',
    myStore: 'माझे दुकान',
    findShop: 'दुकान शोधा',
    account: 'खाते',
    verifiedCustomer: 'सत्यापित ग्राहक',
    verifiedShopkeeper: 'सत्यापित दुकानदार',

    heroBadge: 'हायपरलोकल किराणा नेटवर्क • मल्टी-स्टोअर प्लॅटफॉर्म',
    heroTitle1: 'आपले स्थानिक किराणा दुकान,',
    heroTitle2: 'फक्त एका स्कॅनवर',
    heroSubtitle: 'स्थानिक किराणा दुकाने शोधा, उपलब्ध वस्तू पहा आणि थेट आपल्या पसंतीच्या दुकानातून ऑर्डर करा. घाऊक बिले, एक्सपायरी आणि ग्राहकांचे उधारी खाते डिजिटल करा.',
    findShopBtn: 'आपले दुकान शोधा',
    registerShopBtn: 'आपल्या दुकानाची नोंदणी करा',
    activeCartAt: 'ॲक्टिव्ह कार्ट:',
    badgeZeroInstall: 'ग्राहकांसाठी ॲप इन्स्टॉल करण्याची गरज नाही',
    badgeIsolation: 'प्रत्येक दुकानाची स्वतंत्र इन्व्हेन्ट्री',
    badgeNpciUpi: 'NPCI UPI आणि व्हॉट्सॲप सुसंगत',

    customerDiscovery: 'ग्राहक स्टोअर शोध',
    findKirana: 'आपले स्थानिक किराणा स्टोअर शोधा',
    findKiranaDesc: 'थेट इन्व्हेन्ट्री, दर आणि 10 मिनिटांत जलद डिलिव्हरी पाहण्यासाठी दुकान कोड टाका किंवा QR स्कॅन करा.',
    enterCodeTab: 'दुकान कोड',
    scanQrTab: 'QR स्कॅन',
    browseStoresTab: 'सर्व दुकाने',
    cameraQrScanner: 'कॅमेरा आधारित दुकान QR स्कॅनर',
    scanStandeeDesc: 'दुकानावरील स्टँडी किंवा पोस्टरवरील QR कोड स्कॅन करा. बटण दाबल्यावरच कॅमेरा परवानगी विचारली जाईल.',
    launchScanner: 'QR कॅमेरा स्कॅनर सुरू करा',
    manualCodeEntry: 'दुकान कोड स्वतः टाका',
    cameraPrivacyTitle: 'गोपनीयता व कॅमेरा हमी',
    cameraPrivacyDesc: 'कॅमेरा फक्त QR कोड स्कॅन करण्यासाठी वापरला जातो आणि स्कॅन पूर्ण होताच लगेच बंद होतो.',

    storeTitle: 'किराणा स्टोअर',
    searchPlaceholder: 'आटा, तेल, साखर, मसाले, डाळ, मॅगी शोधा...',
    voiceOrder: 'आवाजाने ऑर्डर करा',
    voiceOrderDesc: 'किराणा मालाचे नाव बोलून कार्टमध्ये जोडा',
    allCategories: 'सर्व',
    save: 'बचत',
    inStock: 'उपलब्ध आहे',
    outOfStock: 'स्टॉक संपला',
    optionB: 'पर्याय ब (पर्यायी वस्तू)',
    addToCart: 'कार्टमध्ये जोडा',
    added: 'जोडले',
    yourCart: 'आपली किराणा कार्ट',
    emptyCart: 'आपली कार्ट रिकामी आहे',
    orderViaWhatsApp: 'व्हॉट्सॲपवर ऑर्डर पाठवा',
    fastDelivery: '⚡ 10 मिनिटांत जलद घरपोच डिलिव्हरी',
    homeDelivery: '🛵 होम डिलिव्हरी',
    counterPickup: '🏪 दुकानातून पिकअप',
    orderType: 'ऑर्डरचा प्रकार',
    totalPayable: 'एकूण देय रक्कम',
    subtotal: 'मालाची रक्कम',
    deliveryFee: 'डिलिव्हरी शुल्क',
    freeDelivery: 'मोफत',
    signInRequired: 'साइन इन / नोंदणी करा',
    signInDesc: 'या किराणा दुकानातून खरेदीसाठी आवश्यक आहे',
    signInBtn: 'आता साइन इन करा',
    clearCart: 'कार्ट रिकामी करा',
    proceedToCheckout: 'ऑर्डर पूर्ण करा',
    verifiedWhatsAppOrder: 'सत्यापित व्हॉट्सॲप ऑर्डर — थेट',

    orderConfirmed: 'ऑर्डर कन्फर्म झाली! 🎉',
    orderPacked: 'सामान पॅक केले जात आहे 🛍️',
    outForDelivery: '10 मिनिटांत डिलिव्हरीसाठी निघाले 🛵',
    orderDelivered: 'यशस्वीरित्या घरपोच दिले! ✅',
    liveTracking: 'थेट ऑर्डर ट्रॅकर',
    callShopkeeper: 'दुकानदाराला कॉल करा',

    posCounter: 'बिलिंग POS काउंटर',
    inventoryExpiry: 'इन्व्हेन्ट्री व एक्सपायरी',
    scanWholesaleBill: 'घाऊक बिल स्कॅन (OCR)',
    udhaarLedger: 'उधारी खाते रजिस्टर',
    whatsAppOrders: 'व्हॉट्सॲप ऑर्डर्स',
    storeStandeeQr: 'दुकान स्टँडी व QR कोड',
    analyticsReports: 'विक्री अहवाल व विश्लेषण',
    posTerminal: 'दुकानदार POS',
    customerMobile: 'ग्राहकाचा मोबाईल नंबर (10 अंक)',
    customerName: 'ग्राहकाचे नाव',
    paymentMode: 'पेमेंट पद्धत',
    cashPayment: 'रोख (Cash)',
    upiPayment: 'UPI क्यूआर',
    udhaarPayment: 'उधारी खाते',
    completeSale: 'बिल पूर्ण करा आणि पावती द्या',
    printBill: 'पावती प्रिंट करा',
    quickAdd: 'वस्तू त्वरित जोडा',
    stockQty: 'शिल्लक स्टॉक',
    expiryAlert: 'एक्सपायरी सूचना',
  }
};

/**
 * Universal Category Translator for Kirana FMCG items
 */
export const CATEGORY_TRANSLATIONS: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    'All': 'All',
    'Atta & Grains': 'Atta & Grains',
    'Oils & Ghee': 'Oils & Ghee',
    'Dal & Pulses': 'Dal & Pulses',
    'Spices & Essentials': 'Spices & Essentials',
    'Packaged Snacks': 'Packaged Snacks',
    'Beverages': 'Beverages',
    'Personal & Home Care': 'Personal & Home Care',
    'Dairy & Breakfast': 'Dairy & Breakfast',
    'Biscuits & Cookies': 'Biscuits & Cookies',
    'Chocolates & Sweets': 'Chocolates & Sweets',
    'Cleaning & Household': 'Cleaning & Household',
  },
  hi: {
    'All': 'सभी',
    'Atta & Grains': 'आटा और अनाज',
    'Oils & Ghee': 'तेल और घी',
    'Dal & Pulses': 'दालें और दलहन',
    'Spices & Essentials': 'मसाले और जरूरी सामान',
    'Packaged Snacks': 'पैक्ड स्नैक्स और नमकीन',
    'Beverages': 'पेय पदार्थ और चाय-कॉफी',
    'Personal & Home Care': 'घरेलू व व्यक्तिगत देखभाल',
    'Dairy & Breakfast': 'डेयरी और नाश्ता',
    'Biscuits & Cookies': 'बिस्कुट और कुकीज़',
    'Chocolates & Sweets': 'चॉकलेट और मिठाई',
    'Cleaning & Household': 'सफाई और घरेलू सामान',
  },
  mr: {
    'All': 'सर्व',
    'Atta & Grains': 'आटा आणि धान्य',
    'Oils & Ghee': 'खाद्यतेल आणि तूप',
    'Dal & Pulses': 'डाळी आणि कडधान्ये',
    'Spices & Essentials': 'मसाले आणि दैनंदिन वस्तू',
    'Packaged Snacks': 'पॅकेज्ड स्नॅक्स व फरसाण',
    'Beverages': 'पेये आणि चहा-कॉफी',
    'Personal & Home Care': 'घरगुती व वैयक्तिक काळजी',
    'Dairy & Breakfast': 'डेअरी आणि नाश्ता',
    'Biscuits & Cookies': 'बिस्किटे आणि कुकीज',
    'Chocolates & Sweets': 'चॉकलेट्स आणि मिठाई',
    'Cleaning & Household': 'स्वच्छता आणि घरगुती वस्तू',
  }
};

export function translateCategory(cat: string, lang: SupportedLanguage = 'en'): string {
  if (!cat) return '';
  const dict = CATEGORY_TRANSLATIONS[lang] || CATEGORY_TRANSLATIONS.en;
  return dict[cat] || cat;
}

export function getStoredLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const lang = localStorage.getItem('locogro_selected_language');
    if (lang === 'hi' || lang === 'mr' || lang === 'en') return lang;
  } catch {}
  return 'en';
}

export function setStoredLanguage(lang: SupportedLanguage) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('locogro_selected_language', lang);
    window.dispatchEvent(new CustomEvent('locogro_language_changed', { detail: lang }));
  } catch {}
}
