import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  User,
  Order,
  MenuItem,
  Restaurant,
  PassportCategory,
  CustomerPassport,
  PassportStamp,
  CustomerCollectedStamp,
  PassportAchievement,
  CustomerAchievement,
  PassportReward,
  CustomerRewardRedemption,
  PassportStampTransaction,
  PassportRecommendation,
  PassportSummaryResponse,
} from "./src/types";

const DATA_DIR = path.join(process.cwd(), "data");
const PASSPORT_DB_PATH = path.join(DATA_DIR, "passport_db.json");

// Cryptographic HMAC session secret (never hardcoded credential; env or ephemeral CSPRNG)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString("hex");

export interface SessionPayload {
  userId: string;
  role: "customer" | "vendor" | "rider" | "admin";
  email?: string;
  name?: string;
  isGuest?: boolean;
  iat: number;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "iat" | "exp">, ttlMs = 7 * 24 * 60 * 60 * 1000): string {
  const now = Date.now();
  const fullPayload: SessionPayload = {
    ...payload,
    iat: now,
    exp: now + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.trim().split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.userId || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface PassportDBState {
  categories: PassportCategory[];
  passports: CustomerPassport[];
  stamps: PassportStamp[];
  collectedStamps: CustomerCollectedStamp[];
  achievements: PassportAchievement[];
  customerAchievements: CustomerAchievement[];
  rewards: PassportReward[];
  rewardRedemptions: CustomerRewardRedemption[];
  transactions: PassportStampTransaction[];
}

export interface PassportSyncHooks {
  onSyncCollection?: (collectionName: string, docId: string, data: any) => void;
}

const DEFAULT_CATEGORIES: PassportCategory[] = [
  { key: "A", name: "Himalayan Food Explorer", subtitle: "Mountain grains, highland broths & spiced jerky", icon: "🏔️", accentColor: "#2D6A4F", sortOrder: 1 },
  { key: "B", name: "Newari Cuisine Explorer", subtitle: "Sacred feasts of the Kathmandu Valley", icon: "🏮", accentColor: "#8B1A1A", sortOrder: 2 },
  { key: "C", name: "Traditional Nepali Meals", subtitle: "Home-style Thakali & Dal Bhat platters", icon: "🍲", accentColor: "#9A3412", sortOrder: 3 },
  { key: "D", name: "Momo Collection", subtitle: "Steamed, jhol & wok-tossed Himalayan dumplings", icon: "🥟", accentColor: "#B45309", sortOrder: 4 },
  { key: "E", name: "Snacks and Street Food", subtitle: "Charcoal sekuwa, chowmein & Basantapur street bites", icon: "🔥", accentColor: "#C2410C", sortOrder: 5 },
  { key: "F", name: "Traditional Desserts", subtitle: "Sel Roti, golden jalebi & chilled pistachio lassi", icon: "🍯", accentColor: "#A16207", sortOrder: 6 },
  { key: "G", name: "Special Restaurant Dishes", subtitle: "Artisanal bakery creations & house specials", icon: "✨", accentColor: "#6B21A8", sortOrder: 7 },
];

interface StampBlueprint {
  menuItemId: string;
  categoryKey: string;
  stampCode: string;
  stampTitle: string;
  stampSubtitle: string;
  stampDescription: string;
  stampStyle: "circular" | "rectangular" | "diamond";
  inkColor: string;
}

const STAMP_BLUEPRINTS: StampBlueprint[] = [
  // D. Momo Collection
  {
    menuItemId: "item_101",
    categoryKey: "D",
    stampCode: "MOMO_EXP",
    stampTitle: "Momo Explorer",
    stampSubtitle: "Steamed Buff MoMo • Pokhara",
    stampDescription: "Collected for savoring classic steamed juicy dumplings with sesame tomato achar.",
    stampStyle: "circular",
    inkColor: "#8B1A1A",
  },
  {
    menuItemId: "item_102",
    categoryKey: "D",
    stampCode: "JHOL_MOMO_EXP",
    stampTitle: "Jhol Momo Explorer",
    stampSubtitle: "Tangy Sesame Broth",
    stampDescription: "Collected for discovering Jhol MoMo bathed in lapsi & roasted sesame jhol.",
    stampStyle: "rectangular",
    inkColor: "#9A3412",
  },
  {
    menuItemId: "item_103",
    categoryKey: "D",
    stampCode: "VEGGIE_MOMO",
    stampTitle: "Veggie Momo",
    stampSubtitle: "Yak Cheese & Garden Veg",
    stampDescription: "Collected for enjoying creamy Himalayan yak cheese & vegetable dumplings.",
    stampStyle: "circular",
    inkColor: "#2D6A4F",
  },
  {
    menuItemId: "item_104",
    categoryKey: "D",
    stampCode: "CHILI_MOMO",
    stampTitle: "C-Momo Fire Trail",
    stampSubtitle: "Wok-Tossed Chili MoMo",
    stampDescription: "Collected for braving fiery wok-tossed chili momo with capsicum glaze.",
    stampStyle: "diamond",
    inkColor: "#B91C1C",
  },

  // B. Newari Cuisine Explorer
  {
    menuItemId: "item_105",
    categoryKey: "B",
    stampCode: "CHHOILA_GUARD",
    stampTitle: "Chhoila Heritage",
    stampSubtitle: "Charcoal Spiced Buff",
    stampDescription: "Collected for tasting smoky mustard-oil marinated Buff Chhoila.",
    stampStyle: "rectangular",
    inkColor: "#8B1A1A",
  },
  {
    menuItemId: "item_201",
    categoryKey: "B",
    stampCode: "SAMAY_BAJI",
    stampTitle: "Samay Baji Feast",
    stampSubtitle: "Basantapur Royal Platter",
    stampDescription: "Collected for completing the iconic festive Newari Samay Baji platter.",
    stampStyle: "circular",
    inkColor: "#7C2D12",
  },
  {
    menuItemId: "item_202",
    categoryKey: "B",
    stampCode: "BARA_MASTER",
    stampTitle: "Newari Bara Stamp",
    stampSubtitle: "Cast-Iron Lentil Pancake",
    stampDescription: "Collected for trying crisp black-lentil Bara topped with egg & spiced meat.",
    stampStyle: "rectangular",
    inkColor: "#92400E",
  },
  {
    menuItemId: "item_203",
    categoryKey: "B",
    stampCode: "NEWARI_PIZZA",
    stampTitle: "Newari Food Explorer",
    stampSubtitle: "Supreme Chatamari",
    stampDescription: "Collected for discovering crispy rice-flour Chatamari from Durbar Square.",
    stampStyle: "circular",
    inkColor: "#8B1A1A",
  },
  {
    menuItemId: "item_204",
    categoryKey: "B",
    stampCode: "ALUTAMA_SOUL",
    stampTitle: "Alu Tama Explorer",
    stampSubtitle: "Bamboo Shoot Broth",
    stampDescription: "Collected for exploring tangy fermented bamboo shoot & black-eyed bean soup.",
    stampStyle: "circular",
    inkColor: "#166534",
  },

  // C. Traditional Nepali Meals
  {
    menuItemId: "item_301",
    categoryKey: "C",
    stampCode: "THAKALI_ROYAL",
    stampTitle: "Thakali Thali Explorer",
    stampSubtitle: "Mustang Highway Classic",
    stampDescription: "Collected for enjoying the royal Thakali Chicken Thali with Himalayan ghee.",
    stampStyle: "circular",
    inkColor: "#8B1A1A",
  },
  {
    menuItemId: "item_401",
    categoryKey: "C",
    stampCode: "DAL_BHAT_POWER",
    stampTitle: "Nepali Thali Explorer",
    stampSubtitle: "Classic Veg Dal Bhat",
    stampDescription: "Collected for embracing Nepal's beloved daily Dal Bhat Tarkari tradition.",
    stampStyle: "rectangular",
    inkColor: "#2D6A4F",
  },
  {
    menuItemId: "item_402",
    categoryKey: "C",
    stampCode: "KHASI_THALI",
    stampTitle: "Brass-Pot Khasi Explorer",
    stampSubtitle: "Mountain Goat Dal Bhat",
    stampDescription: "Collected for feasting on slow-simmered Khasi Ko Masu mountain mutton thali.",
    stampStyle: "circular",
    inkColor: "#7F1D1D",
  },

  // A. Himalayan Food Explorer
  {
    menuItemId: "item_302",
    categoryKey: "A",
    stampCode: "DHIDO_PEAK",
    stampTitle: "Himalayan Dhido Trail",
    stampSubtitle: "Lete Buckwheat Mash",
    stampDescription: "Collected for tasting nutritious high-altitude Kodo buckwheat Dhido & Gundruk.",
    stampStyle: "circular",
    inkColor: "#2D6A4F",
  },
  {
    menuItemId: "item_303",
    categoryKey: "A",
    stampCode: "SUKUTI_TRAIL",
    stampTitle: "Highland Sukuti Stamp",
    stampSubtitle: "Timmur Dry-Meat Salad",
    stampDescription: "Collected for enjoying zesty charcoal-dried Buff Sukuti tossed in Timmur pepper.",
    stampStyle: "diamond",
    inkColor: "#9A3412",
  },
  {
    menuItemId: "item_701",
    categoryKey: "A",
    stampCode: "SUCHIYA_PASS",
    stampTitle: "Butter Tea Pass",
    stampSubtitle: "Su-Chiya & Steamed Tingmo",
    stampDescription: "Collected for warming up with salted yak butter tea and cloud-soft Tingmo.",
    stampStyle: "rectangular",
    inkColor: "#B45309",
  },

  // E. Snacks and Street Food
  {
    menuItemId: "item_601",
    categoryKey: "E",
    stampCode: "NOODLE_EXP",
    stampTitle: "Noodle Explorer",
    stampSubtitle: "Wok-Fired Buff Chowmein",
    stampDescription: "Collected for trying smoky Nepali street-style wok-fired Buff Chowmein.",
    stampStyle: "rectangular",
    inkColor: "#8B1A1A",
  },
  {
    menuItemId: "item_602",
    categoryKey: "E",
    stampCode: "STREET_WOK",
    stampTitle: "Spice Wok Explorer",
    stampSubtitle: "Extra Spice Veg Chowmein",
    stampDescription: "Collected for ordering green-chili fired vegetable street chowmein.",
    stampStyle: "circular",
    inkColor: "#15803D",
  },
  {
    menuItemId: "item_801",
    categoryKey: "E",
    stampCode: "SEKUWA_EXP",
    stampTitle: "Sekuwa Explorer",
    stampSubtitle: "Dharane Charcoal Pork",
    stampDescription: "Collected for savoring smoky Dharane-herb Pork Sekuwa with crispy beaten rice.",
    stampStyle: "circular",
    inkColor: "#9A3412",
  },
  {
    menuItemId: "item_802",
    categoryKey: "E",
    stampCode: "CHICKEN_SEKUWA",
    stampTitle: "Ember Chicken Stamp",
    stampSubtitle: "Coal-Roasted Skewers",
    stampDescription: "Collected for trying lemon-kissed coal-roasted Chicken Sekuwa.",
    stampStyle: "rectangular",
    inkColor: "#B45309",
  },
  {
    menuItemId: "item_803",
    categoryKey: "E",
    stampCode: "BUFF_SEKUWA",
    stampTitle: "Sizzling Sekuwa Stamp",
    stampSubtitle: "Kathmandu Night Skewer",
    stampDescription: "Collected for enjoying spiced charcoal Buff Sekuwa with red onions.",
    stampStyle: "diamond",
    inkColor: "#7F1D1D",
  },
  {
    menuItemId: "item_1001",
    categoryKey: "E",
    stampCode: "CHATPATE_BITE",
    stampTitle: "Street Chatpate Stamp",
    stampSubtitle: "Basantapur Crunchy Bhuja",
    stampDescription: "Collected for trying tangy, chili-laced Basantapur crunchy Chatpate.",
    stampStyle: "circular",
    inkColor: "#C2410C",
  },

  // F. Traditional Desserts
  {
    menuItemId: "item_501",
    categoryKey: "F",
    stampCode: "JERRY_SWIRL",
    stampTitle: "Golden Jalebi Stamp",
    stampSubtitle: "Cardamom Syrup Swirls",
    stampDescription: "Collected for sweetening your morning with crisp cardamom Golden Jerry.",
    stampStyle: "circular",
    inkColor: "#B45309",
  },
  {
    menuItemId: "item_502",
    categoryKey: "F",
    stampCode: "TRAD_SWEET",
    stampTitle: "Traditional Sweet Explorer",
    stampSubtitle: "Festive Ring Sel Roti",
    stampDescription: "Collected for savoring celebratory ghee-fried ring Sel Roti & Alu ko Achar.",
    stampStyle: "circular",
    inkColor: "#A16207",
  },
  {
    menuItemId: "item_901",
    categoryKey: "F",
    stampCode: "LASSI_COOL",
    stampTitle: "Boudha Lassi Stamp",
    stampSubtitle: "Pistachio Yogurt Curd",
    stampDescription: "Collected for cooling down with thick pistachio-cardamom Yogurt Lassi.",
    stampStyle: "rectangular",
    inkColor: "#2D6A4F",
  },

  // G. Special Restaurant Dishes
  {
    menuItemId: "item_bak_1",
    categoryKey: "G",
    stampCode: "GHEE_BUN",
    stampTitle: "Kathmandu Butter Bun",
    stampSubtitle: "Clarified Ghee Bakery",
    stampDescription: "Collected for sampling warm neighborhood bakery butter buns.",
    stampStyle: "circular",
    inkColor: "#6B21A8",
  },
  {
    menuItemId: "item_bak_2",
    categoryKey: "G",
    stampCode: "YAK_CROISSANT",
    stampTitle: "Yak Cheese Pastry",
    stampSubtitle: "Artisan House Bake",
    stampDescription: "Collected for trying flaky Himalayan yak cheese butter croissants.",
    stampStyle: "rectangular",
    inkColor: "#581C87",
  },
  {
    menuItemId: "item_bak_3",
    categoryKey: "G",
    stampCode: "HONEY_ALMOND",
    stampTitle: "Cardamom Honey Cake",
    stampSubtitle: "Signature Sweet House",
    stampDescription: "Collected for indulging in local honey-glazed toasted almond cake.",
    stampStyle: "diamond",
    inkColor: "#7E22CE",
  },
];

const DEFAULT_ACHIEVEMENTS: PassportAchievement[] = [
  {
    id: "ach_first_bite",
    code: "FIRST_BITE",
    title: "First Bite",
    description: "Complete your first eligible delivered order to open your culinary passport.",
    ruleType: "first_order",
    threshold: 1,
    badgeIcon: "sparkles",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "ach_momo_lover",
    code: "MOMO_LOVER",
    title: "Momo Lover",
    description: "Try three different momo varieties from the Momo Collection.",
    ruleType: "category_count",
    targetCategoryKey: "D",
    threshold: 3,
    badgeIcon: "flame",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "ach_food_explorer",
    code: "FOOD_EXPLORER",
    title: "Food Explorer",
    description: "Discover five different unique Nepali dishes across Foodie Nepal.",
    ruleType: "unique_dishes",
    threshold: 5,
    badgeIcon: "compass",
    isActive: true,
    sortOrder: 3,
  },
  {
    id: "ach_nepal_food_explorer",
    code: "NEPAL_FOOD_EXPLORER",
    title: "Nepal Food Explorer",
    description: "Discover ten different unique Nepali dishes on your journey.",
    ruleType: "unique_dishes",
    threshold: 10,
    badgeIcon: "map",
    isActive: true,
    sortOrder: 4,
  },
  {
    id: "ach_cultural_explorer",
    code: "CULTURAL_EXPLORER",
    title: "Cultural Explorer",
    description: "Discover dishes from three different Nepali food traditions.",
    ruleType: "distinct_categories",
    threshold: 3,
    badgeIcon: "landmark",
    isActive: true,
    sortOrder: 5,
  },
  {
    id: "ach_food_master",
    code: "FOOD_MASTER",
    title: "Food Master",
    description: "Complete all available active dish collections in your Nepali Food Passport.",
    ruleType: "all_collections",
    threshold: 27,
    badgeIcon: "crown",
    isActive: true,
    sortOrder: 6,
  },
];

const DEFAULT_REWARDS: PassportReward[] = [
  {
    id: "rew_5_dishes",
    code: "DISCOVERY_5",
    title: "5-Dish Surprise Treat",
    description: "Unlock a small kitchen-curated surprise once approved by our restaurant manager.",
    requiredUniqueDishes: 5,
    rewardType: "surprise",
    adminNotes: "Valid after admin verification at participating partner kitchens.",
    isActive: true,
    requiresAdminApproval: true,
    maxRedemptionsPerCustomer: 1,
    sortOrder: 1,
  },
  {
    id: "rew_10_dishes",
    code: "DISCOVERY_10",
    title: "10-Dish Special Nepali Reward",
    description: "Unlock a special cultural reward voucher reviewed by restaurant administration.",
    requiredUniqueDishes: 10,
    rewardType: "special_reward",
    adminNotes: "Restaurant admin confirms eligible kitchen perk upon redemption request.",
    isActive: true,
    requiresAdminApproval: true,
    maxRedemptionsPerCustomer: 1,
    sortOrder: 2,
  },
  {
    id: "rew_15_dishes",
    code: "DISCOVERY_15",
    title: "Complimentary Eligible Side Dish",
    description: "Unlock a complimentary eligible side dish chosen from admin-approved pairings.",
    requiredUniqueDishes: 15,
    rewardType: "complimentary_side",
    adminNotes: "Applicable to an active dine-in or delivery order after admin approval.",
    isActive: true,
    requiresAdminApproval: true,
    maxRedemptionsPerCustomer: 1,
    sortOrder: 3,
  },
  {
    id: "rew_complete_passport",
    code: "PASSPORT_COMPLETE",
    title: "Grand Himalayan Explorer Reward",
    description: "Complete the entire passport to unlock an exclusive Foodie Nepal restaurant privilege.",
    requiredUniqueDishes: 27,
    rewardType: "exclusive_reward",
    adminNotes: "Exclusive invitation & chef tasting benefit configured by administrator.",
    isActive: true,
    requiresAdminApproval: true,
    maxRedemptionsPerCustomer: 1,
    sortOrder: 4,
  },
];

function generatePassportNumber(customerId: string): string {
  const hash = crypto.createHash("sha256").update(customerId).digest("hex").slice(0, 6).toUpperCase();
  return `FNP-2026-${hash}`;
}

export class PassportEngine {
  private state: PassportDBState;
  private hooks: PassportSyncHooks;

  constructor(
    private restaurants: Restaurant[],
    private menuItemsMap: Record<string, MenuItem[]>,
    hooks: PassportSyncHooks = {}
  ) {
    this.hooks = hooks;
    this.state = this.loadOrInitializeState();
    this.syncCatalogWithLiveMenu();
  }

  private getMenuLookup(): Map<string, { item: MenuItem; restaurantId: string; restaurantName: string }> {
    const map = new Map<string, { item: MenuItem; restaurantId: string; restaurantName: string }>();
    for (const [restId, items] of Object.entries(this.menuItemsMap)) {
      const rest = this.restaurants.find((r) => r.id === restId);
      const restName = rest?.name || "FoodieNepal Kitchen";
      for (const item of items) {
        map.set(item.id, { item, restaurantId: restId, restaurantName: restName });
      }
    }
    return map;
  }

  private buildInitialStamps(): PassportStamp[] {
    const menuLookup = this.getMenuLookup();
    const categoryNameMap = new Map(DEFAULT_CATEGORIES.map((c) => [c.key, c.name]));

    const stamps: PassportStamp[] = [];
    STAMP_BLUEPRINTS.forEach((bp, idx) => {
      const found = menuLookup.get(bp.menuItemId);
      if (!found) return; // Strictly map ONLY items present in the restaurant's actual menu
      stamps.push({
        id: `stamp_${bp.menuItemId}`,
        menuItemId: found.item.id,
        restaurantId: found.restaurantId,
        restaurantName: found.restaurantName,
        dishName: found.item.name,
        dishPrice: found.item.price,
        dishDescription: found.item.description,
        dishImage: found.item.image,
        categoryKey: bp.categoryKey,
        categoryName: categoryNameMap.get(bp.categoryKey) || "Nepali Cuisine",
        stampCode: bp.stampCode,
        stampTitle: bp.stampTitle,
        stampSubtitle: bp.stampSubtitle,
        stampDescription: bp.stampDescription,
        stampStyle: bp.stampStyle,
        inkColor: bp.inkColor,
        allowRepeatCollection: true,
        isActive: true,
        sortOrder: idx + 1,
      });
    });
    return stamps;
  }

  private loadOrInitializeState(): PassportDBState {
    try {
      if (fs.existsSync(PASSPORT_DB_PATH)) {
        const raw = fs.readFileSync(PASSPORT_DB_PATH, "utf8");
        const parsed = JSON.parse(raw) as Partial<PassportDBState>;
        return {
          categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : [...DEFAULT_CATEGORIES],
          passports: Array.isArray(parsed.passports) ? parsed.passports : [],
          stamps: Array.isArray(parsed.stamps) && parsed.stamps.length > 0 ? parsed.stamps : this.buildInitialStamps(),
          collectedStamps: Array.isArray(parsed.collectedStamps) ? parsed.collectedStamps : [],
          achievements: Array.isArray(parsed.achievements) && parsed.achievements.length > 0 ? parsed.achievements : [...DEFAULT_ACHIEVEMENTS],
          customerAchievements: Array.isArray(parsed.customerAchievements) ? parsed.customerAchievements : [],
          rewards: Array.isArray(parsed.rewards) && parsed.rewards.length > 0 ? parsed.rewards : [...DEFAULT_REWARDS],
          rewardRedemptions: Array.isArray(parsed.rewardRedemptions) ? parsed.rewardRedemptions : [],
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        };
      }
    } catch (err) {
      console.warn("[PassportEngine] Failed to read disk DB, bootstrapping fresh state:", err);
    }

    const freshState: PassportDBState = {
      categories: [...DEFAULT_CATEGORIES],
      passports: [],
      stamps: this.buildInitialStamps(),
      collectedStamps: [],
      achievements: [...DEFAULT_ACHIEVEMENTS],
      customerAchievements: [],
      rewards: [...DEFAULT_REWARDS],
      rewardRedemptions: [],
      transactions: [],
    };
    this.saveState(freshState);
    return freshState;
  }

  private syncCatalogWithLiveMenu() {
    const menuLookup = this.getMenuLookup();
    const categoryNameMap = new Map(this.state.categories.map((c) => [c.key, c.name]));
    let dirty = false;

    // Ensure every menu item in STAMP_BLUEPRINTS exists cleanly with current menu details
    STAMP_BLUEPRINTS.forEach((bp, idx) => {
      const found = menuLookup.get(bp.menuItemId);
      if (!found) return;
      const existing = this.state.stamps.find((s) => s.menuItemId === bp.menuItemId);
      if (!existing) {
        this.state.stamps.push({
          id: `stamp_${bp.menuItemId}`,
          menuItemId: found.item.id,
          restaurantId: found.restaurantId,
          restaurantName: found.restaurantName,
          dishName: found.item.name,
          dishPrice: found.item.price,
          dishDescription: found.item.description,
          dishImage: found.item.image,
          categoryKey: bp.categoryKey,
          categoryName: categoryNameMap.get(bp.categoryKey) || "Nepali Cuisine",
          stampCode: bp.stampCode,
          stampTitle: bp.stampTitle,
          stampSubtitle: bp.stampSubtitle,
          stampDescription: bp.stampDescription,
          stampStyle: bp.stampStyle,
          inkColor: bp.inkColor,
          allowRepeatCollection: true,
          isActive: true,
          sortOrder: idx + 1,
        });
        dirty = true;
      } else {
        // Keep dish price, photo, and description synced with live restaurant menu
        if (
          existing.dishPrice !== found.item.price ||
          existing.dishImage !== found.item.image ||
          existing.restaurantName !== found.restaurantName
        ) {
          existing.dishPrice = found.item.price;
          existing.dishImage = found.item.image;
          existing.restaurantName = found.restaurantName;
          dirty = true;
        }
      }
    });

    if (dirty) {
      this.saveState();
    }
  }

  private saveState(target: PassportDBState = this.state) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(PASSPORT_DB_PATH, JSON.stringify(target, null, 2), "utf8");
    } catch (err) {
      console.warn("[PassportEngine] Failed to persist state to disk:", err);
    }
  }

  public getLiveMenuCatalog() {
    const out: {
      menuItemId: string;
      name: string;
      price: number;
      description: string;
      image: string;
      restaurantId: string;
      restaurantName: string;
      category: string;
    }[] = [];
    for (const [restId, items] of Object.entries(this.menuItemsMap)) {
      const rest = this.restaurants.find((r) => r.id === restId);
      for (const item of items) {
        out.push({
          menuItemId: item.id,
          name: item.name,
          price: item.price,
          description: item.description,
          image: item.image,
          restaurantId: restId,
          restaurantName: rest?.name || "FoodieNepal Kitchen",
          category: item.category,
        });
      }
    }
    return out;
  }

  public ensureCustomerPassport(user: Pick<User, "id" | "name" | "avatar" | "isGuest">): CustomerPassport {
    let passport = this.state.passports.find((p) => p.customerId === user.id);
    const now = new Date().toISOString();

    if (!passport) {
      passport = {
        id: `pass_${user.id}`,
        customerId: user.id,
        customerName: user.name || "Foodie Traveler",
        customerAvatar: user.avatar || "",
        passportNumber: generatePassportNumber(user.id),
        totalDishesTried: 0,
        totalStampsCollected: 0,
        uniqueDishesCount: 0,
        completionPercentage: 0,
        animationsEnabled: true,
        voiceEnabled: true,
        issuedAt: now,
        updatedAt: now,
      };
      this.state.passports.push(passport);
      this.saveState();
      this.hooks.onSyncCollection?.("customer_passports", passport.id, passport);
    } else {
      let updated = false;
      if (user.name && passport.customerName !== user.name) {
        passport.customerName = user.name;
        updated = true;
      }
      if (user.avatar !== undefined && user.avatar !== passport.customerAvatar) {
        passport.customerAvatar = user.avatar;
        updated = true;
      }
      if (updated) {
        passport.updatedAt = now;
        this.saveState();
        this.hooks.onSyncCollection?.("customer_passports", passport.id, passport);
      }
    }
    return passport;
  }

  public recomputePassportMetrics(customerId: string): CustomerPassport | null {
    const passport = this.state.passports.find((p) => p.customerId === customerId);
    if (!passport) return null;

    const validStamps = this.state.collectedStamps.filter(
      (cs) => cs.customerId === customerId && !cs.isRevoked
    );
    const activeCatalogStamps = this.state.stamps.filter((s) => s.isActive);
    const uniqueStampIds = new Set(validStamps.map((cs) => cs.stampId));

    passport.totalStampsCollected = validStamps.length;
    passport.totalDishesTried = validStamps.length;
    passport.uniqueDishesCount = uniqueStampIds.size;
    passport.completionPercentage =
      activeCatalogStamps.length > 0
        ? Math.min(100, Math.round((uniqueStampIds.size / activeCatalogStamps.length) * 1000) / 10)
        : 0;
    passport.updatedAt = new Date().toISOString();

    this.saveState();
    this.hooks.onSyncCollection?.("customer_passports", passport.id, passport);
    return passport;
  }

  private evaluateAchievements(customerId: string, passportId: string, triggerOrderId?: string): CustomerAchievement[] {
    const validStamps = this.state.collectedStamps.filter(
      (cs) => cs.customerId === customerId && !cs.isRevoked
    );
    const activeCatalogStamps = this.state.stamps.filter((s) => s.isActive);
    const uniqueStampIds = new Set(validStamps.map((cs) => cs.stampId));
    const uniqueOrderIds = new Set(validStamps.map((cs) => cs.orderId).filter(Boolean));
    const distinctCategoryKeys = new Set(validStamps.map((cs) => cs.categoryKey).filter(Boolean));

    const newlyUnlocked: CustomerAchievement[] = [];
    const now = new Date().toISOString();

    for (const ach of this.state.achievements.filter((a) => a.isActive)) {
      const already = this.state.customerAchievements.some(
        (ca) => ca.customerId === customerId && ca.achievementId === ach.id
      );
      if (already) continue;

      let qualified = false;
      if (ach.ruleType === "first_order") {
        qualified = uniqueOrderIds.size >= ach.threshold || validStamps.length >= ach.threshold;
      } else if (ach.ruleType === "unique_dishes") {
        qualified = uniqueStampIds.size >= ach.threshold;
      } else if (ach.ruleType === "total_stamps") {
        qualified = validStamps.length >= ach.threshold;
      } else if (ach.ruleType === "distinct_categories") {
        qualified = distinctCategoryKeys.size >= ach.threshold;
      } else if (ach.ruleType === "category_count" && ach.targetCategoryKey) {
        const catUniqueCount = new Set(
          validStamps
            .filter((cs) => cs.categoryKey === ach.targetCategoryKey)
            .map((cs) => cs.stampId)
        ).size;
        qualified = catUniqueCount >= ach.threshold;
      } else if (ach.ruleType === "all_collections") {
        qualified =
          activeCatalogStamps.length > 0 &&
          activeCatalogStamps.every((s) => uniqueStampIds.has(s.id));
      }

      if (qualified) {
        const unlocked: CustomerAchievement = {
          id: `cach_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          passportId,
          customerId,
          achievementId: ach.id,
          achievementCode: ach.code,
          title: ach.title,
          unlockedAt: now,
          triggerOrderId,
        };
        this.state.customerAchievements.push(unlocked);
        newlyUnlocked.push(unlocked);
        this.hooks.onSyncCollection?.("customer_achievements", unlocked.id, unlocked);
      }
    }

    if (newlyUnlocked.length > 0) {
      this.saveState();
    }
    return newlyUnlocked;
  }

  /**
   * STRICT BACKEND-ONLY AUTOMATIC STAMP AWARDING
   * Only awards when order.status === "delivered".
   * Never trusts client requests, prevents same-order duplicates, handles repeat collection.
   */
  public processOrderPassportAwards(
    order: Order,
    customer?: Pick<User, "id" | "name" | "avatar" | "isGuest">,
    awardedBy: "system" | "guest_claim" = "system"
  ): {
    awarded: CustomerCollectedStamp[];
    newlyUnlockedAchievements: CustomerAchievement[];
    skippedReason?: string;
  } {
    if (!order || order.status !== "delivered") {
      return {
        awarded: [],
        newlyUnlockedAchievements: [],
        skippedReason: `Order status "${order?.status}" is not verified delivered/completed.`,
      };
    }

    const customerId = order.userId || customer?.id;
    if (!customerId || customerId === "usr_guest" || customerId.startsWith("usr_guest_")) {
      return {
        awarded: [],
        newlyUnlockedAchievements: [],
        skippedReason: "Guest or anonymous order can be claimed later once logged into a registered customer account.",
      };
    }

    const passport = this.ensureCustomerPassport({
      id: customerId,
      name: customer?.name || order.customerName || "Foodie Traveler",
      avatar: customer?.avatar,
      isGuest: false,
    });

    const awarded: CustomerCollectedStamp[] = [];
    const now = new Date().toISOString();

    for (const cartItem of order.items || []) {
      const menuItemId = cartItem?.menuItem?.id;
      if (!menuItemId) continue;

      const stamp = this.state.stamps.find((s) => s.isActive && s.menuItemId === menuItemId);
      if (!stamp) continue;

      // Rule 4: Prevent duplicate stamps from being awarded for the same qualifying order item
      const sameOrderDuplicate = this.state.collectedStamps.some(
        (cs) =>
          !cs.isRevoked &&
          cs.orderId === order.id &&
          cs.menuItemId === menuItemId &&
          cs.stampId === stamp.id
      );
      if (sameOrderDuplicate) continue;

      // Prior collections by this customer across earlier delivered orders
      const priorCollections = this.state.collectedStamps.filter(
        (cs) => !cs.isRevoked && cs.customerId === customerId && cs.stampId === stamp.id
      );

      // Rule 5: Repeat collections strictly obey stamp.allowRepeatCollection
      if (priorCollections.length > 0 && !stamp.allowRepeatCollection) {
        continue;
      }

      const collectionCount = priorCollections.length + 1;
      const collectedRecord: CustomerCollectedStamp = {
        id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        passportId: passport.id,
        customerId,
        stampId: stamp.id,
        menuItemId,
        orderId: order.id,
        restaurantId: order.restaurantId || stamp.restaurantId,
        dishName: stamp.dishName,
        stampTitle: stamp.stampTitle,
        categoryKey: stamp.categoryKey,
        collectedAt: now,
        collectionCount,
        awardedBy,
        animationSeen: false,
        isRevoked: false,
      };
      this.state.collectedStamps.push(collectedRecord);
      awarded.push(collectedRecord);

      const tx: PassportStampTransaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        passportId: passport.id,
        customerId,
        stampId: stamp.id,
        stampTitle: stamp.stampTitle,
        menuItemId,
        orderId: order.id,
        action:
          awardedBy === "guest_claim"
            ? "guest_claim"
            : collectionCount > 1
            ? "repeat_award"
            : "award",
        quantityDelta: 1,
        reason:
          awardedBy === "guest_claim"
            ? `Claimed verified delivered guest order #${order.id}`
            : collectionCount > 1
            ? `Repeat order #${order.id} verified delivered`
            : `Order #${order.id} verified delivered`,
        actorType: awardedBy === "guest_claim" ? "customer" : "system",
        actorId: awardedBy === "guest_claim" ? customerId : "system_order_verifier",
        createdAt: now,
      };
      this.state.transactions.unshift(tx);

      this.hooks.onSyncCollection?.("customer_collected_stamps", collectedRecord.id, collectedRecord);
      this.hooks.onSyncCollection?.("passport_stamp_transactions", tx.id, tx);
    }

    this.recomputePassportMetrics(customerId);
    const newlyUnlockedAchievements = this.evaluateAchievements(customerId, passport.id, order.id);
    this.saveState();

    return { awarded, newlyUnlockedAchievements };
  }

  public backfillExistingRecords(allUsers: User[], allOrders: Order[]) {
    for (const u of allUsers) {
      if (!u.isGuest && u.role === "customer") {
        this.ensureCustomerPassport(u);
      }
    }
    for (const order of allOrders) {
      if (order.status === "delivered" && order.userId) {
        const owner = allUsers.find((u) => u.id === order.userId);
        this.processOrderPassportAwards(order, owner);
      }
    }
  }

  public buildRecommendations(customerId: string): PassportRecommendation[] {
    const validCollected = this.state.collectedStamps.filter(
      (cs) => cs.customerId === customerId && !cs.isRevoked
    );
    const collectedStampIds = new Set(validCollected.map((cs) => cs.stampId));
    const activeStamps = this.state.stamps.filter((s) => s.isActive);
    const untried = activeStamps.filter((s) => !collectedStampIds.has(s.id));

    if (untried.length === 0) return [];

    // Prioritize untried dishes in categories the customer already explored
    const collectedByCat = new Map<string, CustomerCollectedStamp>();
    for (const c of validCollected) {
      if (!collectedByCat.has(c.categoryKey)) {
        collectedByCat.set(c.categoryKey, c);
      }
    }

    const prioritized: PassportRecommendation[] = [];
    for (const s of untried) {
      const sameCatCollected = collectedByCat.get(s.categoryKey);
      if (sameCatCollected) {
        const shortBasedOn = sameCatCollected.dishName.split("(")[0].trim();
        const shortTarget = s.dishName.split("(")[0].trim();
        prioritized.push({
          stamp: s,
          basedOnDishName: shortBasedOn,
          message: `You've already explored ${shortBasedOn}! How about trying ${shortTarget} next?`,
        });
      }
    }

    // Fill remaining slots from other delicious categories
    const usedIds = new Set(prioritized.map((r) => r.stamp.id));
    for (const s of untried) {
      if (!usedIds.has(s.id)) {
        const shortTarget = s.dishName.split("(")[0].trim();
        prioritized.push({
          stamp: s,
          message: `Explore ${s.categoryName}: Discover ${shortTarget} at ${s.restaurantName}!`,
        });
      }
    }

    return prioritized.slice(0, 4);
  }

  public getCustomerSummary(user: User): PassportSummaryResponse {
    const passport = this.ensureCustomerPassport(user);
    const collectedStamps = this.state.collectedStamps.filter(
      (cs) => cs.customerId === user.id && !cs.isRevoked
    );
    const unlockedAchievements = this.state.customerAchievements.filter(
      (ca) => ca.customerId === user.id
    );
    const redemptions = this.state.rewardRedemptions.filter(
      (rr) => rr.customerId === user.id
    );
    const transactions = this.state.transactions
      .filter((tx) => tx.customerId === user.id)
      .slice(0, 60);
    const pendingUnseenStamps = collectedStamps.filter((cs) => !cs.animationSeen);
    const recommendations = this.buildRecommendations(user.id);

    return {
      passport,
      categories: [...this.state.categories].sort((a, b) => a.sortOrder - b.sortOrder),
      stamps: this.state.stamps.filter((s) => s.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      collectedStamps,
      achievements: this.state.achievements.filter((a) => a.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      unlockedAchievements,
      rewards: this.state.rewards.filter((r) => r.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
      redemptions,
      transactions,
      pendingUnseenStamps,
      recommendations,
    };
  }

  public acknowledgeAnimations(customerId: string, collectedIds?: string[]): number {
    let count = 0;
    for (const cs of this.state.collectedStamps) {
      if (cs.customerId === customerId && !cs.animationSeen) {
        if (!collectedIds || collectedIds.includes(cs.id)) {
          cs.animationSeen = true;
          count++;
          this.hooks.onSyncCollection?.("customer_collected_stamps", cs.id, cs);
        }
      }
    }
    if (count > 0) this.saveState();
    return count;
  }

  public updatePreferences(
    customerId: string,
    prefs: { animationsEnabled?: boolean; voiceEnabled?: boolean }
  ): CustomerPassport | null {
    const passport = this.state.passports.find((p) => p.customerId === customerId);
    if (!passport) return null;
    if (typeof prefs.animationsEnabled === "boolean") {
      passport.animationsEnabled = prefs.animationsEnabled;
    }
    if (typeof prefs.voiceEnabled === "boolean") {
      passport.voiceEnabled = prefs.voiceEnabled;
    }
    passport.updatedAt = new Date().toISOString();
    this.saveState();
    this.hooks.onSyncCollection?.("customer_passports", passport.id, passport);
    return passport;
  }

  public requestRewardRedemption(
    user: User,
    rewardId: string
  ): { success: boolean; error?: string; redemption?: CustomerRewardRedemption } {
    if (user.isGuest) {
      return { success: false, error: "Please sign in with a registered customer account to redeem rewards." };
    }
    const passport = this.ensureCustomerPassport(user);
    const reward = this.state.rewards.find((r) => r.id === rewardId && r.isActive);
    if (!reward) {
      return { success: false, error: "Reward milestone not found or currently inactive." };
    }
    if (passport.uniqueDishesCount < reward.requiredUniqueDishes) {
      return {
        success: false,
        error: `Need ${reward.requiredUniqueDishes} unique dishes discovered (you have ${passport.uniqueDishesCount}).`,
      };
    }
    if (reward.requiredStamps && passport.totalStampsCollected < reward.requiredStamps) {
      return {
        success: false,
        error: `Need ${reward.requiredStamps} total stamps collected.`,
      };
    }

    const existingCount = this.state.rewardRedemptions.filter(
      (rr) => rr.customerId === user.id && rr.rewardId === rewardId && rr.status !== "rejected"
    ).length;

    if (existingCount >= reward.maxRedemptionsPerCustomer) {
      return {
        success: false,
        error: "You have already redeemed or requested this reward milestone.",
      };
    }

    const redemption: CustomerRewardRedemption = {
      id: `red_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      passportId: passport.id,
      customerId: user.id,
      customerName: user.name,
      rewardId: reward.id,
      rewardTitle: reward.title,
      status: reward.requiresAdminApproval ? "pending_approval" : "approved",
      redemptionCode: `FNP-REW-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      requestedAt: new Date().toISOString(),
      adminNotes: reward.adminNotes,
    };

    this.state.rewardRedemptions.unshift(redemption);
    this.saveState();
    this.hooks.onSyncCollection?.("customer_reward_redemptions", redemption.id, redemption);
    return { success: true, redemption };
  }

  public claimGuestOrder(
    customerUser: User,
    order: Order | undefined,
    verificationContact: string
  ): { success: boolean; error?: string; awarded?: CustomerCollectedStamp[] } {
    if (customerUser.isGuest) {
      return { success: false, error: "Sign in to a registered customer account before claiming guest stamps." };
    }
    if (!order) {
      return { success: false, error: "Order ID was not found." };
    }
    if (order.status !== "delivered") {
      return { success: false, error: "Only verified completed/delivered orders can be claimed for stamps." };
    }
    // Check if order is already owned by a different registered user
    if (order.userId && order.userId !== customerUser.id && !order.userId.startsWith("usr_guest")) {
      return { success: false, error: "This order already belongs to another customer passport." };
    }

    const cleanInput = (verificationContact || "").trim().toLowerCase();
    const digitsOnly = cleanInput.replace(/\D/g, "").slice(-9);
    const orderEmail = (order.userEmail || "").trim().toLowerCase();
    const orderPhoneDigits = (order.userPhone || "").replace(/\D/g, "").slice(-9);

    const emailMatches = cleanInput.length > 3 && orderEmail && cleanInput === orderEmail;
    const phoneMatches = digitsOnly.length >= 7 && orderPhoneDigits && digitsOnly === orderPhoneDigits;

    if (!emailMatches && !phoneMatches) {
      return {
        success: false,
        error: "Verification failed: the email or phone number did not match the guest order details.",
      };
    }

    // Bind ownership to the registered customer
    order.userId = customerUser.id;
    const result = this.processOrderPassportAwards(order, customerUser, "guest_claim");
    return {
      success: true,
      awarded: result.awarded,
    };
  }

  // === ADMIN OPERATIONS ===

  public getAdminOverview() {
    const popularCounts = new Map<string, { stampId: string; dishName: string; stampTitle: string; count: number }>();
    for (const cs of this.state.collectedStamps.filter((c) => !c.isRevoked)) {
      const existing = popularCounts.get(cs.stampId);
      if (existing) {
        existing.count += 1;
      } else {
        popularCounts.set(cs.stampId, {
          stampId: cs.stampId,
          dishName: cs.dishName,
          stampTitle: cs.stampTitle,
          count: 1,
        });
      }
    }

    const popularDishes = Array.from(popularCounts.values()).sort((a, b) => b.count - a.count);

    return {
      totalPassports: this.state.passports.length,
      totalStampsIssued: this.state.collectedStamps.filter((c) => !c.isRevoked).length,
      totalAchievementsUnlocked: this.state.customerAchievements.length,
      pendingRedemptions: this.state.rewardRedemptions.filter((r) => r.status === "pending_approval").length,
      passports: this.state.passports,
      categories: [...this.state.categories].sort((a, b) => a.sortOrder - b.sortOrder),
      stamps: [...this.state.stamps].sort((a, b) => a.sortOrder - b.sortOrder),
      achievements: [...this.state.achievements].sort((a, b) => a.sortOrder - b.sortOrder),
      rewards: [...this.state.rewards].sort((a, b) => a.sortOrder - b.sortOrder),
      redemptions: this.state.rewardRedemptions,
      transactions: this.state.transactions.slice(0, 120),
      popularDishes,
      menuCatalog: this.getLiveMenuCatalog(),
    };
  }

  public getAdminCustomerDetail(customerId: string): PassportSummaryResponse | null {
    const passport = this.state.passports.find((p) => p.customerId === customerId);
    if (!passport) return null;
    return this.getCustomerSummary({
      id: passport.customerId,
      name: passport.customerName,
      avatar: passport.customerAvatar,
      email: "",
      phone: "",
      role: "customer",
      foodiePoints: 0,
    });
  }

  public upsertCategory(cat: Partial<PassportCategory> & { key: string; name: string }): PassportCategory {
    const key = cat.key.trim().toUpperCase().slice(0, 3);
    let existing = this.state.categories.find((c) => c.key === key);
    if (!existing) {
      existing = {
        key,
        name: cat.name.trim(),
        subtitle: cat.subtitle?.trim() || "Culinary Collection",
        icon: cat.icon || "🍽️",
        accentColor: cat.accentColor || "#8B1A1A",
        sortOrder: cat.sortOrder ?? this.state.categories.length + 1,
      };
      this.state.categories.push(existing);
    } else {
      existing.name = cat.name.trim();
      if (cat.subtitle !== undefined) existing.subtitle = cat.subtitle.trim();
      if (cat.icon !== undefined) existing.icon = cat.icon;
      if (cat.accentColor !== undefined) existing.accentColor = cat.accentColor;
    }
    // Keep categoryName synchronized on stamps
    for (const s of this.state.stamps) {
      if (s.categoryKey === existing.key) {
        s.categoryName = existing.name;
      }
    }
    this.saveState();
    return existing;
  }

  public deleteCategory(key: string): { success: boolean; error?: string } {
    const inUse = this.state.stamps.some((s) => s.categoryKey === key && s.isActive);
    if (inUse) {
      return { success: false, error: "Cannot remove category while active stamps are assigned to it. Reassign or deactivate them first." };
    }
    this.state.categories = this.state.categories.filter((c) => c.key !== key);
    this.saveState();
    return { success: true };
  }

  public upsertStamp(input: Partial<PassportStamp> & { menuItemId: string; stampTitle: string; categoryKey: string }): { success: boolean; stamp?: PassportStamp; error?: string } {
    const menuLookup = this.getMenuLookup();
    const foundMenu = menuLookup.get(input.menuItemId);
    if (!foundMenu) {
      return { success: false, error: `Menu item "${input.menuItemId}" does not exist on the restaurant menu.` };
    }
    const category = this.state.categories.find((c) => c.key === input.categoryKey);
    const categoryName = category?.name || input.categoryName || "Nepali Cuisine";

    let stamp = this.state.stamps.find((s) => (input.id && s.id === input.id) || s.menuItemId === input.menuItemId);
    if (!stamp) {
      stamp = {
        id: `stamp_${input.menuItemId}`,
        menuItemId: foundMenu.item.id,
        restaurantId: foundMenu.restaurantId,
        restaurantName: foundMenu.restaurantName,
        dishName: foundMenu.item.name,
        dishPrice: foundMenu.item.price,
        dishDescription: foundMenu.item.description,
        dishImage: foundMenu.item.image,
        categoryKey: input.categoryKey,
        categoryName,
        stampCode: input.stampCode || `STAMP_${input.menuItemId.toUpperCase()}`,
        stampTitle: input.stampTitle.trim(),
        stampSubtitle: input.stampSubtitle?.trim() || foundMenu.restaurantName,
        stampDescription: input.stampDescription?.trim() || foundMenu.item.description,
        stampStyle: input.stampStyle || "circular",
        inkColor: input.inkColor || category?.accentColor || "#8B1A1A",
        allowRepeatCollection: input.allowRepeatCollection ?? true,
        isActive: input.isActive ?? true,
        sortOrder: input.sortOrder ?? this.state.stamps.length + 1,
      };
      this.state.stamps.push(stamp);
    } else {
      stamp.categoryKey = input.categoryKey;
      stamp.categoryName = categoryName;
      stamp.stampTitle = input.stampTitle.trim();
      if (input.stampSubtitle !== undefined) stamp.stampSubtitle = input.stampSubtitle.trim();
      if (input.stampDescription !== undefined) stamp.stampDescription = input.stampDescription.trim();
      if (input.stampStyle !== undefined) stamp.stampStyle = input.stampStyle;
      if (input.inkColor !== undefined) stamp.inkColor = input.inkColor;
      if (typeof input.allowRepeatCollection === "boolean") stamp.allowRepeatCollection = input.allowRepeatCollection;
      if (typeof input.isActive === "boolean") stamp.isActive = input.isActive;
    }

    this.saveState();
    this.hooks.onSyncCollection?.("passport_stamps", stamp.id, stamp);
    return { success: true, stamp };
  }

  public upsertAchievement(input: Partial<PassportAchievement> & { title: string; ruleType: PassportAchievement["ruleType"]; threshold: number }): PassportAchievement {
    let ach = input.id ? this.state.achievements.find((a) => a.id === input.id) : undefined;
    if (!ach) {
      ach = {
        id: `ach_${Date.now()}`,
        code: (input.code || input.title.toUpperCase().replace(/[^A-Z0-9]+/g, "_")).slice(0, 32),
        title: input.title.trim(),
        description: input.description?.trim() || "Special culinary milestone",
        ruleType: input.ruleType,
        targetCategoryKey: input.targetCategoryKey,
        threshold: Math.max(1, Number(input.threshold) || 1),
        badgeIcon: input.badgeIcon || "award",
        isActive: input.isActive ?? true,
        sortOrder: this.state.achievements.length + 1,
      };
      this.state.achievements.push(ach);
    } else {
      ach.title = input.title.trim();
      if (input.description !== undefined) ach.description = input.description.trim();
      ach.ruleType = input.ruleType;
      ach.targetCategoryKey = input.targetCategoryKey;
      ach.threshold = Math.max(1, Number(input.threshold) || 1);
      if (typeof input.isActive === "boolean") ach.isActive = input.isActive;
    }
    this.saveState();
    this.hooks.onSyncCollection?.("passport_achievements", ach.id, ach);
    return ach;
  }

  public upsertReward(input: Partial<PassportReward> & { title: string; requiredUniqueDishes: number }): PassportReward {
    let reward = input.id ? this.state.rewards.find((r) => r.id === input.id) : undefined;
    if (!reward) {
      reward = {
        id: `rew_${Date.now()}`,
        code: (input.code || `REW_${Date.now()}`).toUpperCase(),
        title: input.title.trim(),
        description: input.description?.trim() || "Admin-approved reward benefit",
        requiredUniqueDishes: Math.max(1, Number(input.requiredUniqueDishes) || 5),
        requiredStamps: Number(input.requiredStamps) || 0,
        rewardType: input.rewardType || "custom",
        adminNotes: input.adminNotes?.trim() || "Requires restaurant administration approval.",
        isActive: input.isActive ?? true,
        requiresAdminApproval: input.requiresAdminApproval ?? true,
        maxRedemptionsPerCustomer: Math.max(1, Number(input.maxRedemptionsPerCustomer) || 1),
        sortOrder: this.state.rewards.length + 1,
      };
      this.state.rewards.push(reward);
    } else {
      reward.title = input.title.trim();
      if (input.description !== undefined) reward.description = input.description.trim();
      reward.requiredUniqueDishes = Math.max(1, Number(input.requiredUniqueDishes) || 1);
      if (input.rewardType !== undefined) reward.rewardType = input.rewardType;
      if (input.adminNotes !== undefined) reward.adminNotes = input.adminNotes.trim();
      if (typeof input.isActive === "boolean") reward.isActive = input.isActive;
      if (typeof input.requiresAdminApproval === "boolean") reward.requiresAdminApproval = input.requiresAdminApproval;
    }
    this.saveState();
    this.hooks.onSyncCollection?.("passport_rewards", reward.id, reward);
    return reward;
  }

  public updateRedemptionStatus(
    redemptionId: string,
    status: CustomerRewardRedemption["status"],
    adminId: string,
    adminNotes?: string
  ): CustomerRewardRedemption | null {
    const rec = this.state.rewardRedemptions.find((r) => r.id === redemptionId);
    if (!rec) return null;
    rec.status = status;
    rec.reviewedAt = new Date().toISOString();
    rec.reviewedBy = adminId;
    if (adminNotes !== undefined) rec.adminNotes = adminNotes;
    this.saveState();
    this.hooks.onSyncCollection?.("customer_reward_redemptions", rec.id, rec);
    return rec;
  }

  public adminAdjustStamp(params: {
    customerId: string;
    stampId: string;
    action: "grant" | "revoke";
    reason: string;
    adminId: string;
  }): { success: boolean; error?: string; passport?: CustomerPassport } {
    if (!params.reason || params.reason.trim().length < 4) {
      return { success: false, error: "An audit reason (at least 4 characters) is mandatory for manual stamp adjustments." };
    }
    const passport = this.state.passports.find((p) => p.customerId === params.customerId);
    if (!passport) {
      return { success: false, error: "Customer passport not found." };
    }
    const stamp = this.state.stamps.find((s) => s.id === params.stampId);
    if (!stamp) {
      return { success: false, error: "Stamp definition not found." };
    }
    const now = new Date().toISOString();

    if (params.action === "grant") {
      const priorCount = this.state.collectedStamps.filter(
        (cs) => !cs.isRevoked && cs.customerId === params.customerId && cs.stampId === stamp.id
      ).length;
      const grantOrderId = `adm_grant_${Date.now()}`;
      const col: CustomerCollectedStamp = {
        id: `col_adm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        passportId: passport.id,
        customerId: params.customerId,
        stampId: stamp.id,
        menuItemId: stamp.menuItemId,
        orderId: grantOrderId,
        restaurantId: stamp.restaurantId,
        dishName: stamp.dishName,
        stampTitle: stamp.stampTitle,
        categoryKey: stamp.categoryKey,
        collectedAt: now,
        collectionCount: priorCount + 1,
        awardedBy: "admin",
        animationSeen: false,
        isRevoked: false,
      };
      this.state.collectedStamps.push(col);

      const tx: PassportStampTransaction = {
        id: `tx_adm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        passportId: passport.id,
        customerId: params.customerId,
        stampId: stamp.id,
        stampTitle: stamp.stampTitle,
        menuItemId: stamp.menuItemId,
        orderId: grantOrderId,
        action: "manual_grant",
        quantityDelta: 1,
        reason: params.reason.trim(),
        actorType: "admin",
        actorId: params.adminId,
        createdAt: now,
      };
      this.state.transactions.unshift(tx);
      this.hooks.onSyncCollection?.("customer_collected_stamps", col.id, col);
      this.hooks.onSyncCollection?.("passport_stamp_transactions", tx.id, tx);
    } else {
      // Revoke the latest non-revoked collection of this stamp
      const targetIdx = [...this.state.collectedStamps]
        .reverse()
        .findIndex((cs) => !cs.isRevoked && cs.customerId === params.customerId && cs.stampId === stamp.id);

      if (targetIdx === -1) {
        return { success: false, error: "Customer does not hold an active collection of this stamp to revoke." };
      }
      const actualIdx = this.state.collectedStamps.length - 1 - targetIdx;
      const col = this.state.collectedStamps[actualIdx];
      col.isRevoked = true;
      col.revokeReason = params.reason.trim();

      const tx: PassportStampTransaction = {
        id: `tx_rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        passportId: passport.id,
        customerId: params.customerId,
        stampId: stamp.id,
        stampTitle: stamp.stampTitle,
        menuItemId: stamp.menuItemId,
        orderId: col.orderId,
        action: "manual_revoke",
        quantityDelta: -1,
        reason: params.reason.trim(),
        actorType: "admin",
        actorId: params.adminId,
        createdAt: now,
      };
      this.state.transactions.unshift(tx);
      this.hooks.onSyncCollection?.("customer_collected_stamps", col.id, col);
      this.hooks.onSyncCollection?.("passport_stamp_transactions", tx.id, tx);
    }

    const updatedPassport = this.recomputePassportMetrics(params.customerId);
    this.evaluateAchievements(params.customerId, passport.id);
    this.saveState();
    return { success: true, passport: updatedPassport || passport };
  }

  public exportCsv(): string {
    const headers = [
      "PassportNumber",
      "CustomerID",
      "CustomerName",
      "TotalStamps",
      "UniqueDishes",
      "CompletionPercent",
      "IssuedAt",
    ];
    const rows = this.state.passports.map((p) =>
      [
        p.passportNumber,
        p.customerId,
        `"${(p.customerName || "").replace(/"/g, '""')}"`,
        p.totalStampsCollected,
        p.uniqueDishesCount,
        p.completionPercentage,
        p.issuedAt,
      ].join(",")
    );
    return [headers.join(","), ...rows].join("\n");
  }
}
