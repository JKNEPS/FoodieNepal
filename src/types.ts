// Type declarations for FoodieNepal Application

export type UserRole = "customer" | "vendor" | "rider" | "admin";

export interface User {
  id: string;
  name: string;
  username?: string;
  password?: string;
  phone: string;
  email: string;
  role: UserRole;
  address?: string;
  avatar?: string;
  bio?: string;
  foodiePoints: number;
  dob?: string;
  favoritePet?: string;
  isGuest?: boolean;
}

export interface Ingredient {
  name: string;
  icon: string;
  xOffset: number; // For flying starting positions
  yOffset: number;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  description: string;
  category: string;
  image: string;
  spiceLevel: "Mild" | "Medium" | "Spicy" | "Himalayan Fire";
  isVeg: boolean;
  isPopular?: boolean;
  ingredients: Ingredient[];
  model3DUrl?: string; // Standard GLB mapping
}

export interface Restaurant {
  id: string;
  name: string;
  logo: string;
  banner: string;
  rating: number;
  reviewsCount: number;
  deliveryTimeCode: string; // e.g. "25-35 min"
  deliveryFee: number;
  minOrder: number;
  address: string;
  lat: number;
  lng: number;
  openStatus: "Open" | "Closed";
  operatingHours: string;
  isFavorite?: boolean;
  cuisineTypes: string[];
}

export interface CartItem {
  id: string;
  menuItem: MenuItem;
  restaurantId: string;
  restaurantName: string;
  quantity: number;
  selectedSpice?: string;
  specialNotes?: string;
}

export type OrderStatus =
  | "placed"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

export interface Order {
  id: string;
  userId?: string;
  userEmail?: string;
  userPhone?: string;
  customerName?: string;
  restaurantId: string;
  restaurantName: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  tax: number;
  total: number;
  address: string;
  paymentMethod: "cod" | "esewa" | "khalti" | "imepay";
  status: OrderStatus;
  createdAt: string;
  riderId?: string;
  riderName?: string;
  riderPhone?: string;
  riderLat?: number;
  riderLng?: number;
  deliveryOtp?: string;
  riderOtp?: string;
  customerOtpVerified?: boolean;
  riderOtpVerified?: boolean;
  feedbackSubmitted?: boolean;
  notes?: string;
  riderTip?: number;
  companyTip?: number;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "bot" | "support" | "rider";
  text: string;
  timestamp: string;
  groundingLinks?: { title: string; uri: string }[];
}

export interface Review {
  id: string;
  restaurantId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  photo?: string;
  date: string;
  helpfulVotes: number;
  restaurantReply?: string;
}

export interface RiderEarnings {
  today: number;
  weeklySum: number;
  deliveriesCount: number;
  tips: number;
}

export interface GroceryItem {
  id: string;
  name: string;
  price: number;
  unit: string;
  category: string;
  image: string;
  countLeft: number;
  isVeg: boolean;
}

export interface Complaint {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userPhone?: string;
  orderId?: string;
  restaurantName?: string;
  issueType: string;
  description: string;
  urgency: "Low" | "Medium" | "High" | "Emergency";
  status: "Submitted" | "Under Investigation" | "Resolved";
  createdAt: string;
  updatedAt?: string;
  adminResponse?: string;
  screenshot?: string;
}

// === MY NEPALI FOOD PASSPORT TYPES ===

export interface PassportCategory {
  key: string; // e.g. "A", "B", ... "G"
  name: string;
  subtitle: string;
  icon: string;
  accentColor: string;
  sortOrder: number;
}

export interface CustomerPassport {
  id: string;
  customerId: string;
  customerName: string;
  customerAvatar?: string;
  passportNumber: string;
  totalDishesTried: number;
  totalStampsCollected: number;
  uniqueDishesCount: number;
  completionPercentage: number;
  animationsEnabled: boolean;
  voiceEnabled: boolean;
  issuedAt: string;
  updatedAt: string;
}

export interface PassportStamp {
  id: string;
  menuItemId: string;
  restaurantId: string;
  restaurantName: string;
  dishName: string;
  dishPrice: number;
  dishDescription: string;
  dishImage: string;
  categoryKey: string;
  categoryName: string;
  stampCode: string;
  stampTitle: string;
  stampSubtitle: string;
  stampDescription: string;
  stampStyle: "circular" | "rectangular" | "diamond";
  inkColor: string;
  allowRepeatCollection: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface CustomerCollectedStamp {
  id: string;
  passportId: string;
  customerId: string;
  stampId: string;
  menuItemId: string;
  orderId: string;
  restaurantId: string;
  dishName: string;
  stampTitle: string;
  categoryKey: string;
  collectedAt: string;
  collectionCount: number;
  awardedBy: "system" | "admin" | "guest_claim";
  animationSeen: boolean;
  isRevoked?: boolean;
  revokeReason?: string;
}

export type AchievementRuleType =
  | "first_order"
  | "category_count"
  | "unique_dishes"
  | "distinct_categories"
  | "all_collections"
  | "total_stamps";

export interface PassportAchievement {
  id: string;
  code: string;
  title: string;
  description: string;
  ruleType: AchievementRuleType;
  targetCategoryKey?: string;
  threshold: number;
  badgeIcon: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CustomerAchievement {
  id: string;
  passportId: string;
  customerId: string;
  achievementId: string;
  achievementCode: string;
  title: string;
  unlockedAt: string;
  triggerOrderId?: string;
}

export interface PassportReward {
  id: string;
  code: string;
  title: string;
  description: string;
  requiredUniqueDishes: number;
  requiredStamps?: number;
  requiredAchievementCode?: string;
  rewardType: "surprise" | "special_reward" | "complimentary_side" | "exclusive_reward" | "custom";
  adminNotes: string;
  isActive: boolean;
  requiresAdminApproval: boolean;
  maxRedemptionsPerCustomer: number;
  sortOrder: number;
}

export interface CustomerRewardRedemption {
  id: string;
  passportId: string;
  customerId: string;
  customerName?: string;
  rewardId: string;
  rewardTitle: string;
  status: "pending_approval" | "approved" | "fulfilled" | "rejected";
  redemptionCode: string;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNotes?: string;
}

export interface PassportStampTransaction {
  id: string;
  passportId: string;
  customerId: string;
  stampId: string;
  stampTitle?: string;
  menuItemId: string;
  orderId: string;
  action: "award" | "repeat_award" | "manual_grant" | "manual_revoke" | "guest_claim";
  quantityDelta: number;
  reason: string;
  actorType: "system" | "admin" | "customer";
  actorId: string;
  createdAt: string;
}

export interface PassportRecommendation {
  stamp: PassportStamp;
  basedOnDishName?: string;
  message: string;
}

export interface PassportSummaryResponse {
  passport: CustomerPassport;
  categories: PassportCategory[];
  stamps: PassportStamp[];
  collectedStamps: CustomerCollectedStamp[];
  achievements: PassportAchievement[];
  unlockedAchievements: CustomerAchievement[];
  rewards: PassportReward[];
  redemptions: CustomerRewardRedemption[];
  transactions: PassportStampTransaction[];
  pendingUnseenStamps: CustomerCollectedStamp[];
  recommendations: PassportRecommendation[];
}

