import { GSTIN_PATTERN } from "../types";
import { HttpError, text } from "./http";

export function branchFields(data: Record<string, unknown>) {
  const code = text(data.code, "Branch code").toUpperCase();
  if (!/^[A-Z0-9]{2,5}$/.test(code)) throw new HttpError(400, "Code must be 2-5 letters or numbers");
  const phone = text(data.phone, "Phone", { required: false, max: 12 });
  if (phone && !/^\d{10,12}$/.test(phone)) throw new HttpError(400, "Enter a 10 to 12 digit phone number");
  const gstin = text(data.gstin, "GSTIN", { required: false, max: 15 }).toUpperCase();
  if (gstin && !GSTIN_PATTERN.test(gstin)) throw new HttpError(400, "Enter a valid 15 character GSTIN");
  return {
    name: text(data.name, "Branch name", { max: 80 }),
    code,
    address: text(data.address, "Address", { required: false, max: 300 }),
    phone,
    gstin,
  };
}
