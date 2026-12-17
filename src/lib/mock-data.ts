import type {
  Category,
  Claim,
  FilterApplication,
  FilterPackage,
  Offer,
  Supplier,
} from "./types";

// All suppliers, offers and people below are fictional demo data.

const day = 86_400_000;
const iso = (offsetDays: number) =>
  new Date(Date.UTC(2026, 11, 17) + offsetDays * day).toISOString();

export const categories: Category[] = [
  { id: "c-home", slug: "home-kitchen", name: { el: "Σπίτι & Κουζίνα", en: "Home & Kitchen" }, icon: "home", hue: 205 },
  { id: "c-food", slug: "food-drinks", name: { el: "Τρόφιμα & Ποτά", en: "Food & Drinks" }, icon: "coffee", hue: 28 },
  { id: "c-beauty", slug: "beauty-care", name: { el: "Ομορφιά & Φροντίδα", en: "Beauty & Care" }, icon: "sparkles", hue: 335 },
  { id: "c-fitness", slug: "fitness-wellness", name: { el: "Fitness & Ευεξία", en: "Fitness & Wellness" }, icon: "dumbbell", hue: 160 },
  { id: "c-fashion", slug: "fashion", name: { el: "Μόδα", en: "Fashion" }, icon: "shirt", hue: 262 },
  { id: "c-tech", slug: "tech", name: { el: "Τεχνολογία", en: "Tech" }, icon: "smartphone", hue: 222 },
  { id: "c-kids", slug: "kids", name: { el: "Παιδί", en: "Kids" }, icon: "baby", hue: 45 },
  { id: "c-travel", slug: "travel-experiences", name: { el: "Ταξίδια & Εμπειρίες", en: "Travel & Experiences" }, icon: "plane", hue: 188 },
  { id: "c-pets", slug: "pets", name: { el: "Κατοικίδια", en: "Pets" }, icon: "paw", hue: 95 },
];

export const suppliers: Supplier[] = [
  {
    id: "s-aroma", slug: "aroma-roasters", name: "Aroma Roasters", initials: "AR", hue: 28,
    description: {
      el: "Μικρό καφεκοπτείο στη Θεσσαλονίκη. Φρεσκοκαβουρδισμένοι specialty καφέδες που φτάνουν στην πόρτα σου μέσα σε 48 ώρες.",
      en: "A small roastery in Thessaloniki. Freshly roasted specialty coffee at your door within 48 hours.",
    },
    eshopUrl: "https://example.com/aroma-roasters", categoryId: "c-food", contactEmail: "hello@aroma-roasters.example",
    status: "approved", isFeatured: true, couponQueryParam: "coupon", createdAt: iso(-90),
  },
  {
    id: "s-elaia", slug: "elaia-skincare", name: "Elaia Skincare", initials: "ES", hue: 335,
    description: {
      el: "Φυσικά καλλυντικά με βιολογικό ελαιόλαδο Κρήτης και βότανα ελληνικής γης.",
      en: "Natural skincare made with organic Cretan olive oil and Greek herbs.",
    },
    eshopUrl: "https://example.com/elaia-skincare", categoryId: "c-beauty", contactEmail: "care@elaia.example",
    status: "approved", isFeatured: true, couponQueryParam: "discount", createdAt: iso(-80),
  },
  {
    id: "s-oikia", slug: "oikia-living", name: "Oikia Living", initials: "OL", hue: 205,
    description: {
      el: "Είδη σπιτιού με καθαρό σχεδιασμό: κουζίνα, τραπέζι, οργάνωση και λευκά είδη.",
      en: "Homeware with clean design: kitchen, tableware, storage and linens.",
    },
    eshopUrl: "https://example.com/oikia-living", categoryId: "c-home", contactEmail: "info@oikia.example",
    status: "approved", isFeatured: true, createdAt: iso(-75),
  },
  {
    id: "s-kinisi", slug: "kinisi-fit", name: "Kinisi Fit", initials: "KF", hue: 160,
    description: {
      el: "Εξοπλισμός γυμναστικής για το σπίτι και συμπληρώματα διατροφής με ελληνική υποστήριξη.",
      en: "Home fitness equipment and supplements with local support.",
    },
    eshopUrl: "https://example.com/kinisi-fit", categoryId: "c-fitness", contactEmail: "team@kinisi.example",
    status: "approved", isFeatured: false, couponQueryParam: "code", createdAt: iso(-60),
  },
  {
    id: "s-nima", slug: "nima-apparel", name: "Nima Apparel", initials: "NA", hue: 262,
    description: {
      el: "Βασικά ρούχα από οργανικό βαμβάκι, ραμμένα στην Ελλάδα.",
      en: "Organic cotton essentials, made in Greece.",
    },
    eshopUrl: "https://example.com/nima-apparel", categoryId: "c-fashion", contactEmail: "hello@nima.example",
    status: "approved", isFeatured: false, createdAt: iso(-55),
  },
  {
    id: "s-volt", slug: "volt-gadgets", name: "Volt Gadgets", initials: "VG", hue: 222,
    description: {
      el: "Αξεσουάρ τεχνολογίας, ήχος και έξυπνο σπίτι με 2 χρόνια εγγύηση.",
      en: "Tech accessories, audio and smart home with a 2-year warranty.",
    },
    eshopUrl: "https://example.com/volt-gadgets", categoryId: "c-tech", contactEmail: "support@volt.example",
    status: "approved", isFeatured: false, couponQueryParam: "promo", createdAt: iso(-50),
  },
  {
    id: "s-mikros", slug: "mikros-kosmos", name: "Μικρός Κόσμος", initials: "ΜΚ", hue: 45,
    description: {
      el: "Ξύλινα παιχνίδια, βιβλία και είδη για το παιδικό δωμάτιο.",
      en: "Wooden toys, books and nursery essentials.",
    },
    eshopUrl: "https://example.com/mikros-kosmos", categoryId: "c-kids", contactEmail: "info@mikroskosmos.example",
    status: "approved", isFeatured: false, createdAt: iso(-40),
  },
  {
    id: "s-nisos", slug: "nisos-escapes", name: "Nisos Escapes", initials: "NE", hue: 188,
    description: {
      el: "Αποδράσεις και εμπειρίες σε μικρά ξενοδοχεία χαρακτήρα σε όλη την Ελλάδα.",
      en: "Getaways and experiences in small character hotels across Greece.",
    },
    eshopUrl: "https://example.com/nisos-escapes", categoryId: "c-travel", contactEmail: "book@nisos.example",
    status: "approved", isFeatured: true, createdAt: iso(-35),
  },
  {
    id: "s-filos", slug: "filos-pet", name: "Filos Pet Store", initials: "FP", hue: 95,
    description: {
      el: "Τροφές, λιχουδιές και αξεσουάρ για σκύλους και γάτες.",
      en: "Food, treats and accessories for dogs and cats.",
    },
    eshopUrl: "https://example.com/filos-pet", categoryId: "c-pets", contactEmail: "woof@filos.example",
    status: "pending", isFeatured: false, createdAt: iso(-2),
  },
  {
    id: "s-melisso", slug: "melisso-farm", name: "Melisso Farm", initials: "MF", hue: 40,
    description: {
      el: "Μέλι, γύρη και προϊόντα κυψέλης από οικογενειακό μελισσοκομείο στην Εύβοια.",
      en: "Honey, pollen and hive products from a family apiary in Evia.",
    },
    eshopUrl: "https://example.com/melisso-farm", categoryId: "c-food", contactEmail: "farm@melisso.example",
    status: "pending", isFeatured: false, createdAt: iso(-1),
  },
];

const defaultTerms = {
  el: "Ισχύει για μέλη του club. Δεν συνδυάζεται με άλλες προσφορές. Η αγορά ολοκληρώνεται στο e-shop του συνεργάτη.",
  en: "Valid for club members. Cannot be combined with other offers. The purchase is completed in the partner's e-shop.",
};

const pool = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => `${prefix}-${(4821 + i * 137).toString(36).toUpperCase()}${(i * 7 + 13).toString(36).toUpperCase()}`);

export const offers: Offer[] = [
  {
    id: "o-1", slug: "specialty-kafes-syndromi-3-minon", supplierId: "s-aroma", categoryId: "c-food", type: "product", status: "approved",
    title: { el: "Specialty καφές: πακέτο 3 x 250g", en: "Specialty coffee: 3 x 250g bundle" },
    summary: { el: "Τρεις single origin καφέδες, φρεσκοκαβουρδισμένοι.", en: "Three single origin coffees, freshly roasted." },
    description: {
      el: "Αιθιοπία, Κολομβία και Βραζιλία σε ένα πακέτο γνωριμίας. Επιλέγεις άλεσμα στο e-shop και καβουρδίζεται την ημέρα της αποστολής.",
      en: "Ethiopia, Colombia and Brazil in one tasting bundle. Choose your grind in the e-shop; roasted on the day of dispatch.",
    },
    terms: defaultTerms, minTier: "starter", originalPriceCents: 3600, memberPriceCents: 2590, discountPercent: 28, estSavingsCents: 1010,
    destinationUrl: "https://example.com/aroma-roasters/products/tasting-bundle", codeMode: "shared", sharedCode: "ALARCO28", pool: [], autoApply: true,
    endsAt: iso(45), perMemberLimit: 2, isFeatured: true, stats: { views: 1842, claims: 312, clicks: 271 }, createdAt: iso(-60),
  },
  {
    id: "o-2", slug: "elaia-20-se-olo-to-eshop", supplierId: "s-elaia", categoryId: "c-beauty", type: "store_coupon", status: "approved",
    title: { el: "-20% σε όλο το e-shop", en: "20% off the entire e-shop" },
    summary: { el: "Για παραγγελίες άνω των 30€, σε όλα τα προϊόντα.", en: "On orders over €30, across all products." },
    description: {
      el: "Ισχύει σε όλες τις σειρές περιποίησης προσώπου και σώματος, ακόμα και στα νέα λανσαρίσματα.",
      en: "Valid on every face and body care line, including new launches.",
    },
    terms: defaultTerms, minTier: "starter", discountKind: "percent", discountValue: 20, minOrderCents: 3000, discountPercent: 20, estSavingsCents: 900,
    destinationUrl: "https://example.com/elaia-skincare", codeMode: "shared", sharedCode: "CLUB20", pool: [], autoApply: true,
    endsAt: iso(30), perMemberLimit: 1, isFeatured: true, stats: { views: 2310, claims: 498, clicks: 455 }, createdAt: iso(-58),
  },
  {
    id: "o-3", slug: "oikia-dorepitagi-25", supplierId: "s-oikia", categoryId: "c-home", type: "voucher", status: "approved",
    title: { el: "Δωροεπιταγή 25€", en: "€25 gift voucher" },
    summary: { el: "Για αγορές άνω των 80€ σε είδη σπιτιού.", en: "For homeware purchases over €80." },
    description: {
      el: "Μοναδικός κωδικός μίας χρήσης. Εξαργυρώνεται στο ταμείο του e-shop, σε όλες τις κατηγορίες.",
      en: "A unique single-use code. Redeem at checkout across all categories.",
    },
    terms: defaultTerms, minTier: "vip", voucherValueCents: 2500, minOrderCents: 8000, estSavingsCents: 2500,
    destinationUrl: "https://example.com/oikia-living/cart", codeMode: "unique_pool", pool: pool("OIK25", 40), autoApply: false,
    endsAt: iso(60), perMemberLimit: 1, isFeatured: true, stats: { views: 1560, claims: 187, clicks: 174 }, createdAt: iso(-50),
  },
  {
    id: "o-4", slug: "set-antistasis-kinisi", supplierId: "s-kinisi", categoryId: "c-fitness", type: "product", status: "approved",
    title: { el: "Σετ λάστιχα αντίστασης 5 τεμαχίων", en: "Resistance band set, 5 pieces" },
    summary: { el: "Με λαβές, ιμάντες και θήκη μεταφοράς.", en: "With handles, straps and a carry bag." },
    description: {
      el: "Πέντε επίπεδα αντίστασης για προπόνηση όλου του σώματος στο σπίτι. Περιλαμβάνει οδηγό ασκήσεων στα ελληνικά.",
      en: "Five resistance levels for full-body training at home. Includes an exercise guide.",
    },
    terms: defaultTerms, minTier: "starter", originalPriceCents: 3490, memberPriceCents: 2190, discountPercent: 37, estSavingsCents: 1300,
    destinationUrl: "https://example.com/kinisi-fit/products/band-set", codeMode: "shared", sharedCode: "KINISI37", pool: [], autoApply: true,
    endsAt: iso(21), perMemberLimit: 1, isFeatured: true, stats: { views: 980, claims: 143, clicks: 120 }, createdAt: iso(-45),
  },
  {
    id: "o-5", slug: "nima-15-xoris-elaxisti", supplierId: "s-nima", categoryId: "c-fashion", type: "store_coupon", status: "approved",
    title: { el: "-15% χωρίς ελάχιστη παραγγελία", en: "15% off, no minimum order" },
    summary: { el: "Σε όλη τη συλλογή από οργανικό βαμβάκι.", en: "On the full organic cotton collection." },
    description: {
      el: "T-shirts, φούτερ και βασικά κομμάτια για κάθε μέρα. Δωρεάν αλλαγές για 30 ημέρες.",
      en: "T-shirts, sweatshirts and everyday essentials. Free exchanges for 30 days.",
    },
    terms: defaultTerms, minTier: "starter", discountKind: "percent", discountValue: 15, discountPercent: 15, estSavingsCents: 750,
    destinationUrl: "https://example.com/nima-apparel", codeMode: "shared", sharedCode: "NIMA15", pool: [], autoApply: false,
    endsAt: iso(75), perMemberLimit: 2, isFeatured: false, stats: { views: 1120, claims: 201, clicks: 166 }, createdAt: iso(-40),
  },
  {
    id: "o-6", slug: "asyrmata-akoustika-volt-air", supplierId: "s-volt", categoryId: "c-tech", type: "product", status: "approved",
    title: { el: "Ασύρματα ακουστικά Volt Air", en: "Volt Air wireless earbuds" },
    summary: { el: "Ενεργή ακύρωση θορύβου, 30 ώρες αυτονομία.", en: "Active noise cancelling, 30 hours of battery." },
    description: {
      el: "Ακουστικά με ANC, αδιάβροχα IPX5 και θήκη ασύρματης φόρτισης. Η VIP τιμή είναι η χαμηλότερη της χρονιάς.",
      en: "ANC earbuds, IPX5 water resistant, with a wireless charging case. The VIP price is the lowest of the year.",
    },
    terms: defaultTerms, minTier: "vip", originalPriceCents: 8990, memberPriceCents: 5490, discountPercent: 39, estSavingsCents: 3500,
    destinationUrl: "https://example.com/volt-gadgets/products/volt-air", codeMode: "unique_pool", pool: pool("VOLT", 25), autoApply: true,
    endsAt: iso(14), perMemberLimit: 1, isFeatured: true, stats: { views: 2675, claims: 164, clicks: 151 }, createdAt: iso(-30),
  },
  {
    id: "o-7", slug: "mikros-kosmos-dorepitagi-10", supplierId: "s-mikros", categoryId: "c-kids", type: "voucher", status: "approved",
    title: { el: "Δωροεπιταγή 10€", en: "€10 gift voucher" },
    summary: { el: "Για αγορές άνω των 35€ σε παιχνίδια και βιβλία.", en: "For toy and book purchases over €35." },
    description: {
      el: "Ιδανική για δώρα γενεθλίων. Κάθε μέλος παίρνει τον δικό του κωδικό μίας χρήσης.",
      en: "Perfect for birthday gifts. Each member receives their own single-use code.",
    },
    terms: defaultTerms, minTier: "starter", voucherValueCents: 1000, minOrderCents: 3500, estSavingsCents: 1000,
    destinationUrl: "https://example.com/mikros-kosmos", codeMode: "unique_pool", pool: pool("MK10", 60), autoApply: false,
    endsAt: iso(90), perMemberLimit: 1, isFeatured: false, stats: { views: 760, claims: 132, clicks: 101 }, createdAt: iso(-28),
  },
  {
    id: "o-8", slug: "nisos-apodrasi-2-nyxtes", supplierId: "s-nisos", categoryId: "c-travel", type: "voucher", status: "approved",
    title: { el: "Δωροεπιταγή 60€ για απόδραση 2 νυχτών", en: "€60 voucher for a 2-night getaway" },
    summary: { el: "Σε 40+ μικρά ξενοδοχεία, όλο τον χρόνο.", en: "At 40+ boutique hotels, all year round." },
    description: {
      el: "Πήλιο, Ζαγόρι, Μάνη, Τήνος και άλλοι προορισμοί. Η δωροεπιταγή αφαιρείται από κρατήσεις άνω των 220€.",
      en: "Pelion, Zagori, Mani, Tinos and more. The voucher applies to bookings over €220.",
    },
    terms: defaultTerms, minTier: "vip", voucherValueCents: 6000, minOrderCents: 22000, estSavingsCents: 6000,
    destinationUrl: "https://example.com/nisos-escapes/book", codeMode: "unique_pool", pool: pool("NISOS", 18), autoApply: false,
    endsAt: iso(120), perMemberLimit: 1, isFeatured: true, stats: { views: 3105, claims: 96, clicks: 90 }, createdAt: iso(-25),
  },
  {
    id: "o-9", slug: "set-tiganion-oikia-3-tem", supplierId: "s-oikia", categoryId: "c-home", type: "product", status: "approved",
    title: { el: "Σετ αντικολλητικά τηγάνια 3 τεμαχίων", en: "Non-stick frying pan set, 3 pieces" },
    summary: { el: "20, 24 και 28 εκ., κατάλληλα για επαγωγικές εστίες.", en: "20, 24 and 28 cm, induction ready." },
    description: {
      el: "Κεραμική επίστρωση χωρίς PFAS, αφαιρούμενες λαβές που εξοικονομούν χώρο στο ντουλάπι.",
      en: "PFAS-free ceramic coating with detachable handles that save cupboard space.",
    },
    terms: defaultTerms, minTier: "starter", originalPriceCents: 7900, memberPriceCents: 5490, discountPercent: 31, estSavingsCents: 2410,
    destinationUrl: "https://example.com/oikia-living/products/pan-set", codeMode: "shared", sharedCode: "OIKIA31", pool: [], autoApply: false,
    endsAt: iso(35), perMemberLimit: 1, isFeatured: false, stats: { views: 1390, claims: 178, clicks: 149 }, createdAt: iso(-22),
  },
  {
    id: "o-10", slug: "elaia-set-prosopou-vip", supplierId: "s-elaia", categoryId: "c-beauty", type: "product", status: "approved",
    title: { el: "Σετ περιποίησης προσώπου 4 βημάτων", en: "4-step face care set" },
    summary: { el: "Καθαρισμός, serum, κρέμα ημέρας και νύχτας.", en: "Cleanser, serum, day and night cream." },
    description: {
      el: "Η πλήρης ρουτίνα της Elaia σε συσκευασία δώρου. Αποκλειστική τιμή για VIP μέλη.",
      en: "Elaia's full routine in a gift box. An exclusive price for VIP members.",
    },
    terms: defaultTerms, minTier: "vip", originalPriceCents: 9600, memberPriceCents: 5900, discountPercent: 39, estSavingsCents: 3700,
    destinationUrl: "https://example.com/elaia-skincare/products/ritual-set", codeMode: "shared", sharedCode: "VIPRITUAL", pool: [], autoApply: true,
    endsAt: iso(28), perMemberLimit: 1, isFeatured: false, stats: { views: 1205, claims: 88, clicks: 80 }, createdAt: iso(-20),
  },
  {
    id: "o-11", slug: "kinisi-10-evro-ekptosi", supplierId: "s-kinisi", categoryId: "c-fitness", type: "store_coupon", status: "approved",
    title: { el: "-10€ για αγορές άνω των 50€", en: "€10 off orders over €50" },
    summary: { el: "Σε εξοπλισμό και συμπληρώματα.", en: "On equipment and supplements." },
    description: {
      el: "Συνδυάζεται με τις ήδη μειωμένες τιμές του e-shop, εκτός από τα πακέτα.",
      en: "Stacks with already reduced e-shop prices, bundles excluded.",
    },
    terms: defaultTerms, minTier: "starter", discountKind: "fixed_amount", discountValue: 10, minOrderCents: 5000, estSavingsCents: 1000,
    destinationUrl: "https://example.com/kinisi-fit", codeMode: "shared", sharedCode: "FIT10", pool: [], autoApply: true,
    endsAt: iso(50), perMemberLimit: 2, isFeatured: false, stats: { views: 640, claims: 97, clicks: 85 }, createdAt: iso(-18),
  },
  {
    id: "o-12", slug: "volt-dorean-metaforika", supplierId: "s-volt", categoryId: "c-tech", type: "store_coupon", status: "approved",
    title: { el: "Δωρεάν μεταφορικά σε κάθε παραγγελία", en: "Free shipping on every order" },
    summary: { el: "Χωρίς ελάχιστο ποσό, σε όλη την Ελλάδα.", en: "No minimum spend, anywhere in Greece." },
    description: {
      el: "Ισχύει και για αποστολές σε νησιά και δυσπρόσιτες περιοχές.",
      en: "Also valid for islands and remote areas.",
    },
    terms: defaultTerms, minTier: "starter", discountKind: "free_shipping", estSavingsCents: 450,
    destinationUrl: "https://example.com/volt-gadgets", codeMode: "shared", sharedCode: "VOLTSHIP", pool: [], autoApply: false,
    endsAt: iso(100), perMemberLimit: 3, isFeatured: false, stats: { views: 870, claims: 215, clicks: 160 }, createdAt: iso(-15),
  },
  {
    id: "o-13", slug: "xylino-patini-isorropias", supplierId: "s-mikros", categoryId: "c-kids", type: "product", status: "approved",
    title: { el: "Ξύλινο ποδήλατο ισορροπίας", en: "Wooden balance bike" },
    summary: { el: "Για ηλικίες 2 έως 5 ετών, από ξύλο σημύδας.", en: "For ages 2 to 5, made of birch wood." },
    description: {
      el: "Ρυθμιζόμενη σέλα, λάστιχα EVA που δεν σκάνε και βαφές με βάση το νερό.",
      en: "Adjustable saddle, puncture-proof EVA tyres and water-based paints.",
    },
    terms: defaultTerms, minTier: "vip", originalPriceCents: 7400, memberPriceCents: 4900, discountPercent: 34, estSavingsCents: 2500,
    destinationUrl: "https://example.com/mikros-kosmos/products/balance-bike", codeMode: "shared", sharedCode: "MIKROS34", pool: [], autoApply: false,
    endsAt: iso(40), perMemberLimit: 1, isFeatured: false, stats: { views: 720, claims: 54, clicks: 49 }, createdAt: iso(-12),
  },
  {
    id: "o-14", slug: "aroma-dorepitagi-15", supplierId: "s-aroma", categoryId: "c-food", type: "voucher", status: "approved",
    title: { el: "Δωροεπιταγή 15€", en: "€15 gift voucher" },
    summary: { el: "Για αγορές άνω των 45€ σε καφέ και εξοπλισμό.", en: "For coffee and gear purchases over €45." },
    description: {
      el: "Ισχύει για καφέδες, μύλους, V60 και όλα τα αξεσουάρ παρασκευής.",
      en: "Valid on coffee, grinders, V60 and all brewing accessories.",
    },
    terms: defaultTerms, minTier: "vip", voucherValueCents: 1500, minOrderCents: 4500, estSavingsCents: 1500,
    destinationUrl: "https://example.com/aroma-roasters/cart", codeMode: "unique_pool", pool: pool("AROMA15", 6), autoApply: true,
    endsAt: iso(55), perMemberLimit: 1, isFeatured: false, stats: { views: 930, claims: 121, clicks: 110 }, createdAt: iso(-10),
  },
  // Moderation queue
  {
    id: "o-15", slug: "aroma-moka-pot-6-flitzania", supplierId: "s-aroma", categoryId: "c-food", type: "product", status: "pending_review",
    title: { el: "Μπρίκι εσπρέσο moka 6 φλιτζανιών", en: "Moka pot, 6 cups" },
    summary: { el: "Ανοξείδωτο, για όλες τις εστίες.", en: "Stainless steel, for all hobs." },
    description: { el: "Κλασικός σχεδιασμός με λαβή που δεν ζεσταίνεται.", en: "A classic design with a cool-touch handle." },
    terms: defaultTerms, minTier: "starter", originalPriceCents: 4200, memberPriceCents: 2990, discountPercent: 29, estSavingsCents: 1210,
    destinationUrl: "https://example.com/aroma-roasters/products/moka", codeMode: "shared", sharedCode: "MOKA29", pool: [], autoApply: true,
    endsAt: iso(60), perMemberLimit: 1, isFeatured: false, stats: { views: 0, claims: 0, clicks: 0 }, createdAt: iso(-1),
  },
  {
    id: "o-16", slug: "nisos-25-ekptosi-kathimerines", supplierId: "s-nisos", categoryId: "c-travel", type: "store_coupon", status: "pending_review",
    title: { el: "-25% σε διαμονές Κυριακή έως Πέμπτη", en: "25% off Sunday to Thursday stays" },
    summary: { el: "Για κρατήσεις έως τον Μάιο.", en: "For bookings until May." },
    description: { el: "Ισχύει σε όλους τους προορισμούς εκτός εορτών.", en: "Valid at all destinations, holidays excluded." },
    terms: defaultTerms, minTier: "vip", discountKind: "percent", discountValue: 25, discountPercent: 25, estSavingsCents: 4500,
    destinationUrl: "https://example.com/nisos-escapes", codeMode: "shared", sharedCode: "MIDWEEK25", pool: [], autoApply: false,
    endsAt: iso(150), perMemberLimit: 1, isFeatured: false, stats: { views: 0, claims: 0, clicks: 0 }, createdAt: iso(-1),
  },
  {
    id: "o-17", slug: "aroma-draft-kapsoules", supplierId: "s-aroma", categoryId: "c-food", type: "product", status: "draft",
    title: { el: "Κάψουλες espresso 50 τεμ.", en: "Espresso capsules, 50 pcs" },
    summary: { el: "Συμβατές, κομποστοποιήσιμες.", en: "Compatible and compostable." },
    description: { el: "Πρόχειρο: συμπληρώστε περιγραφή.", en: "" },
    terms: defaultTerms, minTier: "starter", originalPriceCents: 1950, memberPriceCents: 1490, discountPercent: 24, estSavingsCents: 460,
    destinationUrl: "https://example.com/aroma-roasters/products/capsules", codeMode: "shared", sharedCode: "CAPS24", pool: [], autoApply: false,
    perMemberLimit: 1, isFeatured: false, stats: { views: 0, claims: 0, clicks: 0 }, createdAt: iso(0),
  },
];

export const packages: FilterPackage[] = [
  {
    id: "p-starter", slug: "starter-pass",
    name: { el: "Starter Pass", en: "Starter Pass" },
    tagline: { el: "Δοκίμασε το club χωρίς κόστος", en: "Try the club at no cost" },
    filterModel: { el: "Φίλτρο νερού VITA by Alarco με ανταλλακτικό 1 μήνα", en: "VITA by Alarco water filter with a 1-month cartridge" },
    products: ["filter"],
    features: [
      { el: "Δωρεάν φίλτρο νερού VITA by Alarco", en: "Free VITA by Alarco water filter" },
      { el: "Ανταλλακτικό για 1 μήνα", en: "1-month cartridge" },
      { el: "Πρόσβαση στις βασικές προσφορές", en: "Access to the core offers" },
      { el: "Πορτοφόλι και μετρητής εξοικονόμησης", en: "Wallet and savings tracker" },
    ],
    cartridgeMonths: 1, productPriceCents: 0, installationFeeCents: 0, unlocksTier: "starter", accessDays: 30,
    isActive: true, isHighlighted: false, sortOrder: 1,
  },
  {
    id: "p-vip", slug: "vip-pass",
    name: { el: "VIP Pass", en: "VIP Pass" },
    tagline: { el: "Όλο το marketplace, ξεκλείδωτο", en: "The entire marketplace, unlocked" },
    filterModel: { el: "Φίλτρο νερού VITA by Alarco με ανταλλακτικό 6 μηνών", en: "VITA by Alarco water filter with a 6-month cartridge" },
    products: ["filter", "camera"],
    features: [
      { el: "Φίλτρο VITA με ανταλλακτικό 6 μηνών", en: "VITA filter with a 6-month cartridge" },
      { el: "Κάμερα Alarco IP 1080p", en: "Alarco IP camera 1080p" },
      { el: "Τοποθέτηση από πιστοποιημένο τεχνικό", en: "Installation by a certified technician" },
      { el: "100% του marketplace και VIP τιμές", en: "100% of the marketplace and VIP prices" },
      { el: "Μεγάλες δωροεπιταγές έως 60€", en: "Large gift vouchers up to €60" },
      { el: "Προτεραιότητα σε νέες προσφορές", en: "Priority on new offers" },
    ],
    welcomeGift: { el: "Δώρο καλωσορίσματος: κάμερα Alarco IP 1080p", en: "Welcome gift: Alarco IP camera 1080p" },
    cartridgeMonths: 6, productPriceCents: 5900, installationFeeCents: 1000, unlocksTier: "vip", accessDays: 180,
    isActive: true, isHighlighted: true, sortOrder: 2,
  },
  {
    id: "p-family", slug: "family-bundle",
    name: { el: "Family Bundle", en: "Family Bundle" },
    tagline: { el: "Για όλο το σπίτι, για όλο τον χρόνο", en: "For the whole home, all year" },
    filterModel: { el: "Φίλτρο νερού VITA by Alarco με 2 ανταλλακτικά (12 μήνες)", en: "VITA by Alarco water filter with 2 cartridges (12 months)" },
    products: ["filter", "camera"],
    features: [
      { el: "Φίλτρο VITA και 2 ανταλλακτικά", en: "VITA filter and 2 cartridges" },
      { el: "Κάμερα Alarco IP 1080p", en: "Alarco IP camera 1080p" },
      { el: "Τοποθέτηση από πιστοποιημένο τεχνικό", en: "Installation by a certified technician" },
      { el: "VIP πρόσβαση για 12 μήνες", en: "VIP access for 12 months" },
      { el: "Δωρεάν αλλαγή ανταλλακτικού στους 6 μήνες", en: "Free cartridge change at 6 months" },
    ],
    welcomeGift: { el: "Δώρο: κάμερα Alarco IP 1080p και δωροεπιταγή 15€", en: "Gift: Alarco IP camera 1080p and a €15 voucher" },
    cartridgeMonths: 12, productPriceCents: 9900, installationFeeCents: 1000, unlocksTier: "vip", accessDays: 365,
    isActive: true, isHighlighted: false, sortOrder: 3,
  },
];

export const applications: FilterApplication[] = [
  { id: "a-1", packageId: "p-vip", kind: "new", status: "new", fullName: "Μαρία Παπαδοπούλου", phone: "694 123 4567", city: "Αθήνα", region: "Χαλάνδρι", preferredDate: iso(4).slice(0, 10), preferredSlot: "afternoon", priceCents: 5900, installationFeeCents: 1000, createdAt: iso(-1) },
  { id: "a-2", packageId: "p-starter", kind: "new", status: "new", fullName: "Γιώργος Νικολάου", phone: "697 555 0101", city: "Θεσσαλονίκη", region: "Καλαμαριά", preferredDate: iso(6).slice(0, 10), preferredSlot: "morning", priceCents: 0, installationFeeCents: 0, createdAt: iso(-1) },
  { id: "a-3", packageId: "p-vip", kind: "new", status: "scheduled", fullName: "Ελένη Δημητρίου", phone: "698 222 3344", city: "Αθήνα", region: "Νέα Σμύρνη", scheduledAt: iso(2), preferredSlot: "midday", priceCents: 5900, installationFeeCents: 1000, createdAt: iso(-4) },
  { id: "a-4", packageId: "p-family", kind: "new", status: "scheduled", fullName: "Κώστας Αντωνίου", phone: "693 777 8899", city: "Πάτρα", region: "Κέντρο", scheduledAt: iso(3), preferredSlot: "evening", priceCents: 9900, installationFeeCents: 1000, createdAt: iso(-5) },
  { id: "a-5", packageId: "p-vip", kind: "upgrade", status: "installed", fullName: "Άννα Γεωργίου", phone: "694 888 1212", city: "Αθήνα", region: "Μαρούσι", installedAt: iso(-12), priceCents: 5900, installationFeeCents: 1000, paymentMethod: "card_on_site", createdAt: iso(-20) },
  { id: "a-6", packageId: "p-starter", kind: "new", status: "installed", fullName: "Νίκος Καραγιάννης", phone: "699 444 5566", city: "Ηράκλειο", region: "Κέντρο", installedAt: iso(-18), priceCents: 0, installationFeeCents: 0, paymentMethod: "free", createdAt: iso(-25) },
  { id: "a-7", packageId: "p-starter", kind: "new", status: "installed", fullName: "Σοφία Μακρή", phone: "695 101 2020", city: "Λάρισα", region: "Κέντρο", installedAt: iso(-30), priceCents: 0, installationFeeCents: 0, paymentMethod: "free", createdAt: iso(-36) },
  { id: "a-8", packageId: "p-vip", kind: "new", status: "installed", fullName: "Δημήτρης Οικονόμου", phone: "697 303 4040", city: "Αθήνα", region: "Γλυφάδα", installedAt: iso(-40), priceCents: 5900, installationFeeCents: 1000, paymentMethod: "cash_on_site", createdAt: iso(-47) },
  { id: "a-9", packageId: "p-starter", kind: "new", status: "cancelled", fullName: "Πέτρος Ιωάννου", phone: "698 606 7070", city: "Βόλος", region: "Κέντρο", priceCents: 0, installationFeeCents: 0, createdAt: iso(-15) },
];

// Offers the demo member has already activated
export const seedClaims: Claim[] = [
  { id: "cl-1", offerId: "o-2", code: "CLUB20", status: "active", estSavingsCents: 900, claimedAt: iso(-6), expiresAt: iso(30) },
  { id: "cl-2", offerId: "o-1", code: "ALARCO28", status: "redeemed", estSavingsCents: 1010, claimedAt: iso(-14), expiresAt: iso(45), redeemedAt: iso(-12) },
  { id: "cl-3", offerId: "o-12", code: "VOLTSHIP", status: "expired", estSavingsCents: 450, claimedAt: iso(-70), expiresAt: iso(-10) },
];

export const seedFavorites: string[] = ["o-3", "o-6", "o-9"];

// Rough public funnel numbers used by the admin dashboard
export const funnel = { visitors: 18420, applications: 1236 };
