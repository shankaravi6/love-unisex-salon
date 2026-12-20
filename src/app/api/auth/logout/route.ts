import { destroySession, handle } from "@/lib/server/http";

export const POST = handle(async () => {
  await destroySession();
});
