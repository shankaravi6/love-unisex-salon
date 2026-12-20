import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { getDb, out, type UserDoc } from "@/lib/server/db";
import { handle, requireUser } from "@/lib/server/http";

const safeUser = (u: UserDoc) => ({ id: u._id, userId: u.userId, name: u.name, role: u.role, branchId: u.branchId });

/** Everything the signed-in user is allowed to see. Staff: own branch only, no expenses or other users. */
export const GET = handle(async () => {
  const me = await requireUser();
  const db = await getDb();
  const admin = me.role === "admin";
  const mine = admin ? {} : { branchId: me.branchId ?? "" };

  const [users, branches, services, bills, expenses, settings] = await Promise.all([
    admin ? db.users.find().sort({ name: 1 }).toArray() : [me],
    db.branches.find(admin ? {} : { _id: me.branchId ?? "" }).sort({ name: 1 }).toArray(),
    db.services.find().toArray(),
    db.bills.find(mine).sort({ date: -1 }).toArray(),
    admin ? db.expenses.find().sort({ date: -1 }).toArray() : [],
    db.settings.findOne({ _id: "app" }, { projection: { _id: 0 } }),
  ]);

  return {
    currentUserId: me._id,
    users: users.map(safeUser),
    branches: branches.map(out),
    services: services.map(out),
    bills: bills.map(out),
    expenses: expenses.map(out),
    settings: settings ?? DEFAULT_SETTINGS,
  };
});
