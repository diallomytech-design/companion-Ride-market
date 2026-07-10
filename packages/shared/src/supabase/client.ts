import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing Supabase environment variables: EXPO_PUBLIC_SUPABASE_URL and/or EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

interface AuthStorageAdapter {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
}

let authStorage: AuthStorageAdapter | undefined;
let client: SupabaseClient | null = null;

// Security audit findings MOB-01/MOB-02: this client used to be constructed
// with no `auth.storage` option at all. React Native has no `localStorage`,
// so supabase-js silently fell back to in-memory-only session storage, and
// each app hand-rolled its own ad-hoc SecureStore session persistence
// instead — inconsistently (the passenger app's restore order could log out
// a still-valid session on cold start), and with no listener syncing
// auto-refreshed/rotated tokens back to SecureStore, so a stored refresh
// token could go stale and force an unexpected logout.
//
// React Native apps call this once, at module scope in their root entry
// file, with a real expo-secure-store-backed adapter — see
// apps/driver/app/index.tsx and apps/passenger/src/App.tsx. Contexts that
// never call this (the admin web app, which authenticates via its own
// cookie-based @supabase/ssr client and never reads/writes a session through
// this client) get supabase-js's default behavior, identical to before this
// change.
//
// Deliberately does NOT assume it runs before anything else touches
// `supabase` — with Metro/React Native's module graph, some transitively
// imported module can incidentally trigger the Proxy below before the app's
// own entry file gets a chance to call this (this broke app startup once
// already when this function threw in that case). Instead, if a client was
// already built without the real storage adapter, it's discarded so the
// next access rebuilds one with it — safe because this all happens
// synchronously during module load, before any real auth call could be
// in flight on the stale client.
export function configureAuthStorage(storage: AuthStorageAdapter) {
  authStorage = storage;
  client = null;
}

// supabase-js constructs its client with `new URL(...); url.protocol = ...`.
// React Native's built-in global `URL` is a stub whose `protocol` setter throws
// "URL.protocol is not implemented", and in the passenger app RN's core re-installs
// that stub (via Object.defineProperty) after any entry-file polyfill runs, so the
// standard `react-native-url-polyfill/auto` import can be silently clobbered by the
// time the client is built. Guarantee a working WHATWG URL here — the one place that
// runs immediately before `new URL`. The stub check short-circuits on web/Node (where
// the native URL already works), so the admin/SSR build never loads the RN-only impl.
// React Native (Hermes) only. On web/Node the native `URL` is fine and this is a
// no-op (guarded by the RN/Hermes check), so the admin/SSR build is unaffected.
// Guarantees the browser globals supabase-js needs (`URL`, `fetch`, `Headers`)
// exist and work, right before the client is built. Called from getClient() on
// every construction (idempotent + cheap) so it self-heals if a global gets
// wiped between calls. This file is only ever bundled into the React Native apps
// (the admin web app has its own supabase client and never imports
// @companion/shared), and every branch below is a no-op on a healthy web/Node
// global anyway.
function ensureWorkingUrlGlobal(): void {
  const g = globalThis as any;
  try {
    // 1) URL: RN's built-in `URL` is a stub whose `.protocol` setter throws
    //    ("URL.protocol is not implemented"), and RN's core keeps re-installing
    //    that stub via Object.defineProperty even after the entry-file polyfill
    //    runs — including *between* a "works" probe here and the actual `new URL`
    //    inside createClient. So pick a URL implementation that works (the current
    //    global if it's already good, otherwise react-native-url-polyfill's WHATWG
    //    URL) and lock it in as a NON-CONFIGURABLE global: RN's
    //    polyfillObjectProperty bails out (just warns) when its target is
    //    non-configurable, which permanently defeats the revert. URL isn't used by
    //    RN's networking, so locking it is safe. Leave `URLSearchParams` alone.
    let goodURL = g.URL;
    let urlWorks = false;
    try {
      const probe = new goodURL('http://a.com');
      probe.protocol = 'ws:';
      urlWorks = true;
    } catch {
      urlWorks = false;
    }
    if (!urlWorks) {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      goodURL = require('react-native-url-polyfill').URL;
    }
    const urlDesc = Object.getOwnPropertyDescriptor(globalThis, 'URL');
    if (goodURL && (!urlDesc || urlDesc.configurable)) {
      Object.defineProperty(globalThis, 'URL', {
        value: goodURL,
        configurable: false,
        writable: false,
        enumerable: true,
      });
    }

    // 2) Headers: supabase's PostgrestClient does `new Headers(...)` from the
    //    GLOBAL Headers, which in the passenger app is `undefined` at
    //    client-construction time (would crash "Cannot read property 'prototype'
    //    of undefined"). Cause: whatwg-fetch's installer is all-or-nothing
    //    (`if (!g.fetch) { install fetch/Headers/Request/Response }`), and this
    //    app's module-init order (Stripe in the graph) leaves `g.fetch` truthy
    //    when it runs, so `Headers` never gets installed. Provide it from
    //    whatwg-fetch's named export. NOTE: we deliberately DO NOT set global
    //    `fetch` here — see getSupabaseFetch()/getClient() below for why.
    if (typeof g.Headers === 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const wf = require('whatwg-fetch');
      if (wf.Headers) g.Headers = wf.Headers;
    }
  } catch {
    // Best-effort: never let a polyfill hiccup prevent client construction.
  }
}

// A working `fetch` for supabase, WITHOUT touching the global `fetch`. Passenger's
// global `fetch` is `undefined` (same whatwg-fetch all-or-nothing skip as Headers
// above). We must NOT set `global.fetch = wf.fetch`: doing so re-enables RN's
// dev-mode LogBox error symbolication (which POSTs to Metro's `/symbolicate`), and
// combined with the benign startup "No callback found" logs it feedback-loops into
// a runaway callback storm that jams the bridge. Leaving `global.fetch` undefined
// keeps LogBox symbolication a fast, bounded no-op, while supabase gets a real
// fetch injected via its own `global.fetch` option.
function getSupabaseFetch(): typeof fetch | undefined {
  const g = globalThis as any;
  if (typeof g.fetch === 'function') return g.fetch.bind(g);
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require('whatwg-fetch').fetch;
  } catch {
    return undefined;
  }
}

function getClient(): SupabaseClient {
  if (!client) {
    ensureWorkingUrlGlobal();
    const supabaseFetch = getSupabaseFetch();
    client = createClient(supabaseUrl, supabaseAnonKey, {
      // Inject a real fetch here rather than relying on (or setting) global fetch.
      global: supabaseFetch ? { fetch: supabaseFetch } : undefined,
      auth: authStorage
        ? {
            storage: authStorage,
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false,
          }
        : undefined,
    });
  }
  return client;
}

// A lazily-initialized client behind a Proxy so every existing call site
// (`import { supabase } from '@companion/shared'` then `supabase.auth...`,
// `supabase.from(...)`, etc.) keeps working unchanged, while construction is
// deferred until first use — giving configureAuthStorage() a chance to run
// first.
export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    // Forward the REAL client (not the Proxy) as the receiver so accessors and
    // methods run with `this` = the client. Forwarding the Proxy as receiver
    // re-enters this trap for every internal property access, an accessor
    // re-entrancy footgun on supabase's hot auth path.
    const c = getClient();
    const value = Reflect.get(c, prop, c);
    return typeof value === 'function' ? value.bind(c) : value;
  },
});

export default supabase;
