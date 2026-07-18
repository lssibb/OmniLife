import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import type * as schema from './schema';

// The DB handle injected into the repository (dependency injection, ADR-006).
// Currently typed to the better-sqlite3 driver used in tests; the app's
// expo-sqlite wiring (a later slice) produces a compatible synchronous handle.
export type Db = BetterSQLite3Database<typeof schema>;
