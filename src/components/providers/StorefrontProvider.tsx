"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { AppRole, CartItemLocal, Notification } from "@/types/database";
import { useToast } from "@/components/ui/ToastProvider";

interface StorefrontContextValue {
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  roles: AppRole[];
  isAdmin: boolean;
  isApprovedArtisan: boolean;
  cart: CartItemLocal[];
  cartCount: number;
  cartSubtotal: number;
  wishlistIds: string[];
  notifications: Notification[];
  unreadCount: number;
  loadingAuth: boolean;
  addToCart: (item: Omit<CartItemLocal, "quantity">, qty?: number) => Promise<void>;
  updateCartQty: (productId: string, qty: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshSessionData: () => Promise<void>;
}

const StorefrontContext = createContext<StorefrontContextValue>({
  userId: null,
  userEmail: null,
  userName: null,
  roles: [],
  isAdmin: false,
  isApprovedArtisan: false,
  cart: [],
  cartCount: 0,
  cartSubtotal: 0,
  wishlistIds: [],
  notifications: [],
  unreadCount: 0,
  loadingAuth: true,
  addToCart: async () => {},
  updateCartQty: async () => {},
  removeFromCart: async () => {},
  clearCart: async () => {},
  toggleWishlist: async () => {},
  markNotificationRead: async () => {},
  markAllNotificationsRead: async () => {},
  refreshSessionData: async () => {},
});

const CART_STORAGE_KEY = "hastkala_cart_v1";

function readGuestCart(): CartItemLocal[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items: CartItemLocal[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function StorefrontProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [isApprovedArtisan, setIsApprovedArtisan] = useState(false);
  const [cart, setCart] = useState<CartItemLocal[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const loadAuthenticatedState = useCallback(async (uid: string) => {
    const supabase = createClient();

    // Merge any guest cart items into DB cart on sign-in in a single upsert
    const guestCart = readGuestCart();
    if (guestCart.length > 0) {
      await supabase.from("cart_items").upsert(
        guestCart.map((item) => ({
          user_id: uid,
          product_id: item.productId,
          quantity: Math.min(Math.max(item.quantity, 1), item.stockQuantity || 50),
        })),
        { onConflict: "user_id,product_id" }
      );
      writeGuestCart([]);
    }

    const [profileRes, rolesRes, artisanRes, cartRes, wishRes, notifRes] =
      await Promise.all([
        supabase.from("profiles").select("full_name, email").eq("id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
        supabase
          .from("artisan_profiles")
          .select("application_status")
          .eq("user_id", uid)
          .maybeSingle(),
        supabase
          .from("cart_items")
          .select(
            `
            quantity,
            product:products (
              id, slug, title, title_hi, price_inr, primary_image_url, images, stock_quantity,
              artisan:artisan_profiles (studio_name, slug)
            )
          `
          )
          .eq("user_id", uid),
        supabase.from("wishlists").select("product_id").eq("user_id", uid),
        supabase
          .from("notifications")
          .select("*")
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

    setUserName(profileRes.data?.full_name ?? null);
    if (profileRes.data?.email) setUserEmail(profileRes.data.email);

    const roleList = ((rolesRes.data ?? []) as { role: AppRole }[]).map(
      (r) => r.role
    );
    setRoles(roleList);
    setIsApprovedArtisan(
      roleList.includes("artisan") ||
        artisanRes.data?.application_status === "approved"
    );

    const mappedCart: CartItemLocal[] = [];
    for (const row of (cartRes.data ?? []) as Array<{
      quantity: number;
      product: {
        id: string;
        slug: string;
        title: string;
        title_hi: string | null;
        price_inr: number;
        primary_image_url: string | null;
        images: string[];
        stock_quantity: number;
        artisan: { studio_name: string; slug: string } | null;
      } | null;
    }>) {
      if (!row.product) continue;
      mappedCart.push({
        productId: row.product.id,
        slug: row.product.slug,
        title: row.product.title,
        titleHi: row.product.title_hi,
        priceInr: Number(row.product.price_inr),
        image: row.product.primary_image_url ?? row.product.images?.[0] ?? null,
        artisanName: row.product.artisan?.studio_name ?? "HASTKALA Artisan",
        artisanSlug: row.product.artisan?.slug ?? "",
        stockQuantity: row.product.stock_quantity,
        quantity: row.quantity,
      });
    }
    setCart(mappedCart);
    setWishlistIds(
      ((wishRes.data ?? []) as { product_id: string }[]).map((w) => w.product_id)
    );
    setNotifications((notifRes.data as Notification[]) ?? []);
  }, []);

  const refreshSessionData = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setCart(readGuestCart());
      setLoadingAuth(false);
      return;
    }

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user ?? null;

      if (user) {
        setUserId(user.id);
        setUserEmail(user.email ?? null);
        await loadAuthenticatedState(user.id);
      } else {
        setUserId(null);
        setUserEmail(null);
        setUserName(null);
        setRoles([]);
        setIsApprovedArtisan(false);
        setWishlistIds([]);
        setNotifications([]);
        setCart(readGuestCart());
      }
    } catch {
      setCart(readGuestCart());
    } finally {
      setLoadingAuth(false);
    }
  }, [loadAuthenticatedState]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await refreshSessionData();
      }
    };
    void init();

    if (!isSupabaseConfigured()) {
      return () => {
        active = false;
      };
    }

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event: string, session: { user: { id: string } | null } | null) => {
      if (!active || event === "INITIAL_SESSION") return;
      if (session?.user) {
        void refreshSessionData();
      } else {
        setUserId(null);
        setUserEmail(null);
        setUserName(null);
        setRoles([]);
        setIsApprovedArtisan(false);
        setWishlistIds([]);
        setNotifications([]);
        setCart(readGuestCart());
        setLoadingAuth(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshSessionData]);

  const addToCart = useCallback(
    async (item: Omit<CartItemLocal, "quantity">, qty = 1) => {
      if (item.stockQuantity <= 0) {
        showToast("This handcrafted piece is currently sold out.", "error");
        return;
      }

      const existing = cart.find((c) => c.productId === item.productId);
      const nextQty = Math.min(
        (existing?.quantity ?? 0) + qty,
        item.stockQuantity,
        50
      );

      if (userId && isSupabaseConfigured()) {
        const supabase = createClient();
        const { error } = await supabase.from("cart_items").upsert(
          {
            user_id: userId,
            product_id: item.productId,
            quantity: nextQty,
          },
          { onConflict: "user_id,product_id" }
        );
        if (error) {
          showToast(error.message, "error");
          return;
        }
      }

      const nextCart = existing
        ? cart.map((c) =>
            c.productId === item.productId ? { ...c, quantity: nextQty } : c
          )
        : [...cart, { ...item, quantity: nextQty }];

      setCart(nextCart);
      if (!userId) writeGuestCart(nextCart);
      showToast(`Added "${item.title}" to your craft basket.`, "success");
    },
    [cart, userId, showToast]
  );

  const updateCartQty = useCallback(
    async (productId: string, qty: number) => {
      if (qty <= 0) {
        const nextCart = cart.filter((c) => c.productId !== productId);
        if (userId && isSupabaseConfigured()) {
          const supabase = createClient();
          await supabase
            .from("cart_items")
            .delete()
            .eq("user_id", userId)
            .eq("product_id", productId);
        } else {
          writeGuestCart(nextCart);
        }
        setCart(nextCart);
        return;
      }

      const target = cart.find((c) => c.productId === productId);
      const clamped = Math.min(qty, target?.stockQuantity ?? 50, 50);

      if (userId && isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase
          .from("cart_items")
          .update({ quantity: clamped })
          .eq("user_id", userId)
          .eq("product_id", productId);
      }

      const nextCart = cart.map((c) =>
        c.productId === productId ? { ...c, quantity: clamped } : c
      );
      setCart(nextCart);
      if (!userId) writeGuestCart(nextCart);
    },
    [cart, userId]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      await updateCartQty(productId, 0);
    },
    [updateCartQty]
  );

  const clearCart = useCallback(async () => {
    if (userId && isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.from("cart_items").delete().eq("user_id", userId);
    }
    writeGuestCart([]);
    setCart([]);
  }, [userId]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!userId || !isSupabaseConfigured()) {
        showToast("Please sign in to save crafts to your wishlist.", "info");
        return;
      }
      const supabase = createClient();
      const exists = wishlistIds.includes(productId);
      if (exists) {
        const { error } = await supabase
          .from("wishlists")
          .delete()
          .eq("user_id", userId)
          .eq("product_id", productId);
        if (error) {
          showToast(error.message, "error");
          return;
        }
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        showToast("Removed from wishlist.", "info");
      } else {
        const { error } = await supabase
          .from("wishlists")
          .insert({ user_id: userId, product_id: productId });
        if (error) {
          showToast(error.message, "error");
          return;
        }
        setWishlistIds((prev) => [...prev, productId]);
        showToast("Saved to your wishlist.", "success");
      }
    },
    [userId, wishlistIds, showToast]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!userId || !isSupabaseConfigured()) return;
      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", id)
        .eq("user_id", userId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    },
    [userId]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!userId || !isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }, [userId]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.priceInr * item.quantity, 0),
    [cart]
  );
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  return (
    <StorefrontContext.Provider
      value={{
        userId,
        userEmail,
        userName,
        roles,
        isAdmin: roles.includes("admin"),
        isApprovedArtisan,
        cart,
        cartCount,
        cartSubtotal,
        wishlistIds,
        notifications,
        unreadCount,
        loadingAuth,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        markNotificationRead,
        markAllNotificationsRead,
        refreshSessionData,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  return useContext(StorefrontContext);
}
