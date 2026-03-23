import type { User } from "@workspace/db/schema";

declare global {
  namespace Express {
    interface User extends import("@workspace/db/schema").User {}
  }
}

export {};
