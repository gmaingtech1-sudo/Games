// Prints a fresh access code and encryption key to paste into your host's
// environment variables (APP_ACCESS_CODE and TOKEN_ENCRYPTION_KEY).
import crypto from "node:crypto";
import { generateAccessCode } from "../src/config.js";

console.log(`APP_ACCESS_CODE=${generateAccessCode()}`);
console.log(`TOKEN_ENCRYPTION_KEY=${crypto.randomBytes(32).toString("base64")}`);
