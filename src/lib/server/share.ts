import { randomBytes } from "node:crypto";

/** 128 random bits, 22 URL-safe characters: too many possibilities to guess. */
export const newShareToken = () => randomBytes(16).toString("base64url");
