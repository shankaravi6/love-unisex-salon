import { MongoClient, type Db } from "mongodb";
import { DEFAULT_SETTINGS } from "../defaults";
import type { Bill, Branch, Expense, Role, Service, Settings } from "../types";
import { hashPassword } from "./password";
import { newShareToken } from "./share";

/** Documents use our own string ids as _id. */
type Doc<T extends { id: string }> = Omit<T, "id"> & { _id: string };

export type UserDoc = {
  _id: string;
  userId: string;
  userIdLower: string;
  passwordHash: string;
  name: string;
  role: Role;
  branchId: string | null;
};
export type SessionDoc = { _id: string; userId: string; expiresAt: Date };
export type BranchDoc = Doc<Branch>;
export type ServiceDoc = Doc<Service>;
export type BillDoc = Doc<Bill>;
export type ExpenseDoc = Doc<Expense>;

const DB_NAME = process.env.MONGO_DB ?? "love_unisex_salon";

// kept on globalThis so dev hot-reloads reuse one connection
const cache = globalThis as unknown as { salonDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.MONGO_URL;
  if (!url) throw new Error("MONGO_URL is missing in .env");
  const client = await new MongoClient(url, { serverSelectionTimeoutMS: 10000 }).connect();
  const db = client.db(DB_NAME);
  await setup(db);
  return db;
}

/** Indexes, default settings and the first admin account. Safe to run repeatedly. */
async function setup(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ userIdLower: 1 }, { unique: true }),
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("branches").createIndex({ code: 1 }, { unique: true }),
    db.collection("bills").createIndex({ branchId: 1, invoiceNo: 1 }, { unique: true }),
    db.collection("bills").createIndex({ branchId: 1, date: -1 }),
    db.collection("expenses").createIndex({ branchId: 1, date: -1 }),
    db.collection("bills").createIndex({ shareToken: 1 }, { unique: true, sparse: true }),
  ]);
  await db
    .collection<Settings & { _id: string }>("settings")
    .updateOne({ _id: "app" }, { $setOnInsert: DEFAULT_SETTINGS }, { upsert: true });

  // bills made before public links existed get a token too
  const bills = db.collection<BillDoc>("bills");
  for (const b of await bills.find({ shareToken: { $exists: false } }, { projection: { _id: 1 } }).toArray()) {
    await bills.updateOne({ _id: b._id, shareToken: { $exists: false } }, { $set: { shareToken: newShareToken() } });
  }

  // invoice counters used to be per branch only; move each one under the branch's current code,
  // so numbers of deleted bills are not issued again
  const counters = db.collection<{ _id: string; seq: number }>("counters");
  for (const old of await counters.find({ _id: { $regex: "^invoice:[^:]+$" } }).toArray()) {
    const branchId = old._id.slice("invoice:".length);
    const branch = await db.collection<BranchDoc>("branches").findOne({ _id: branchId });
    if (branch) await counters.updateOne({ _id: `${old._id}:${branch.code}` }, { $max: { seq: old.seq } }, { upsert: true });
    await counters.deleteOne({ _id: old._id });
  }

  const users = db.collection<UserDoc>("users");
  if ((await users.countDocuments()) === 0) {
    await users.updateOne(
      { userIdLower: "admin" },
      {
        $setOnInsert: {
          _id: "u-admin",
          userId: "admin",
          passwordHash: await hashPassword(process.env.ADMIN_PASSWORD ?? "love$001"),
          name: "Owner",
          role: "admin",
          branchId: null,
        },
      },
      { upsert: true },
    );
  }
}

export async function getDb() {
  cache.salonDb ??= connect().catch((e) => {
    cache.salonDb = undefined; // retry on the next request
    throw e;
  });
  const db = await cache.salonDb;
  return {
    users: db.collection<UserDoc>("users"),
    sessions: db.collection<SessionDoc>("sessions"),
    branches: db.collection<BranchDoc>("branches"),
    services: db.collection<ServiceDoc>("services"),
    bills: db.collection<BillDoc>("bills"),
    expenses: db.collection<ExpenseDoc>("expenses"),
    settings: db.collection<Settings & { _id: string }>("settings"),
    counters: db.collection<{ _id: string; seq: number }>("counters"),
  };
}

/** Mongo document -> app object */
export const out = <T extends { _id: string }>({ _id, ...rest }: T) => ({ id: _id, ...rest });
