import type { Category, Order, Product, Review, SiteStats, TagFilter } from "@/types";

export const SEED_CATEGORIES: Category[] = [
  { id: "11111111-1111-4111-8111-111111111101", name: "Cakes", slug: "cakes", sort_order: 1, description: "Sprouted millet & stone-milled celebration cakes", is_visible: true },
  { id: "11111111-1111-4111-8111-111111111102", name: "Brownies", slug: "brownies", sort_order: 2, description: "Fudgy dark-chocolate date & millet brownies", is_visible: true },
  { id: "11111111-1111-4111-8111-111111111103", name: "Cookies", slug: "cookies", sort_order: 3, description: "Crisp jaggery & A2 ghee tea-time cookies", is_visible: true },
  { id: "11111111-1111-4111-8111-111111111104", name: "Millet & Healthy Snacks", slug: "millet-healthy-snacks", sort_order: 4, description: "Nutrient-dense laddoos, granola bars & chikkis", is_visible: true },
  { id: "11111111-1111-4111-8111-111111111105", name: "Traditional Sweets & Puddings", slug: "traditional-sweets-puddings", sort_order: 5, description: "Palm-jaggery halwas & chilled coconut puddings", is_visible: true },
];

export const SEED_TAGS: TagFilter[] = [
  { id: "tag-eggless", name: "Eggless", slug: "eggless", color: "#4F6D3F", is_visible: true, sort_order: 1 },
  { id: "tag-sugar-free", name: "Sugar-free", slug: "sugar-free", color: "#4F6D3F", is_visible: true, sort_order: 2 },
  { id: "tag-vegan", name: "Vegan", slug: "vegan", color: "#4F6D3F", is_visible: true, sort_order: 3 },
  { id: "tag-millet", name: "Millet-based", slug: "millet-based", color: "#C98D3C", is_visible: true, sort_order: 4 },
  { id: "tag-bestseller", name: "Bestseller", slug: "bestseller", color: "#E3AA52", is_visible: true, sort_order: 5 },
  { id: "tag-new", name: "New", slug: "new", color: "#D07D67", is_visible: true, sort_order: 6 },
];

const nowIso = "2026-12-01T10:00:00.000Z";

export const SEED_PRODUCTS: Product[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    slug: "ragi-chocolate-jaggery-cake",
    name: "Ragi Chocolate Jaggery Cake",
    short_description: "Moist finger-millet cacao cake sweetened naturally with organic country jaggery.",
    description:
      "A deeply comforting celebration cake crafted from sprouted stone-ground ragi flour, raw Dutch cocoa, cold-pressed sesame oil, and unrefined Nattu Sakkarai (country jaggery). Zero maida, zero refined sugar, and baked fresh in small home batches.",
    price: 520,
    variants: [
      { label: "250g Loaf", price: 290, weight: "250g" },
      { label: "500g Round", price: 520, weight: "500g" },
      { label: "1 kg Celebration", price: 980, weight: "1 kg" },
    ],
    category_id: "11111111-1111-4111-8111-111111111101",
    tags: ["Eggless", "Millet-based", "Bestseller"],
    ingredients:
      "Sprouted Ragi (Finger Millet) Flour, Organic Country Jaggery, Raw Cocoa Powder, Cold-Pressed Gingelly Oil, Farm Curd, Roasted Walnuts, Baking Soda, Vanilla Bean Extract.",
    allergens: "Contains walnuts (tree nuts) and dairy (curd). Prepared in a kitchen that handles almonds and peanuts.",
    shelf_life: "3 days at room temperature; up to 7 days refrigerated in an airtight box.",
    serving_size: "500g serves 6–8 generous slices",
    how_its_made:
      "We soak, sprout, sun-dry, and slow-mill our finger millet at home before folding it into melted country jaggery syrup and pure cocoa.",
    customisation_notes: "Customisable with sugar-free date glaze, nut-free option, or handwritten buttercream message.",
    rating_avg: 4.9,
    review_count: 14,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-01",
        product_id: "22222222-2222-4222-8222-222222222201",
        url: "/images/products/ragi-chocolate-jaggery-cake.webp",
        alt: "Ragi Chocolate Jaggery Cake topped with walnuts and caramel drizzle",
        sort_order: 0,
      },
      {
        id: "img-01b",
        product_id: "22222222-2222-4222-8222-222222222201",
        url: "/images/products/fudgy-ragi-date-brownie.webp",
        alt: "Rich cacao and millet slice detail",
        sort_order: 1,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    slug: "banana-walnut-wholewheat-loaf",
    name: "Banana Walnut Wholewheat Loaf",
    short_description: "Caramelised hill bananas folded with toasted walnuts in stone-milled khapli wheat.",
    description:
      "Ripe Yelakki bananas mashed by hand and slow-baked with heirloom Khapli wholewheat flour, unrefined cane jaggery, warm Ceylon cinnamon, and crunchy toasted Kashmir walnuts.",
    price: 380,
    variants: [
      { label: "350g Tea Loaf", price: 380, weight: "350g" },
      { label: "700g Family Loaf", price: 720, weight: "700g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111101",
    tags: ["Eggless", "Bestseller"],
    ingredients:
      "Khapli Wholewheat Flour, Ripe Yelakki Bananas, Organic Jaggery, Toasted Walnuts, Cold-Pressed Coconut Oil, A2 Milk, Cinnamon, Pinch of Rock Salt.",
    allergens: "Contains wheat (gluten), walnuts, and dairy (can be made vegan with almond milk on request).",
    shelf_life: "4 days at cool room temperature; 8 days refrigerated.",
    serving_size: "350g yields 8 thick slices",
    how_its_made:
      "Slow-baked at low temperature in parchment-lined tins so the crust turns caramel-gold while the crumb stays tender and fragrant.",
    customisation_notes: "Ask for dark chocolate chips or seed topping in your order notes.",
    rating_avg: 4.8,
    review_count: 9,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-02",
        product_id: "22222222-2222-4222-8222-222222222202",
        url: "/images/products/banana-walnut-wholewheat-loaf.webp",
        alt: "Sliced Banana Walnut Wholewheat Loaf on wooden cutting board",
        sort_order: 0,
      },
      {
        id: "img-02b",
        product_id: "22222222-2222-4222-8222-222222222202",
        url: "/images/story-workbench.webp",
        alt: "Fresh wholewheat bake on home kitchen workbench",
        sort_order: 1,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    slug: "fudgy-ragi-date-brownie",
    name: "Fudgy Ragi & Date Brownie",
    short_description: "Crackly-top dark chocolate brownies sweetened naturally with Medjool dates and ragi.",
    description:
      "Indulgence without the guilt—rich 70% dark chocolate melted with silky Medjool date paste, sprouted ragi flour, and roasted almonds for a dense, fudgy bite.",
    price: 340,
    variants: [
      { label: "Box of 4", price: 340, weight: "240g" },
      { label: "Box of 8", price: 640, weight: "480g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111102",
    tags: ["Eggless", "Sugar-free", "Millet-based", "Bestseller"],
    ingredients:
      "70% Dark Couverture Chocolate, Medjool Dates, Sprouted Ragi Flour, Grass-Fed Butter, Roasted Almond Slivers, Cacao Nibs, Vanilla.",
    allergens: "Contains dairy and almonds.",
    shelf_life: "5 days at room temperature; 10 days refrigerated (warm for 10 seconds before serving).",
    serving_size: "Box of 4 (60g per square)",
    how_its_made:
      "Dates are pitted, steamed, and pureed into velvety caramel before whisking with warm dark chocolate and stone-ground ragi.",
    customisation_notes: "Available with walnut topping or 100% vegan coconut-butter swap.",
    rating_avg: 4.9,
    review_count: 18,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-03",
        product_id: "22222222-2222-4222-8222-222222222203",
        url: "/images/products/fudgy-ragi-date-brownie.webp",
        alt: "Stack of Fudgy Ragi and Date Brownies with sliced almonds",
        sort_order: 0,
      },
      {
        id: "img-03b",
        product_id: "22222222-2222-4222-8222-222222222203",
        url: "/images/products/millet-espresso-walnut-brownie.webp",
        alt: "Close-up of dark chocolate millet brownie texture",
        sort_order: 1,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    slug: "millet-espresso-walnut-brownie",
    name: "Millet Espresso Walnut Brownie",
    short_description: "Deep South-Indian filter coffee kissed dark chocolate brownie on a jowar-ragi base.",
    description:
      "Crafted for coffee lovers: a blend of jowar and ragi flours infused with freshly brewed Chikmagalur espresso decoction, dark cocoa, and toasted walnuts.",
    price: 360,
    variants: [
      { label: "Box of 4", price: 360, weight: "240g" },
      { label: "Box of 8", price: 680, weight: "480g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111102",
    tags: ["Eggless", "Millet-based", "New"],
    ingredients:
      "Jowar Flour, Ragi Flour, 70% Dark Chocolate, Country Jaggery, Fresh Espresso Decoction, Walnuts, Farm Butter.",
    allergens: "Contains dairy and walnuts.",
    shelf_life: "5 days at room temperature; 10 days chilled.",
    serving_size: "Box of 4 generous squares",
    how_its_made:
      "Freshly pulled coffee decoction blooms our cocoa powder, locking in rich roasted aroma.",
    customisation_notes: "Decaf chicory-free option available for kids on request.",
    rating_avg: 4.8,
    review_count: 7,
    is_featured: false,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-04",
        product_id: "22222222-2222-4222-8222-222222222204",
        url: "/images/products/millet-espresso-walnut-brownie.webp",
        alt: "Millet Espresso Walnut Brownies dusted with raw cocoa",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222205",
    slug: "foxtail-millet-almond-cookies",
    name: "Foxtail Millet & Almond Cookies",
    short_description: "Crisp golden tea-time cookies made with roasted thinai (foxtail millet) and almonds.",
    description:
      "Delicately crunchy, melt-in-the-mouth cookies made with dry-roasted foxtail millet flour, blanched almonds, pure cow ghee, and organic cane jaggery.",
    price: 260,
    variants: [
      { label: "200g Jar", price: 260, weight: "200g" },
      { label: "400g Family Tin", price: 490, weight: "400g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111103",
    tags: ["Eggless", "Millet-based", "Bestseller"],
    ingredients:
      "Foxtail Millet (Thinai) Flour, Wholewheat Flour, Blanched Almonds, A2 Cow Ghee, Organic Jaggery Powder, Green Cardamom.",
    allergens: "Contains almonds, wheat, and ghee (dairy).",
    shelf_life: "21 days in an airtight glass jar.",
    serving_size: "200g jar (approx. 14 cookies)",
    how_its_made:
      "Foxtail millet is slow-roasted in a heavy cast-iron kadai for nutty depth before creaming with whipped A2 ghee.",
    customisation_notes: "Can be packed as festive gift hampers with custom ribbon tags.",
    rating_avg: 4.9,
    review_count: 22,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-05",
        product_id: "22222222-2222-4222-8222-222222222205",
        url: "/images/products/foxtail-millet-almond-cookies.webp",
        alt: "Crisp Foxtail Millet and Almond Cookies on rustic terracotta plate",
        sort_order: 0,
      },
      {
        id: "img-05b",
        product_id: "22222222-2222-4222-8222-222222222205",
        url: "/images/products/oats-jaggery-choco-cookies.webp",
        alt: "Artisanal home-baked cookie assortment",
        sort_order: 1,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222206",
    slug: "oats-jaggery-choco-cookies",
    name: "Oats & Jaggery Choco-Chip Cookies",
    short_description: "Chewy rolled oats cookies studded with pure dark-chocolate chunks and flaxseeds.",
    description:
      "A kid-favourite lunchbox hero: toasted rolled oats, stone-milled wholewheat, organic jaggery, cold-pressed butter, and real cocoa-butter chocolate chips.",
    price: 240,
    variants: [
      { label: "200g Jar", price: 240, weight: "200g" },
      { label: "400g Family Tin", price: 450, weight: "400g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111103",
    tags: ["Eggless", "Bestseller"],
    ingredients:
      "Rolled Oats, Wholewheat Flour, Organic Jaggery, Pure Butter, 55% Dark Chocolate Chunks, Roasted Flaxseed Meal, Cinnamon.",
    allergens: "Contains oats, wheat, and dairy.",
    shelf_life: "15 days in an airtight container.",
    serving_size: "200g jar (approx. 12 cookies)",
    how_its_made:
      "Hand-scooped and baked in small trays so every cookie develops crisp caramelized edges and a chewy centre.",
    customisation_notes: "Available with raisins instead of chocolate chips.",
    rating_avg: 4.7,
    review_count: 11,
    is_featured: false,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-06",
        product_id: "22222222-2222-4222-8222-222222222206",
        url: "/images/products/oats-jaggery-choco-cookies.webp",
        alt: "Chewy Oats and Jaggery Choco-Chip Cookies on brass cooling rack",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222207",
    slug: "kodo-millet-jeera-biscuits",
    name: "Kodo Millet Jeera Biscuits",
    short_description: "Savoury, flaky varagu (kodo millet) biscuits toasted with roasted cumin and pink salt.",
    description:
      "The perfect evening chai companion—lightly salted, aromatic roasted jeera biscuits made with nutrient-rich kodo millet, wholewheat, and cultured butter.",
    price: 220,
    variants: [
      { label: "200g Jar", price: 220, weight: "200g" },
      { label: "400g Family Tin", price: 410, weight: "400g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111103",
    tags: ["Eggless", "Sugar-free", "Millet-based"],
    ingredients:
      "Kodo Millet (Varagu) Flour, Wholewheat Flour, Cultured Butter, Dry-Roasted Cumin Seeds, Ajwain, Himalayan Pink Salt.",
    allergens: "Contains wheat and dairy.",
    shelf_life: "25 days in an airtight jar.",
    serving_size: "200g jar (approx. 18 biscuits)",
    how_its_made:
      "Cumin seeds are tempered in warm butter to release essential oils before rolling and hand-cutting each biscuit.",
    customisation_notes: "Zero sugar, diabetic-friendly savoury tea biscuit.",
    rating_avg: 4.8,
    review_count: 15,
    is_featured: false,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-07",
        product_id: "22222222-2222-4222-8222-222222222207",
        url: "/images/products/kodo-millet-jeera-biscuits.webp",
        alt: "Golden Kodo Millet Jeera Biscuits with roasted cumin seeds",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222208",
    slug: "sprouted-ragi-laddu",
    name: "Sprouted Ragi & Sesame Laddoo",
    short_description: "Traditional iron-rich sprouted ragi laddoos with toasted sesame, ghee, and palm jaggery.",
    description:
      "Grandma’s wisdom rolled into bite-sized energy spheres. Sprouted finger millet slow-roasted in pure A2 ghee with black & white sesame seeds, almonds, and karupatti.",
    price: 290,
    variants: [
      { label: "Box of 8 (240g)", price: 290, weight: "240g" },
      { label: "Box of 16 (480g)", price: 550, weight: "480g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111104",
    tags: ["Eggless", "Millet-based", "Bestseller"],
    ingredients:
      "Sprouted Ragi Flour, Karupatti (Palm Jaggery), A2 Cow Ghee, Toasted Sesame Seeds, Pistachios, Almonds, Cardamom.",
    allergens: "Contains sesame seeds, almonds, pistachios, and ghee.",
    shelf_life: "20 days at room temperature.",
    serving_size: "Box of 8 hand-rolled laddoos",
    how_its_made:
      "Each batch takes 3 days from soaking and sprouting ragi grains to slow-roasting over a low flame until fragrant.",
    customisation_notes: "Can be made nut-free for school-safe snacking.",
    rating_avg: 5.0,
    review_count: 25,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-08",
        product_id: "22222222-2222-4222-8222-222222222208",
        url: "/images/products/sprouted-ragi-laddu.webp",
        alt: "Sprouted Ragi and Sesame Jaggery Laddoos in hammered brass bowl",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222209",
    slug: "multi-millet-seed-granola-bars",
    name: "Multi-Millet & Seed Granola Bars",
    short_description: "Crunchy puffed millets, pumpkin seeds, almonds, and raw forest honey bars.",
    description:
      "Wholesome on-the-go fuel packed with popped jowar, foxtail millet flakes, pumpkin seeds, sunflower seeds, chia, and wild honey-jaggery bind.",
    price: 310,
    variants: [
      { label: "Pack of 6 Bars", price: 310, weight: "240g" },
      { label: "Pack of 12 Bars", price: 590, weight: "480g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111104",
    tags: ["Eggless", "Vegan", "Millet-based", "New"],
    ingredients:
      "Popped Jowar, Millet Flakes, Pumpkin Seeds, Sunflower Seeds, Flax & Chia Seeds, Almonds, Organic Jaggery, Virgin Coconut Oil.",
    allergens: "Contains almonds and seeds.",
    shelf_life: "21 days in a cool dry place.",
    serving_size: "Pack of 6 individually wrapped bars (40g each)",
    how_its_made:
      "Seeds and puffed millets are oven-toasted until crisp, bound with warm jaggery-coconut syrup, and pressed cleanly.",
    customisation_notes: "Available without honey (100% vegan jaggery syrup).",
    rating_avg: 4.8,
    review_count: 10,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-09",
        product_id: "22222222-2222-4222-8222-222222222209",
        url: "/images/products/multi-millet-seed-granola-bars.webp",
        alt: "Multi-Millet and Seed Granola Bars on natural parchment",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222210",
    slug: "bajra-peanut-chikki-bites",
    name: "Bajra & Roasted Peanut Chikki",
    short_description: "Crunchy pearl millet puffs and roasted groundnuts glazed in organic jaggery.",
    description:
      "A clean, mineral-rich twist on classic peanut chikki—combining nutty roasted peanuts with airy puffed kambu (bajra) and spiced ginger-cardamom jaggery.",
    price: 210,
    variants: [
      { label: "200g Box", price: 210, weight: "200g" },
      { label: "400g Box", price: 390, weight: "400g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111104",
    tags: ["Eggless", "Vegan", "Millet-based"],
    ingredients:
      "Roasted Groundnuts (Peanuts), Puffed Bajra (Pearl Millet), Organic Cane Jaggery, Dry Ginger Powder, Cardamom.",
    allergens: "Contains peanuts.",
    shelf_life: "30 days in an airtight jar.",
    serving_size: "200g box (approx. 16 crisp squares)",
    how_its_made:
      "Jaggery is cooked to the exact hard-crack stage with dry ginger, folded immediately with warm peanuts and bajra puffs.",
    customisation_notes: "Zero glucose syrup, zero preservatives.",
    rating_avg: 4.7,
    review_count: 8,
    is_featured: false,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-10",
        product_id: "22222222-2222-4222-8222-222222222210",
        url: "/images/products/bajra-peanut-chikki-bites.webp",
        alt: "Caramelized Bajra and Roasted Peanut Jaggery Chikki Bites",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222211",
    slug: "karupatti-elaneer-pudding",
    name: "Karupatti Tender Coconut Pudding",
    short_description: "Silky chilled tender-coconut pudding sweetened with palm jaggery and green cardamom.",
    description:
      "Light, cooling, and deeply nostalgic—fresh tender coconut water and malai set naturally with plant-based agar-agar and fragrant Udangudi karupatti.",
    price: 280,
    variants: [
      { label: "2 Ramekins (300g)", price: 280, weight: "300g" },
      { label: "Family Tub (600g)", price: 530, weight: "600g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111105",
    tags: ["Eggless", "Vegan", "New"],
    ingredients:
      "Fresh Tender Coconut Water & Malai, Coconut Milk, Udangudi Palm Jaggery (Karupatti), Agar-Agar (China Grass), Pistachios, Cardamom, Dried Rose Petals.",
    allergens: "Contains coconut and pistachio garnish (optional).",
    shelf_life: "3 days refrigerated (consume chilled).",
    serving_size: "2 ceramic-style dessert cups (150g each)",
    how_its_made:
      "Set gently using pure sea-derived agar-agar—never synthetic gelatin—for a delicate melt-on-the-tongue texture.",
    customisation_notes: "Recommended for local pickup or chilled city delivery.",
    rating_avg: 4.9,
    review_count: 13,
    is_featured: true,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-11",
        product_id: "22222222-2222-4222-8222-222222222211",
        url: "/images/products/karupatti-elaneer-pudding.webp",
        alt: "Karupatti Tender Coconut Pudding with pistachios and rose petals",
        sort_order: 0,
      },
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222212",
    slug: "kambu-coconut-halwa",
    name: "Kambu & Coconut Jaggery Halwa",
    short_description: "Rich, slow-stirred pearl millet milk halwa with freshly pressed coconut milk and cashews.",
    description:
      "Inspired by classic Tirunelveli artistry, made wholesome with extracted kambu (pearl millet) milk, first-press coconut milk, palm jaggery, and ghee-toasted cashews.",
    price: 320,
    variants: [
      { label: "250g Box", price: 320, weight: "250g" },
      { label: "500g Festive Box", price: 610, weight: "500g" },
    ],
    category_id: "11111111-1111-4111-8111-111111111105",
    tags: ["Eggless", "Millet-based"],
    ingredients:
      "Pearl Millet (Kambu) Milk, Fresh Coconut Milk, Palm Jaggery, A2 Cow Ghee, Cashew Nuts, Kashmir Saffron, Cardamom.",
    allergens: "Contains cashews and ghee (vegan coconut-oil batch available on order).",
    shelf_life: "5 days at room temperature; 10 days refrigerated.",
    serving_size: "250g serves 4–5 dessert portions",
    how_its_made:
      "Millet is soaked overnight, ground to extract pure milk, and slow-stirred in a heavy bronze uruli for over an hour.",
    customisation_notes: "Festive brass-accent gift box available.",
    rating_avg: 4.9,
    review_count: 12,
    is_featured: false,
    is_available: true,
    is_placeholder_image: true,
    created_at: nowIso,
    images: [
      {
        id: "img-12",
        product_id: "22222222-2222-4222-8222-222222222212",
        url: "/images/products/kambu-coconut-halwa.webp",
        alt: "Warm Kambu and Coconut Jaggery Halwa with roasted cashews and saffron",
        sort_order: 0,
      },
    ],
  },
];

export const SEED_REVIEWS: Review[] = [
  {
    id: "rev-01",
    name: "Ananya Subramanian",
    rating: 5,
    comment:
      "Ordered the Ragi Chocolate Jaggery Cake for my daughter's birthday—everyone was stunned that it had zero maida and zero refined sugar. Moist, rich, and genuinely homemade!",
    product_id: "22222222-2222-4222-8222-222222222201",
    product_name: "Ragi Chocolate Jaggery Cake",
    status: "approved",
    created_at: "2026-11-18T14:20:00.000Z",
  },
  {
    id: "rev-02",
    name: "Karthik Rajagopal",
    rating: 5,
    comment:
      "The Sprouted Ragi Laddoos and Foxtail Millet Cookies have replaced every store-bought snack in our home. My parents love how light and clean the ingredients are.",
    product_id: "22222222-2222-4222-8222-222222222208",
    product_name: "Sprouted Ragi & Sesame Laddoo",
    status: "approved",
    created_at: "2026-11-22T09:45:00.000Z",
  },
  {
    id: "rev-03",
    name: "Priya Dharshini",
    rating: 5,
    comment:
      "Fudgy Ragi & Date Brownies taste truly decadent while still being date-sweetened. The personal confirmation call made the whole ordering experience so warm and reassuring.",
    product_id: "22222222-2222-4222-8222-222222222203",
    product_name: "Fudgy Ragi & Date Brownie",
    status: "approved",
    created_at: "2026-11-27T16:10:00.000Z",
  },
  {
    id: "rev-04",
    name: "Meenakshi Sundaram",
    rating: 5,
    comment:
      "Kodo Millet Jeera Biscuits with evening filter coffee are unbeatable. Freshly baked smell the moment you open the jar!",
    product_id: "22222222-2222-4222-8222-222222222207",
    product_name: "Kodo Millet Jeera Biscuits",
    status: "approved",
    created_at: "2026-12-02T18:05:00.000Z",
  },
  {
    id: "rev-05",
    name: "Vikram Narayanan",
    rating: 5,
    comment:
      "Tried the Karupatti Tender Coconut Pudding for a family dinner—silky, subtly sweet, and fragrant with cardamom. Will definitely re-order.",
    product_id: "22222222-2222-4222-8222-222222222211",
    product_name: "Karupatti Tender Coconut Pudding",
    status: "approved",
    created_at: "2026-12-05T12:30:00.000Z",
  },
  {
    id: "rev-06",
    name: "Deepa Venkat",
    rating: 4,
    comment:
      "Banana Walnut Wholewheat Loaf was super soft and packed with walnuts. Delivery arrived right in the chosen evening slot.",
    product_id: "22222222-2222-4222-8222-222222222202",
    product_name: "Banana Walnut Wholewheat Loaf",
    status: "approved",
    created_at: "2026-12-09T11:15:00.000Z",
  },
];

export const SEED_STATS: SiteStats = {
  happy_customers: 450,
  orders_delivered: 1280,
  flavours_created: 24,
  years_baking: 5,
  awards_note:
    "FSSAI Licensed Home Kitchen • Zero Preservative Pledge • 100% Small-Batch Handcrafted",
  contact_note: "Baked fresh to order every day. Personal confirmation call within 2 hours.",
  hide_empty_categories: false,
};

export const SEED_ORDERS: Order[] = [];
