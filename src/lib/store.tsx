"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import * as seed from "./mock-data";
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

// The MVP keeps everything in the browser. In Step 3 each action below maps
// to a Supabase query or RPC (claim_offer, mark_installed, import_codes...).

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
  tier: AccessTier | null;
  membership: Membership | null;
  canAccess: (offer: Offer) => boolean;
  setRole: (role: Role) => void;
  resetDemo: () => void;
  toggleFavorite: (offerId: string) => void;
  trackView: (offerId: string) => void;
  trackClick: (offerId: string) => void;
  claimOffer: (offerId: string) => ClaimResult;
  markRedeemed: (claimId: string) => void;
  submitApplication: (
    input: Omit<FilterApplication, "id" | "status" | "createdAt" | "isDemoUser">,
  ) => FilterApplication;
  setApplicationStatus: (id: string, status: ApplicationStatus) => void;
  savePackage: (pkg: FilterPackage) => void;
  saveOffer: (offer: Offer) => void;
  setOfferStatus: (id: string, status: OfferStatus, reason?: string) => void;
  toggleOfferFeatured: (id: string) => void;
  importCodes: (offerId: string, codes: string[]) => { inserted: number; duplicates: number };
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

  useEffect(() => {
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
    if (!hydrated) return;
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

  const membership = useMemo(
    () => demoMembership(state.role, state.packages),
    [state.role, state.packages],
  );

  const canAccess = useCallback(
    (offer: Offer) => tier === "vip" || (tier === "starter" && offer.minTier === "starter"),
    [tier],
  );

  const patchOffer = (id: string, fn: (o: Offer) => Offer) =>
    setState((s) => ({ ...s, offers: s.offers.map((o) => (o.id === id ? fn(o) : o)) }));

  const store: Store = {
    ...state,
    hydrated,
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

    claimOffer: (offerId) => {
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
    },

    markRedeemed: (claimId) =>
      setState((s) => ({
        ...s,
        claims: s.claims.map((c) =>
          c.id === claimId
            ? { ...c, status: "redeemed", redeemedAt: new Date().toISOString() }
            : c,
        ),
      })),

    submitApplication: (input) => {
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

    importCodes: (offerId, codes) => {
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

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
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
