"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import * as remote from "./live";
import type { LiveUser } from "./live";
import * as seed from "./mock-data";
import { isLive, supabase } from "./supabase";
import type {
  AccessTier,
  ApplicationStatus,
  Claim,
  FilterApplication,
  FilterPackage,
  Membership,
  Offer,
  OfferStatus,
  Role,
  Supplier,
  SupplierStatus,
} from "./types";
import { uid } from "./utils";

// Two modes share this store. Demo mode (no Supabase variables) keeps
// everything in the browser. Live mode loads from Supabase and sends each
// action to a query or RPC (claim_offer, set_application_status, import_codes...).

const STORAGE_KEY = "alarco-club-mvp-v1";
export const DEMO_SUPPLIER_ID = "s-aroma";

interface State {
  role: Role;
  offers: Offer[];
  suppliers: Supplier[];
  packages: FilterPackage[];
  applications: FilterApplication[];
  claims: Claim[];
  favorites: string[];
  pendingSupplierId: string | null; // set after self-registration
}

const initialState: State = {
  role: "guest",
  offers: seed.offers,
  suppliers: seed.suppliers,
  packages: seed.packages,
  applications: seed.applications,
  claims: seed.seedClaims,
  favorites: seed.seedFavorites,
  pendingSupplierId: null,
};

export type ClaimResult =
  | { ok: true; claim: Claim }
  | { ok: false; reason: "locked" | "limit" | "out_of_codes" | "unavailable" };

interface Store extends State {
  hydrated: boolean;
  /** True when the app talks to Supabase instead of the in-browser demo data. */
  live: boolean;
  /** The signed-in person in live mode. Always null in the demo. */
  user: LiveUser | null;
  /** The supplier the current person manages. */
  mySupplierId: string | null;
  signOut: () => Promise<void>;
  reload: () => Promise<void>;
  tier: AccessTier | null;
  membership: Membership | null;
  canAccess: (offer: Offer) => boolean;
  setRole: (role: Role) => void;
  resetDemo: () => void;
  toggleFavorite: (offerId: string) => void;
  trackView: (offerId: string) => void;
  trackClick: (offerId: string) => void;
  claimOffer: (offerId: string) => Promise<ClaimResult>;
  markRedeemed: (claimId: string) => void;
  submitApplication: (
    input: Omit<FilterApplication, "id" | "status" | "createdAt" | "isDemoUser">,
  ) => Promise<FilterApplication>;
  setApplicationStatus: (id: string, status: ApplicationStatus) => void;
  savePackage: (pkg: FilterPackage) => void;
  saveOffer: (offer: Offer) => void;
  setOfferStatus: (id: string, status: OfferStatus, reason?: string) => void;
  toggleOfferFeatured: (id: string) => void;
  importCodes: (
    offerId: string,
    codes: string[],
  ) => Promise<{ inserted: number; duplicates: number }>;
  setSupplierStatus: (id: string, status: SupplierStatus) => void;
  toggleSupplierFeatured: (id: string) => void;
  saveSupplier: (supplier: Supplier) => void;
  registerSupplier: (supplier: Supplier) => void;
}

const StoreContext = createContext<Store | null>(null);

const day = 86_400_000;

function demoMembership(role: Role, packages: FilterPackage[]): Membership | null {
  if (role !== "starter" && role !== "vip") return null;
  const pkg =
    packages.find((p) => p.slug === (role === "vip" ? "vip-pass" : "starter-pass")) ??
    packages.find((p) => p.unlocksTier === role);
  const accessDays = pkg?.accessDays ?? (role === "vip" ? 180 : 30);
  const elapsed = role === "vip" ? 40 : 12;
  const start = Date.now() - elapsed * day;
  return {
    tier: role,
    packageId: pkg?.id ?? "",
    startsAt: new Date(start).toISOString(),
    endsAt: new Date(start + accessDays * day).toISOString(),
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [hydrated, setHydrated] = useState(false);

  // Live mode state that does not exist in the demo
  const [liveUser, setLiveUser] = useState<LiveUser | null>(null);
  const [liveMembership, setLiveMembership] = useState<Membership | null>(null);
  const [liveSupplierId, setLiveSupplierId] = useState<string | null>(null);
  const authUser = useRef<User | null>(null);

  const reload = useCallback(async () => {
    if (!isLive) return;
    try {
      const snap = await remote.loadSnapshot(authUser.current);
      setLiveUser(snap.user);
      setLiveMembership(snap.membership);
      setLiveSupplierId(snap.mySupplierId);
      setState((s) => ({
        ...s,
        role: snap.role,
        offers: snap.offers,
        suppliers: snap.suppliers,
        packages: snap.packages,
        applications: snap.applications,
        claims: snap.claims,
        favorites: snap.favorites,
        pendingSupplierId: snap.mySupplierId,
      }));
    } catch (error) {
      console.error("Could not load data from Supabase", error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isLive) return;
    let lastUserId: string | null | undefined;
    const { data } = supabase().auth.onAuthStateChange((_event, session) => {
      const id = session?.user?.id ?? null;
      authUser.current = session?.user ?? null;
      if (id === lastUserId) return; // token refreshes do not change what we show
      lastUserId = id;
      // Defer: Supabase calls must not run inside the auth callback itself
      setTimeout(() => void reload(), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [reload]);

  useEffect(() => {
    if (isLive) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setState({ ...initialState, ...(JSON.parse(raw) as Partial<State>) });
    } catch {
      // Corrupt storage: fall back to seed data
    }
    setHydrated(true);
  }, []);

  // Keep tabs in sync: the outbound redirect page opens in a new tab
  useEffect(() => {
    if (isLive) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        setState({ ...initialState, ...(JSON.parse(e.newValue) as Partial<State>) });
      } catch {
        // Ignore malformed updates from other tabs
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated || isLive) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or blocked: the demo still works for this session
    }
  }, [state, hydrated]);

  const tier: AccessTier | null =
    state.role === "vip" || state.role === "admin"
      ? "vip"
      : state.role === "starter"
        ? "starter"
        : null;

  const demoMember = useMemo(
    () => demoMembership(state.role, state.packages),
    [state.role, state.packages],
  );
  const membership = isLive ? liveMembership : demoMember;

  const canAccess = useCallback(
    (offer: Offer) => tier === "vip" || (tier === "starter" && offer.minTier === "starter"),
    [tier],
  );

  const patchOffer = (id: string, fn: (o: Offer) => Offer) =>
    setState((s) => ({ ...s, offers: s.offers.map((o) => (o.id === id ? fn(o) : o)) }));

  const claimLocally = (offerId: string): ClaimResult => {
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer || offer.status !== "approved") return { ok: false, reason: "unavailable" };
    if (state.role !== "starter" && state.role !== "vip") return { ok: false, reason: "locked" };
    if (!canAccess(offer)) return { ok: false, reason: "locked" };

    const mine = state.claims.filter((c) => c.offerId === offerId);
    if (mine.length >= offer.perMemberLimit) return { ok: false, reason: "limit" };

    let code: string | undefined;
    let remaining = offer.pool;
    if (offer.codeMode === "unique_pool") {
      if (offer.pool.length === 0) return { ok: false, reason: "out_of_codes" };
      [code, ...remaining] = offer.pool;
    } else if (offer.codeMode === "shared") {
      code = offer.sharedCode;
    }

    const claim: Claim = {
      id: uid("cl"),
      offerId,
      code,
      status: "active",
      estSavingsCents: offer.estSavingsCents,
      claimedAt: new Date().toISOString(),
      expiresAt: offer.endsAt,
    };

    setState((s) => ({
      ...s,
      claims: [claim, ...s.claims],
      offers: s.offers.map((o) =>
        o.id === offerId
          ? { ...o, pool: remaining, stats: { ...o.stats, claims: o.stats.claims + 1 } }
          : o,
      ),
    }));
    return { ok: true, claim };
  };

  const demo: Store = {
    ...state,
    hydrated,
    live: false,
    user: null,
    mySupplierId: DEMO_SUPPLIER_ID,
    signOut: async () => setState((s) => ({ ...s, role: "guest" })),
    reload: async () => {},
    tier,
    membership,
    canAccess,

    setRole: (role) => setState((s) => ({ ...s, role })),

    resetDemo: () => setState({ ...initialState, role: state.role }),

    toggleFavorite: (offerId) =>
      setState((s) => ({
        ...s,
        favorites: s.favorites.includes(offerId)
          ? s.favorites.filter((id) => id !== offerId)
          : [...s.favorites, offerId],
      })),

    trackView: (offerId) =>
      patchOffer(offerId, (o) => ({ ...o, stats: { ...o.stats, views: o.stats.views + 1 } })),

    trackClick: (offerId) =>
      patchOffer(offerId, (o) => ({ ...o, stats: { ...o.stats, clicks: o.stats.clicks + 1 } })),

    claimOffer: async (offerId) => claimLocally(offerId),

    markRedeemed: (claimId) =>
      setState((s) => ({
        ...s,
        claims: s.claims.map((c) =>
          c.id === claimId
            ? { ...c, status: "redeemed", redeemedAt: new Date().toISOString() }
            : c,
        ),
      })),

    submitApplication: async (input) => {
      const application: FilterApplication = {
        ...input,
        id: uid("a"),
        status: "new",
        isDemoUser: true,
        createdAt: new Date().toISOString(),
      };
      setState((s) => ({ ...s, applications: [application, ...s.applications] }));
      return application;
    },

    setApplicationStatus: (id, status) =>
      setState((s) => {
        return {
          ...s,
          applications: s.applications.map((a) =>
            a.id === id
              ? {
                  ...a,
                  status,
                  scheduledAt:
                    status === "scheduled"
                      ? (a.scheduledAt ?? new Date(Date.now() + 2 * day).toISOString())
                      : a.scheduledAt,
                  installedAt: status === "installed" ? new Date().toISOString() : a.installedAt,
                  paymentMethod:
                    status === "installed"
                      ? (a.paymentMethod ?? (a.priceCents === 0 ? "free" : "card_on_site"))
                      : a.paymentMethod,
                }
              : a,
          ),
        };
      }),

    savePackage: (pkg) =>
      setState((s) => ({
        ...s,
        packages: s.packages.some((p) => p.id === pkg.id)
          ? s.packages.map((p) => (p.id === pkg.id ? pkg : p))
          : [...s.packages, pkg],
      })),

    saveOffer: (offer) =>
      setState((s) => ({
        ...s,
        offers: s.offers.some((o) => o.id === offer.id)
          ? s.offers.map((o) => (o.id === offer.id ? offer : o))
          : [offer, ...s.offers],
      })),

    setOfferStatus: (id, status, reason) =>
      patchOffer(id, (o) => ({ ...o, status, rejectionReason: reason })),

    toggleOfferFeatured: (id) => patchOffer(id, (o) => ({ ...o, isFeatured: !o.isFeatured })),

    importCodes: async (offerId, codes) => {
      const offer = state.offers.find((o) => o.id === offerId);
      if (!offer) return { inserted: 0, duplicates: 0 };
      const existing = new Set(offer.pool);
      const fresh: string[] = [];
      let duplicates = 0;
      for (const raw of codes) {
        const code = raw.trim();
        if (!code) continue;
        if (existing.has(code)) duplicates += 1;
        else {
          existing.add(code);
          fresh.push(code);
        }
      }
      patchOffer(offerId, (o) => ({ ...o, pool: [...o.pool, ...fresh] }));
      return { inserted: fresh.length, duplicates };
    },

    setSupplierStatus: (id, status) =>
      setState((s) => ({
        ...s,
        suppliers: s.suppliers.map((x) => (x.id === id ? { ...x, status } : x)),
      })),

    toggleSupplierFeatured: (id) =>
      setState((s) => ({
        ...s,
        suppliers: s.suppliers.map((x) => (x.id === id ? { ...x, isFeatured: !x.isFeatured } : x)),
      })),

    saveSupplier: (supplier) =>
      setState((s) => ({
        ...s,
        suppliers: s.suppliers.map((x) => (x.id === supplier.id ? supplier : x)),
      })),

    registerSupplier: (supplier) =>
      setState((s) => ({
        ...s,
        suppliers: [...s.suppliers, supplier],
        pendingSupplierId: supplier.id,
      })),
  };

  // Live mode: show the change at once, send it to Supabase, then resync.
  const run = (work: Promise<unknown>) => {
    void work.catch((error) => console.error("Supabase action failed", error)).finally(reload);
  };
  const isAdmin = state.role === "admin";

  const live: Store = {
    ...demo,
    live: true,
    user: liveUser,
    mySupplierId: liveSupplierId,
    reload,
    signOut: async () => {
      await supabase().auth.signOut();
    },
    setRole: () => {},
    resetDemo: () => {},

    toggleFavorite: (offerId) => {
      if (!liveUser) return;
      const on = !state.favorites.includes(offerId);
      demo.toggleFavorite(offerId);
      run(remote.toggleFavorite(liveUser.id, offerId, on));
    },
    trackView: (offerId) => void remote.trackView(offerId).catch(() => {}),
    trackClick: () => {}, // recorded by claim_redirect() on the server

    claimOffer: async (offerId) => {
      const result = await remote.claimOffer(offerId);
      if (typeof result === "string") return { ok: false, reason: result };
      setState((s) => ({ ...s, claims: [result, ...s.claims] }));
      return { ok: true, claim: result };
    },
    markRedeemed: (claimId) => {
      demo.markRedeemed(claimId);
      run(remote.markRedeemed(claimId));
    },
    submitApplication: async (input) => {
      const application = await remote.submitApplication(input, document.documentElement.lang || "el");
      setState((s) => ({ ...s, applications: [application, ...s.applications] }));
      return application;
    },
    setApplicationStatus: (id, status) => {
      demo.setApplicationStatus(id, status);
      run(remote.setApplicationStatus(id, status));
    },
    savePackage: (pkg) => {
      demo.savePackage(pkg);
      run(remote.savePackage(pkg));
    },
    saveOffer: (offer) => {
      demo.saveOffer(offer);
      run(remote.saveOffer(offer, isAdmin));
    },
    setOfferStatus: (id, status, reason) => {
      demo.setOfferStatus(id, status, reason);
      run(remote.setOfferStatus(id, status, reason, isAdmin));
    },
    toggleOfferFeatured: (id) => {
      const offer = state.offers.find((o) => o.id === id);
      if (!offer) return;
      demo.toggleOfferFeatured(id);
      run(remote.setOfferFeatured(id, !offer.isFeatured));
    },
    importCodes: async (offerId, codes) => {
      const result = await remote.importCodes(offerId, codes);
      await reload();
      return result;
    },
    setSupplierStatus: (id, status) => {
      demo.setSupplierStatus(id, status);
      run(remote.setSupplierStatus(id, status));
    },
    toggleSupplierFeatured: (id) => {
      const supplier = state.suppliers.find((x) => x.id === id);
      if (!supplier) return;
      demo.toggleSupplierFeatured(id);
      run(remote.setSupplierFeatured(id, !supplier.isFeatured));
    },
    saveSupplier: (supplier) => {
      demo.saveSupplier(supplier);
      run(remote.saveSupplier(supplier));
    },
    registerSupplier: (supplier) => run(remote.registerSupplier(supplier)),
  };

  return (
    <StoreContext.Provider value={isLive ? live : demo}>{children}</StoreContext.Provider>
  );
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/** Offers a visitor can browse: approved, from an approved supplier. */
export function usePublicOffers(): Offer[] {
  const { offers, suppliers } = useStore();
  return useMemo(() => {
    const approved = new Set(suppliers.filter((s) => s.status === "approved").map((s) => s.id));
    return offers.filter((o) => o.status === "approved" && approved.has(o.supplierId));
  }, [offers, suppliers]);
}
