import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PhoneCall, X, Navigation, ShieldCheck } from "lucide-react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Restaurant from "./pages/Restaurant";
import Checkout from "./pages/Checkout";
import OrderTracking from "./pages/OrderTracking";
import Chatbot from "./components/Chatbot";
import IngredientAnimation from "./components/IngredientAnimation";
import ARViewer from "./components/ARViewer";
import CyberHub from "./components/CyberHub";
import VendorDashboard from "./vendor/VendorDashboard";
import RiderDashboard from "./rider/RiderDashboard";
import { MenuItem, CartItem, Order, GroceryItem, User, PassportSummaryResponse, PassportStamp } from "./types";
import LoginPortal from "./components/LoginPortal";
import AdminPortalPanel from "./components/AdminPortalPanel";
import GoogleFormsHub from "./components/GoogleFormsHub";
import ComplaintsPortal from "./components/ComplaintsPortal";
import Footer from "./components/Footer";
import OnboardingWizard from "./components/OnboardingWizard";
import UserProfileModal from "./components/UserProfileModal";
import DeliveryChargeModal from "./components/DeliveryChargeModal";
import BackgroundMusicPlayer from "./components/BackgroundMusicPlayer";
import FoodPassport from "./pages/FoodPassport";
import StampUnlockModal from "./components/StampUnlockModal";
import LoginGreetingOverlay, {
  hasShownGreetingThisSession,
  markGreetingShownThisSession,
  clearGreetingSessionFlag
} from "./components/LoginGreetingOverlay";
import { insertOrderToSupabase } from "./utils/supabase";
import { logOrderToGoogleSheets, sendGmailNotification } from "./utils/googleWorkspace";
import {
  syncCustomerSessionFromUser,
  clearCustomerSessionToken,
  clearAdminSessionToken,
  fetchMyPassport,
  acknowledgePassportStamps,
  updatePassportPreferences
} from "./utils/passportClient";

const LOYALTY_ITEM_POINTS: Record<string, number> = {
  loyalty_momo: 600,
  loyalty_burger: 2000,
  loyalty_pizza: 5400
};

export default function App() {
  // Global States
  const [portalLock, setPortalLock] = useState<"customer" | "admin" | null>(null);
  const [googleUser, setGoogleUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem("foodienepal_google_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [userRole, setUserRole] = useState<"customer" | "vendor" | "rider" | "admin">("customer");
  const [showLogin, setShowLogin] = useState(false);
  const [initialResetEmail, setInitialResetEmail] = useState("");
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [showDeliveryCharges, setShowDeliveryCharges] = useState(false);

  // Parse URL query parameters for unique secure password reset keys
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email");
    const tokenParam = params.get("token");
    if (emailParam && tokenParam && tokenParam.startsWith("reset_")) {
      // Clear URL query parameters from address bar to safeguard user sessions
      window.history.replaceState({}, document.title, window.location.pathname);
      setInitialResetEmail(emailParam);
      setShowLogin(true);
    }
  }, []);
  const [currentView, setCurrentView] = useState<"home" | "restaurant" | "checkout" | "tracking" | "forms" | "complaints" | "passport">("home");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>("rest_1");
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem("foodienepal_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [favorites, setFavorites] = useState<string[]>(["rest_1", "rest_4"]);
  const [customerAddress, setCustomerAddress] = useState(() => {
    return localStorage.getItem("foodienepal_customer_address") || "Pokhara, Nepal";
  });
  const [loyaltyPoints, setLoyaltyPoints] = useState(() => {
    try {
      const saved = localStorage.getItem("foodienepal_loyalty_points");
      return saved ? parseInt(saved, 10) : 120;
    } catch {
      return 120;
    }
  });
  const [cartPointsError, setCartPointsError] = useState("");
  const [passportSummary, setPassportSummary] = useState<PassportSummaryResponse | null>(null);
  const [passportLoading, setPassportLoading] = useState(false);
  const [showLoginGreeting, setShowLoginGreeting] = useState(false);

  // Since portalLock initializes to null on a hard page reload, clear any stale
  // pre-reload greeting flag at the onboarding gate so a fresh login/guest entry plays once.
  useEffect(() => {
    if (!portalLock) {
      clearGreetingSessionFlag();
    }
  }, []);

  const triggerLoginGreetingOnce = () => {
    if (!hasShownGreetingThisSession()) {
      markGreetingShownThisSession();
      setShowLoginGreeting(true);
    }
  };

  const loadPassport = async () => {
    setPassportLoading(true);
    try {
      const data = await fetchMyPassport();
      if (data) {
        setPassportSummary(data);
      }
    } finally {
      setPassportLoading(false);
    }
  };

  const handleOnboardingComplete = (chosenRole: "customer" | "admin") => {
    setPortalLock(chosenRole);
    setUserRole(chosenRole);
    localStorage.setItem("foodienepal_portal_lock", chosenRole);
    if (chosenRole === "customer") {
      setCurrentView("home");
    } else if (chosenRole === "admin") {
      triggerLoginGreetingOnce();
    }
  };

  const handleGoogleSuccess = (user: User) => {
    setGoogleUser(user);
    setLoyaltyPoints(user.isGuest ? 0 : (user.foodiePoints || 100));
    localStorage.setItem("foodienepal_google_user", JSON.stringify(user));
    syncCustomerSessionFromUser(user).then(() => loadPassport());
  };

  const handleGoogleSignOut = () => {
    setGoogleUser(null);
    setPassportSummary(null);
    setShowLoginGreeting(false);
    clearGreetingSessionFlag();
    clearCustomerSessionToken();
    localStorage.removeItem("foodienepal_google_user");
    fetch("/api/auth/set-current-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: null })
    }).catch(e => console.warn(e));
  };

  const handleResetPortal = () => {
    setPortalLock(null);
    setGoogleUser(null);
    setPassportSummary(null);
    setShowLoginGreeting(false);
    clearGreetingSessionFlag();
    clearCustomerSessionToken();
    clearAdminSessionToken();
    localStorage.removeItem("foodienepal_portal_lock");
    localStorage.removeItem("foodienepal_google_user");
    fetch("/api/auth/set-current-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: null })
    }).catch(e => console.warn(e));
  };

  const handleGuestLogin = () => {
    const tempId = `usr_guest_${Math.floor(100000 + Math.random() * 900000)}`;
    const guestUser: User = {
      id: tempId,
      name: "Anonymous Guest",
      username: `guest_${tempId.slice(-6)}`,
      email: "",
      phone: "",
      role: "customer",
      address: "",
      isGuest: true,
      foodiePoints: 0
    };
    
    setGoogleUser(guestUser);
    setLoyaltyPoints(0);
    localStorage.setItem("foodienepal_google_user", JSON.stringify(guestUser));
    
    syncCustomerSessionFromUser(guestUser).then(() => loadPassport());
    
    setCurrentView("home");
    triggerLoginGreetingOnce();
  };

  const handleGuestSessionEnd = () => {
    setGoogleUser(null);
    setPassportSummary(null);
    setShowLoginGreeting(false);
    clearGreetingSessionFlag();
    clearCustomerSessionToken();
    setLoyaltyPoints(120);
    localStorage.removeItem("foodienepal_google_user");
    localStorage.removeItem("foodienepal_cart");
    setCart([]);
    
    setPortalLock(null);
    setUserRole("customer");
    localStorage.removeItem("foodienepal_portal_lock");
    
    fetch("/api/auth/set-current-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: null })
    }).catch(e => console.warn(e));

    setCurrentView("home");
    setSwipeFeedback("🔒 Guest order complete! Session terminated and anonymous info securely deleted.");
  };

  useEffect(() => {
    localStorage.setItem("foodienepal_loyalty_points", loyaltyPoints.toString());
  }, [loyaltyPoints]);

  useEffect(() => {
    if (googleUser) {
      syncCustomerSessionFromUser(googleUser).then(() => loadPassport());
    }
    const handleSync = () => {
      loadPassport();
    };
    window.addEventListener("order_status_sync", handleSync);
    return () => window.removeEventListener("order_status_sync", handleSync);
  }, []);

  useEffect(() => {
    const handleShowCharges = () => setShowDeliveryCharges(true);
    window.addEventListener("foodienepal_show_delivery_charges", handleShowCharges);
    return () => window.removeEventListener("foodienepal_show_delivery_charges", handleShowCharges);
  }, []);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [orderPlacedSuccess, setOrderPlacedSuccess] = useState(false);

  // Floating Overlay trigger states
  const [activeCookItem, setActiveCookItem] = useState<MenuItem | null>(null);
  const [activeARItem, setActiveARItem] = useState<MenuItem | null>(null);
  const [showCyberHub, setShowCyberHub] = useState(false);

  // Simple horizontal swipe gesture listener state
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);
  const [swipeFeedback, setSwipeFeedback] = useState<string | null>(null);
  const [swipeDirection, setSwipeDirection] = useState<"left" | "right" | null>(null);

  const minSwipeDistance = 120;

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchEndX(null);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (touchStartX === null || touchEndX === null) return;
    const distanceX = touchStartX - touchEndX;
    const isLeftSwipe = distanceX > minSwipeDistance;
    const isRightSwipe = distanceX < -minSwipeDistance;

    if (userRole === "customer") {
      const views: ("home" | "restaurant" | "checkout")[] = ["home", "restaurant", "checkout"];
      const currentIdx = views.indexOf(currentView as any);

      if (isLeftSwipe) {
        // Swipe left: moves user forward (Home -> Restaurant -> Checkout)
        if (currentIdx !== -1 && currentIdx < views.length - 1) {
          const nextView = views[currentIdx + 1];
          if (!googleUser && nextView === "checkout") {
            setSwipeFeedback("🔑 Guest Mode: Please Login to navigate to Checkout!");
            setShowLogin(true);
            setTouchStartX(null);
            setTouchEndX(null);
            return;
          }
          setSwipeDirection("left");
          setCurrentView(nextView);
          
          // Provide short successful vibration buzz
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate(35);
          }

          setSwipeFeedback(`Moved to ${nextView.toUpperCase()} 👉`);
          setTimeout(() => setSwipeFeedback(null), 1500);
        }
      } else if (isRightSwipe) {
        // Swipe right: moves user backward (Checkout -> Restaurant -> Home)
        
        // Prevent swiping away from "checkout" if cart is active and order is incomplete
        if (currentView === "checkout" && cart.length > 0) {
          // Warning dual vibration haptic
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate([60, 40, 60]);
          }

          setSwipeFeedback("❌ Checkout process is active & incomplete! Finish order or clear cart.");
          setTimeout(() => setSwipeFeedback(null), 2000);
          setTouchStartX(null);
          setTouchEndX(null);
          return;
        }

        if (currentIdx > 0) {
          const prevView = views[currentIdx - 1];
          setSwipeDirection("right");
          setCurrentView(prevView);

          // Provide short successful vibration buzz
          if (typeof navigator !== "undefined" && navigator.vibrate) {
            navigator.vibrate(35);
          }

          setSwipeFeedback(`👈 Back to ${prevView.toUpperCase()}`);
          setTimeout(() => setSwipeFeedback(null), 1500);
        }
      }
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  // Syncing cart contents with localStorage for continuous state
  useEffect(() => {
    localStorage.setItem("foodienepal_cart", JSON.stringify(cart));
  }, [cart]);

  // Syncing address changes with local storage and mock profile details
  useEffect(() => {
    localStorage.setItem("foodienepal_customer_address", customerAddress);
    fetch("/api/auth/update-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: customerAddress })
    }).catch(() => {});
  }, [customerAddress]);

  // Restore latest pending active order on startup
  useEffect(() => {
    fetch("/api/orders")
      .then((res) => res.json())
      .then((orders) => {
        if (orders && orders.length > 0) {
          const pending = orders.find((o: Order) => o.status !== "delivered" && o.status !== "cancelled");
          if (pending) {
            setActiveOrder(pending);
            setCurrentView("tracking");
          }
        }
      })
      .catch(() => {});
  }, []);

  // Navbar Switcher trigger
  const handleRoleChange = (role: "customer" | "vendor" | "rider" | "admin") => {
    setUserRole(role);
    if (role === "customer") {
      setCurrentView("home");
    }
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Cart operations
  const handleAddToCart = (item: MenuItem, restId: string, restName: string) => {
    if (!googleUser) {
      setSwipeFeedback("🔑 Guest Mode: Sign In with Google & Gmail OTP to manage Cart!");
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([45, 30, 45]);
      }
      setShowLogin(true);
      return;
    }
    setCart((prev) => {
      // Support multi-restaurant items inside the cart together
      const baseCart = prev;

      const existingIdx = baseCart.findIndex((cartIt) => cartIt.menuItem.id === item.id);
      if (existingIdx > -1) {
        const updated = [...baseCart];
        updated[existingIdx].quantity += 1;
        return updated;
      }
      return [
        ...baseCart,
        {
          id: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          menuItem: item,
          quantity: 1,
          restaurantId: restId,
          restaurantName: restName
        }
      ];
    });

    // Award loyalty point for adding
    setLoyaltyPoints((pts) => pts + 2);
  };

  // Add search chatbot string or standard text search
  const handleBotAddToCartDirect = (itemName: string) => {
    // Mimic chatbot adding food items directly based on names
    const mockMatchItem: MenuItem = {
      id: "item_101",
      name: "Steam Buff Momo",
      price: 130,
      description: "Nepali style dumplings stuffed with spiced minced buffalo meat.",
      category: "Momo",
      image: "https://images.unsplash.com/photo-1625220194771-7ebded01f059?auto=format&fit=crop&q=80&w=400",
      spiceLevel: "Medium",
      isVeg: false,
      ingredients: []
    };
    handleAddToCart(mockMatchItem, "rest_1", "Momo House Lalitpur");
  };

  const handleUpdateCartQty = (id: string, qty: number) => {
    const item = cart.find((it) => it.id === id);
    if (!item) return;

    if (qty <= 0) {
      handleRemoveCartItem(id);
      return;
    }

    const isLoyaltyItem = item.menuItem.id.startsWith("loyalty_");
    if (isLoyaltyItem) {
      const pointCost = LOYALTY_ITEM_POINTS[item.menuItem.id] || 0;
      const originalQuantity = item.quantity;
      const quantityDiff = qty - originalQuantity;

      if (quantityDiff > 0) {
        // Increasing quantity
        const totalPointsNeeded = quantityDiff * pointCost;
        if (loyaltyPoints < totalPointsNeeded) {
          setCartPointsError(`Insufficient points! You need ${totalPointsNeeded} pts to increase quantity, but you only have ${loyaltyPoints} pts.`);
          setTimeout(() => setCartPointsError(""), 5000);
          return;
        }
        // Deduct points
        setLoyaltyPoints((prev) => prev - totalPointsNeeded);
        setCartPointsError("");
      } else if (quantityDiff < 0) {
        // Decreasing quantity
        const totalPointsToRefund = Math.abs(quantityDiff) * pointCost;
        // Refund points
        setLoyaltyPoints((prev) => prev + totalPointsToRefund);
        setCartPointsError("");
      }
    }

    setCart((prev) =>
      prev.map((cartIt) => (cartIt.id === id ? { ...cartIt, quantity: qty } : cartIt))
    );
  };

  const handleRemoveCartItem = (id: string) => {
    const item = cart.find((it) => it.id === id);
    if (item && item.menuItem.id.startsWith("loyalty_")) {
      const pointCost = LOYALTY_ITEM_POINTS[item.menuItem.id] || 0;
      const pointsToRefund = item.quantity * pointCost;
      setLoyaltyPoints((prev) => prev + pointsToRefund);
    }
    setCart((prev) => prev.filter((cartIt) => cartIt.id !== id));
  };

  const handleUpdateCartItemSpice = (id: string, spice: string) => {
    setCart((prev) =>
      prev.map((cartIt) => (cartIt.id === id ? { ...cartIt, selectedSpice: spice } : cartIt))
    );
  };

  const handleUpdateCartItemNote = (id: string, note: string) => {
    setCart((prev) =>
      prev.map((cartIt) => (cartIt.id === id ? { ...cartIt, notes: note } : cartIt))
    );
  };

  // Adding Raw Grocery item to standard Checkout Cart
  const handleSelectGroceryItem = (item: GroceryItem, qty: number) => {
    if (!googleUser) {
      setSwipeFeedback("🔑 Guest Mode: Sign In with Google & Gmail OTP to order Groceries!");
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([45, 30, 45]);
      }
      setShowLogin(true);
      return;
    }
    const relativeMenuItem: MenuItem = {
      id: item.id,
      name: item.name,
      price: item.price,
      description: `Organic pantry: ${item.name} sold per ${item.unit}. Pack from Mandi.`,
      category: "Fresh Pantry",
      image: item.image,
      spiceLevel: "Mild",
      isVeg: true,
      ingredients: []
    };
    handleAddToCart(relativeMenuItem, "grocery_mandi", "FoodieNepal Fresh Mandi");
    setCurrentView("checkout");
  };

  // Place Order Action
  const handlePlaceOrder = async (
    paymentMethod: "cod" | "esewa" | "khalti" | "imepay",
    promoCode?: string,
    discountAmount?: number,
    notes?: string,
    riderTip: number = 0,
    companyTip: number = 0,
    guestInfo?: { name: string; email: string; phone: string; address: string },
    customDeliveryAddress?: string,
    botCheckData?: { captchaId?: string; captchaAnswer?: string; honeypot?: string }
  ): Promise<{ success: boolean; error?: string }> => {
    if (cart.length === 0) return { success: false, error: "Your cart is empty." };

    let updatedUser = googleUser;
    let finalAddress = customerAddress;

    if (customDeliveryAddress && customDeliveryAddress.trim()) {
      finalAddress = `${customerAddress} (Descriptive Address: ${customDeliveryAddress.trim()})`;
    }

    if (guestInfo && googleUser?.isGuest) {
      const guestBaseAddress = guestInfo.address;
      const guestFinalAddress = customDeliveryAddress && customDeliveryAddress.trim()
        ? `${guestBaseAddress} (Descriptive Address: ${customDeliveryAddress.trim()})`
        : guestBaseAddress;

      updatedUser = {
        ...googleUser,
        name: guestInfo.name,
        email: guestInfo.email,
        phone: guestInfo.phone,
        address: guestFinalAddress
      };
      finalAddress = guestFinalAddress;
      setGoogleUser(updatedUser);
      setCustomerAddress(finalAddress);
      localStorage.setItem("foodienepal_google_user", JSON.stringify(updatedUser));
      
      // Update session user in database / server state of our applet fast
      try {
        await syncCustomerSessionFromUser(updatedUser);
      } catch (err) {
        console.warn("Could not sync updated guest user back to server:", err);
      }
    }

    const firstItem = cart[0];
    const subtotal = cart.reduce((acc, it) => acc + it.menuItem.price * it.quantity, 0);
    const calculatedTax = Math.round(subtotal * 0.05);
    const deliveryFee = promoCode === "FREEDEL" ? 0 : 40;
    const finalBill = Math.max(0, subtotal + deliveryFee + 10 + calculatedTax - (discountAmount || 0) + riderTip + companyTip);

    const orderPayload = {
      items: cart,
      restaurantId: firstItem.restaurantId,
      restaurantName: firstItem.restaurantName,
      address: finalAddress,
      total: finalBill,
      paymentMethod,
      promoCode,
      discountAmount,
      subtotal,
      deliveryFee,
      platformFee: 10,
      tax: calculatedTax,
      notes,
      riderTip,
      companyTip,
      user: updatedUser,
      captchaId: botCheckData?.captchaId,
      captchaAnswer: botCheckData?.captchaAnswer,
      hp_website_url: botCheckData?.honeypot,
      honeypot: botCheckData?.honeypot
    };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload)
      });
      const data = await res.json();
      if (data.success) {
        setActiveOrder(data.order);
        setCart([]); // Clear cart
        
        // Sync and save all order fields into Supabase
        try {
          await insertOrderToSupabase(data.order, updatedUser);
        } catch (supabaseError) {
          console.warn("[Supabase Sync Warning]:", supabaseError);
        }

        // Parallel Workspace Sync: Log order details to Google Sheets & dispatch email confirmation 
        try {
          await logOrderToGoogleSheets(data.order, updatedUser);
          
          const itemsList = Array.isArray(data.order.items) ? data.order.items : [];
          const productListHtml = itemsList.map((item: any) => {
            const q = item.quantity || 1;
            const n = item.menuItem?.name || item.name || "Item";
            const p = item.menuItem?.price || item.price || 0;
            return `<li>${q}x <strong>${n}</strong> - Rs. ${p * q}</li>`;
          }).join("");

          const emailBody = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; padding: 20px; border: 1px solid #e1e8ed; border-radius: 8px;">
              <h2 style="color: #d9381e;">Thank You for Your Order! 🍛</h2>
              <p>Hello <strong>${updatedUser?.name || "Customer"}</strong>,</p>
              <p>Your order <strong>#${data.order.id}</strong> on <strong>FoodieNepal</strong> has been successfully placed.</p>
              <hr style="border: 0; border-top: 1px solid #eee;" />
              <p><strong>Summary of Delicacies:</strong></p>
              <ul style="padding-left: 20px; line-height: 1.6;">${productListHtml}</ul>
              <hr style="border: 0; border-top: 1px solid #eee;" />
              <p><strong>Total Bill Amount:</strong> <span style="font-size: 16px; font-weight: bold; color: #1a1a1a;">Rs. ${data.order.total || data.order.total_amount || 0}</span></p>
              <p><strong>Payment Mode:</strong> ${data.order.paymentMethod || data.order.payment_method || "COD"}</p>
              <p><strong>Deliver To Address:</strong> ${data.order.address || data.order.street_address || "Nepal Area"}</p>
              <br />
              <p style="font-size: 12px; color: #888;">This is an automated notification. Track your fresh warm meal live from the FoodieNepal dashboard!</p>
            </div>
          `;
          
          await sendGmailNotification(
            `FoodieNepal Order Confirmed! 🍛 #${data.order.id}`,
            emailBody
          );
        } catch (wsError) {
          console.warn("[Workspace Sync Order Notification Skip]:", wsError);
        }
        
        // Calculate points earned based on order total (10 pts per Rs. 100 block)
        const subtotal = cart.reduce((acc, item) => acc + item.menuItem.price * item.quantity, 0);
        const earnedPoints = Math.floor(subtotal / 100) * 10;
        
        setLoyaltyPoints((pts) => pts + earnedPoints);
        setOrderPlacedSuccess(true);

        return { success: true };
      } else {
        return { success: false, error: data.error || "Order validation failed. Please check your order details." };
      }
    } catch (err: any) {
      console.error(err);
      return { success: false, error: err.message || "Network communication error. Please try again." };
    }
  };

  const handleCancelOrder = async (id: string) => {
    try {
      const res = await fetch(`/api/orders/${id}/cancel`, {
        method: "POST"
      });
      const data = await res.json();
      if (data.success) {
        setActiveOrder(data.order);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleVerifyOtp = async (id: string, otp: string) => {
    try {
      const res = await fetch(`/api/orders/${id}/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otp })
      });
      const data = await res.json();
      if (data.success) {
        setActiveOrder(data.order);
        await loadPassport();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTrackOrder = (order: Order) => {
    if (!googleUser) {
      setSwipeFeedback("🔑 Guest Mode: Log In with Google to see Order Status Tracking!");
      setShowLogin(true);
      return;
    }
    setActiveOrder(order);
    setCurrentView("tracking");
  };

  if (!portalLock) {
    return (
      <div className="min-h-screen bg-[#FFF8F0] flex flex-col items-center justify-center font-sans overflow-hidden">
        <OnboardingWizard
          onComplete={handleOnboardingComplete}
          onGoogleSignIn={() => setShowLogin(true)}
          onGuestLogin={handleGuestLogin}
        />
        {showLogin && (
          <LoginPortal
            initialResetEmail={initialResetEmail}
            onClearInitialResetEmail={() => setInitialResetEmail("")}
            onLoginSuccess={(role) => {
              setUserRole(role);
              if (role === "admin") {
                setPortalLock("admin");
              } else if (role === "customer" || role === "vendor" || role === "rider") {
                setPortalLock("customer");
                if (role === "customer") {
                  setCurrentView("home");
                }
              }
              setShowLogin(false);
              triggerLoginGreetingOnce();
            }}
            onCancel={() => setShowLogin(false)}
            onGoogleSuccess={handleGoogleSuccess}
          />
        )}
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen bg-[#FFF8F0]/30 text-gray-800 flex flex-col font-sans"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      
      {/* Dynamic Navigations bar */}
      <Navbar
        currentRole={userRole}
        onRoleChange={handleRoleChange}
        cartCount={cart.reduce((acc, it) => acc + it.quantity, 0)}
        onCartToggle={() => {
          if (!googleUser) {
            setSwipeFeedback("🔑 Guest Mode: Login with Google to inspect your Cart!");
            setShowLogin(true);
          } else {
            setCurrentView("checkout");
          }
        }}
        currentAddress={customerAddress}
        foodiePoints={loyaltyPoints}
        onOpenLogin={() => setShowLogin(true)}
        portalLock={portalLock}
        googleUser={googleUser}
        onGoogleSignOut={handleGoogleSignOut}
        onResetPortal={handleResetPortal}
        onOpenProfile={() => setShowUserProfile(true)}
        currentView={currentView}
        onNavigateForms={() => setCurrentView("forms")}
        onNavigateComplaints={() => setCurrentView("complaints")}
        onNavigateHome={() => {
          setCurrentView("home");
          setUserRole("customer");
        }}
        onOpenAR={() => {
          setActiveARItem({
            id: "item_101",
            name: "Buff Steamed MoMo (Juicy Dumplings with Spicy Sesame Dip)",
            price: 130,
            description: "Nepali style dumplings stuffed with spiced minced buffalo meat, steamed to perfection.",
            category: "Momo",
            image: "https://images.unsplash.com/photo-1563245372-f21724e3856d?auto=format&fit=crop&q=80&w=400",
            spiceLevel: "Medium",
            isVeg: false,
            ingredients: []
          });
        }}
        onOpenCookGame={() => {
          setActiveCookItem({
            id: "item_302",
            name: "Lete Buckwheat Dhido (Nutritional Himalayan Hot Grain Mash cooking Platter)",
            price: 290,
            description: "Himalayan nutritional powerhouse: buckwheat porridge served with clarifying ghee, Gundruk and local stew.",
            category: "Traditional",
            image: "https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&q=80&w=400",
            spiceLevel: "Medium",
            isVeg: true,
            ingredients: ["buckwheat raw flour", "pure yak ghee", "gundruk fermented leaf", "local mountain spices", "himalayan rock salt"]
          });
        }}
        onToggleCyberHub={() => setShowCyberHub(!showCyberHub)}
        onNavigatePassport={() => {
          loadPassport();
          setCurrentView("passport");
        }}
        passportBadgeCount={passportSummary?.passport?.totalStampsCollected || 0}
      />

      <main className="flex-1 mt-6 overflow-x-hidden">
        {/* Switch Rendering Views depending on Selected Roles */}
        {userRole === "customer" && (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentView}
              initial={{
                opacity: 0.8,
                x: swipeDirection === "left" ? 40 : swipeDirection === "right" ? -40 : 0
              }}
              animate={{ opacity: 1, x: 0 }}
              exit={{
                opacity: 0.8,
                x: swipeDirection === "left" ? -40 : swipeDirection === "right" ? 40 : 0
              }}
              transition={{ duration: 0.12, ease: "circOut" }}
              className="w-full"
            >
              {currentView === "home" && (
                <Home
                  onSelectRestaurant={(id) => {
                    setSelectedRestaurantId(id);
                    setCurrentView("restaurant");
                  }}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  onAddToCartDirect={handleAddToCart}
                  onCookAnimation={(item) => {
                    if (!googleUser) {
                      setSwipeFeedback("🔑 Guest Mode: Login to play kitchen simulation!");
                      setShowLogin(true);
                    } else {
                      setActiveCookItem(item);
                    }
                  }}
                  onARPreview={(item) => {
                    if (!googleUser) {
                      setSwipeFeedback("🔑 Guest Mode: Login to view 3D AR Table Models!");
                      setShowLogin(true);
                    } else {
                      setActiveARItem(item);
                    }
                  }}
                  onSelectGroceryItem={handleSelectGroceryItem}
                  customerAddress={customerAddress}
                  onChangeAddress={setCustomerAddress}
                  loyaltyPoints={loyaltyPoints}
                  onChangeLoyaltyPoints={setLoyaltyPoints}
                  onTrackOrder={handleTrackOrder}
                  cartItems={cart}
                  onOpenPassport={() => {
                    loadPassport();
                    setCurrentView("passport");
                  }}
                  passportSummary={passportSummary}
                />
              )}

              {currentView === "restaurant" && (
                <Restaurant
                  restaurantId={selectedRestaurantId}
                  onBack={() => setCurrentView("home")}
                  favorites={favorites}
                  onToggleFavorite={handleToggleFavorite}
                  onAddToCart={handleAddToCart}
                  onCookAnimation={(item) => {
                    if (!googleUser) {
                      setSwipeFeedback("🔑 Guest Mode: Login to play kitchen simulation!");
                      setShowLogin(true);
                    } else {
                      setActiveCookItem(item);
                    }
                  }}
                  onARPreview={(item) => {
                    if (!googleUser) {
                      setSwipeFeedback("🔑 Guest Mode: Login to view 3D AR Table Models!");
                      setShowLogin(true);
                    } else {
                      setActiveARItem(item);
                    }
                  }}
                />
              )}

              {currentView === "checkout" && (
                <Checkout
                  cartItems={cart}
                  onBack={() => setCurrentView("home")}
                  onUpdateQty={handleUpdateCartQty}
                  onRemoveItem={handleRemoveCartItem}
                  onUpdateCartItemSpice={handleUpdateCartItemSpice}
                  onUpdateCartItemNote={handleUpdateCartItemNote}
                  customerAddress={customerAddress}
                  onChangeAddress={setCustomerAddress}
                  onPlaceOrder={handlePlaceOrder}
                  loyaltyPoints={loyaltyPoints}
                  cartPointsError={cartPointsError}
                  googleUser={googleUser}
                />
              )}

              {currentView === "tracking" && (
                <OrderTracking
                  order={activeOrder}
                  onBack={() => setCurrentView("home")}
                  onCancelOrder={handleCancelOrder}
                  onVerifyOtp={handleVerifyOtp}
                  googleUser={googleUser}
                  onGuestSessionEnd={handleGuestSessionEnd}
                />
              )}

              {currentView === "forms" && (
                <div className="max-w-7xl mx-auto px-4 md:px-8 py-2">
                  <GoogleFormsHub />
                </div>
              )}

              {currentView === "complaints" && (
                <div className="max-w-7xl mx-auto px-4 md:px-8 py-2">
                  <ComplaintsPortal 
                    googleUser={googleUser}
                    onBack={() => setCurrentView("home")}
                    onOpenLogin={() => setShowLogin(true)}
                  />
                </div>
              )}

              {currentView === "passport" && (
                <FoodPassport
                  summary={passportSummary}
                  loading={passportLoading}
                  googleUser={googleUser}
                  onRefreshPassport={loadPassport}
                  onBackHome={() => setCurrentView("home")}
                  onOpenLogin={() => setShowLogin(true)}
                  onViewDish={(restaurantId) => {
                    setSelectedRestaurantId(restaurantId);
                    setCurrentView("restaurant");
                  }}
                  onOrderDish={(stamp: PassportStamp) => {
                    const lowerName = stamp.dishName.toLowerCase();
                    const isVegDish =
                      lowerName.includes("veg") ||
                      lowerName.includes("sel roti") ||
                      lowerName.includes("jalebi") ||
                      lowerName.includes("dhido") ||
                      lowerName.includes("chatpate") ||
                      lowerName.includes("lassi") ||
                      lowerName.includes("alu tama") ||
                      lowerName.includes("butter bun") ||
                      lowerName.includes("croissant") ||
                      lowerName.includes("almond cake") ||
                      lowerName.includes("butter tea");
                    const dishItem: MenuItem = {
                      id: stamp.menuItemId,
                      name: stamp.dishName,
                      price: stamp.dishPrice,
                      description: stamp.dishDescription,
                      category: stamp.categoryName,
                      image: stamp.dishImage,
                      spiceLevel: "Medium",
                      isVeg: isVegDish,
                      ingredients: []
                    };
                    handleAddToCart(dishItem, stamp.restaurantId, stamp.restaurantName);
                    if (googleUser) {
                      setCurrentView("checkout");
                    }
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {userRole === "vendor" && <VendorDashboard />}

        {userRole === "rider" && <RiderDashboard />}

        {userRole === "admin" && <AdminPortalPanel />}
      </main>

      {/* Global Application Footer */}
      <Footer />

      {/* Floating Grounded GIS Chatbot for Customers */}
      {userRole === "customer" && (
        <Chatbot
          onAddToCartDirect={handleBotAddToCartDirect}
          lastOrderId={activeOrder?.id}
          userLocation={customerAddress}
        />
      )}

      {/* FLYING COOKING INGREDIENT INTERACTION MODAL */}
      {activeCookItem && (
        <IngredientAnimation
          item={activeCookItem}
          onClose={() => setActiveCookItem(null)}
          onAddToCartDirect={(item) => handleAddToCart(item, selectedRestaurantId, "Momo House")}
        />
      )}

      {/* WebAR INTERACTIVE TABLE MODEL INTERACTIVE MODAL */}
      {activeARItem && (
        <ARViewer
          item={activeARItem}
          onClose={() => setActiveARItem(null)}
          onAddToCartDirect={(item) => handleAddToCart(item, selectedRestaurantId, "Momo House")}
        />
      )}

      {/* 🧠 NEURAL QUANTUM HUD FLOATING LAUNCHER */}
      {userRole === "customer" && (
        <button
          onClick={() => {
            if (!googleUser) {
              setSwipeFeedback("🔑 Guest Mode: Login to activate Neural Quantum HUD!");
              setShowLogin(true);
            } else {
              setShowCyberHub(true);
            }
          }}
          className="fixed bottom-5 left-5 z-40 flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 via-[#FF6B35] to-[#8B1A1A] text-white hover:text-[#FFF8F0] hover:shadow-cyan-500/20 hover:-translate-y-0.5 rounded-full font-bold text-xs shadow-xl border border-white/20 transition-all cursor-pointer animate-pulse active:scale-95"
          title="Switch Neural Quantum HUD Simulator (27 Futuristic Features)"
        >
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-450 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
          </span>
          <span>🧠 NEURAL QUANTUM HUD</span>
        </button>
      )}

      {/* CyberHub Overlay Screen View */}
      {showCyberHub && (
        <CyberHub
          onClose={() => setShowCyberHub(false)}
          onAddToCartDirect={(item, restId, restName) => {
            handleAddToCart(item, restId, restName);
            setShowCyberHub(false);
          }}
        />
      )}

      <DeliveryChargeModal 
        isOpen={showDeliveryCharges} 
        onClose={() => setShowDeliveryCharges(false)} 
      />

      {showLogin && (
        <LoginPortal
          initialResetEmail={initialResetEmail}
          onClearInitialResetEmail={() => setInitialResetEmail("")}
          onLoginSuccess={(role) => {
            setUserRole(role);
            if (role === "admin") {
              setPortalLock("admin");
              localStorage.setItem("foodienepal_portal_lock", "admin");
            } else if (role === "customer" || role === "vendor" || role === "rider") {
              setPortalLock("customer");
              localStorage.setItem("foodienepal_portal_lock", "customer");
              if (role === "customer") {
                setCurrentView("home");
              }
            }
            setShowLogin(false);
            triggerLoginGreetingOnce();
          }}
          onCancel={() => setShowLogin(false)}
          onGoogleSuccess={handleGoogleSuccess}
        />
      )}

      {showUserProfile && googleUser && (
        <UserProfileModal
          user={googleUser}
          onClose={() => setShowUserProfile(false)}
          onUpdateUser={(updated) => {
            setGoogleUser(updated);
            setCustomerAddress(updated.address || "Pokhara, Nepal");
            setLoyaltyPoints(updated.foodiePoints || 120);
          }}
          passportSummary={passportSummary}
          onOpenPassport={() => {
            setShowUserProfile(false);
            loadPassport();
            setCurrentView("passport");
          }}
        />
      )}

      {/* ONBOARDING INITIAL ROLE GATEWAYS (ASK 2 QUESTIONS AT STARTUP) */}
      {!portalLock && (
        <OnboardingWizard
          onComplete={handleOnboardingComplete}
          onGoogleSignIn={() => setShowLogin(true)}
          onGuestLogin={handleGuestLogin}
        />
      )}

      {orderPlacedSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-phone-confirm-title"
            className="bg-[#FFF8F0] border-2 border-[#8B1A1A] text-gray-950 p-7 sm:p-8 rounded-3xl max-w-md w-full text-center shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-orange-500 via-[#8B1A1A] to-emerald-500" />

            {/* Required Close (×) Button */}
            <button
              id="btn-close-order-popup"
              type="button"
              onClick={() => {
                setOrderPlacedSuccess(false);
                setCurrentView("tracking");
              }}
              aria-label="Close confirmation message"
              title="Close (×) to continue to navigation & tracking"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white hover:bg-[#8B1A1A] text-[#8B1A1A] hover:text-white border border-[#8B1A1A]/20 shadow-sm flex items-center justify-center transition-all cursor-pointer active:scale-95"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>

            <div className="w-16 h-16 bg-amber-100 text-[#8B1A1A] rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner border border-amber-200 relative">
              <PhoneCall className="w-8 h-8 animate-bounce" />
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white animate-ping" />
            </div>

            <h3
              id="order-phone-confirm-title"
              className="text-xl font-serif italic font-extrabold text-[#8B1A1A] mb-1 pr-4 pl-4"
            >
              Order Placed! Phone Call Coming Soon
            </h3>
            <p className="text-[10px] font-mono text-[#FF6B35] tracking-widest uppercase font-bold mb-4">
              {activeOrder?.id ? `Order ID: ${activeOrder.id}` : "Verification Call Pending"}
            </p>

            <div className="bg-white border border-orange-200 rounded-2xl p-4 mb-4 text-left space-y-2.5 shadow-xxs">
              <p className="text-xs text-gray-800 font-bold leading-relaxed">
                📞 A confirmation phone call will arrive to you soon{googleUser?.phone && googleUser.phone !== "Not Available" ? ` on ${googleUser.phone}` : ""}.
              </p>
              <p className="text-xs text-gray-700 leading-relaxed">
                Only after you confirm on the phone call will your order be confirmed, and then the <span className="font-extrabold text-[#2D6A4F]">live GPS navigation system</span>, delivery OTP, and other tracking details will be shown.
              </p>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3 mb-4 text-[11px] text-gray-700 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Loyalty Points Secured:</span>
                </span>
                <span className="text-emerald-700 font-extrabold">
                  +{Math.floor((activeOrder?.subtotal || 0) / 100) * 10} pts
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-gray-500">
                <span className="flex items-center gap-1.5">
                  <Navigation className="w-3 h-3 text-[#FF6B35]" />
                  <span>Navigation & Tracker:</span>
                </span>
                <span className="font-bold text-[#8B1A1A]">Unlocks after phone confirmation</span>
              </div>
            </div>

            <p className="text-[11px] text-gray-500 font-semibold leading-relaxed">
              This message stays visible until you close it by clicking the <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#8B1A1A]/10 text-[#8B1A1A] font-black align-middle mx-0.5">×</span> sign above.
            </p>
          </div>
        </div>
      )}

      {/* Post-Login Greeting Overlay (plays once per login session) */}
      {showLoginGreeting && (
        <LoginGreetingOverlay
          userName={googleUser?.name}
          onComplete={() => setShowLoginGreeting(false)}
        />
      )}

      {/* Celebratory Stamp Unlock Modal on verified order completion */}
      {userRole === "customer" &&
        !showLoginGreeting &&
        !orderPlacedSuccess &&
        !showLogin &&
        currentView !== "checkout" &&
        passportSummary &&
        passportSummary.passport.animationsEnabled &&
        passportSummary.pendingUnseenStamps.length > 0 && (
          <StampUnlockModal
            unseenStamps={passportSummary.pendingUnseenStamps}
            catalogStamps={passportSummary.stamps}
            voiceEnabled={passportSummary.passport.voiceEnabled}
            onViewPassport={async () => {
              await acknowledgePassportStamps(
                passportSummary.pendingUnseenStamps.map((s) => s.id)
              );
              await loadPassport();
              setCurrentView("passport");
            }}
            onDismiss={async () => {
              await acknowledgePassportStamps(
                passportSummary.pendingUnseenStamps.map((s) => s.id)
              );
              await loadPassport();
            }}
            onDisableAnimations={async () => {
              await updatePassportPreferences({ animationsEnabled: false });
              await acknowledgePassportStamps(
                passportSummary.pendingUnseenStamps.map((s) => s.id)
              );
              await loadPassport();
            }}
          />
        )}

      {/* Dynamic horizontal swipe gesture toaster feedback */}
      {swipeFeedback && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#8B1A1A] text-[#FFF8F0] border border-[#FF6B35]/30 px-6 py-2.5 rounded-full font-mono text-xs font-bold tracking-wider shadow-2xl flex items-center gap-2 animate-bounce pointer-events-none">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
          <span>{swipeFeedback}</span>
        </div>
      )}

      {/* Global Persistent Background Music Player */}
      <BackgroundMusicPlayer />
    </div>
  );
}
