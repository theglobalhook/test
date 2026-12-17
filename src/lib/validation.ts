import { z } from "zod";
import { customTypes, inIndiaToday } from "./model";
export const short = (label: string, max = 100) =>
  z
    .string()
    .trim()
    .min(1, label + " is required.")
    .max(max, label + " is too long.");
export const email = z
  .email("Enter a valid email address.")
  .trim()
  .toLowerCase()
  .max(254);
export const phone = z
  .string()
  .trim()
  .regex(
    /^(?=(?:\D*\d){7,15}\D*$)[+\d\s()-]{7,22}$/,
    "Enter a valid phone number.",
  );
const optionalPhone = z.union([phone, z.literal("")]).default("");
export const key = z.uuid("Refresh this form and try again.");
export const addressSchema = z.object({
  id: z.string().max(80).optional(),
  label: z.enum(["Home", "Work", "Other"]),
  name: short("Recipient name"),
  phone,
  alternate: optionalPhone,
  house: short("House or flat", 180),
  street: short("Street or area", 180),
  landmark: z.string().trim().max(180).default(""),
  city: short("City"),
  state: short("State"),
  pin: z.string().regex(/^[1-9]\d{5}$/, "Enter a six-digit Indian PIN code."),
  country: z.literal("India"),
  isDefault: z.boolean().default(false),
});
export const signup = z.object({
  name: short("Name"),
  email,
  password: z
    .string()
    .min(8, "Use at least eight characters for the password.")
    .max(128),
});
export const signin = z.object({ email, password: z.string().min(1).max(128) });
export const customSchema = z.object({
  name: short("Name"),
  phone,
  occasion: z.string().trim().min(1).max(100),
  description: short("Design description", 2500),
  additionalDetails: z.string().trim().max(2500).default(""),
  requestKey: key,
});
export const supportSchema = z.object({
  name: short("Name"),
  email,
  phone: optionalPhone,
  subject: short("Subject", 140),
  orderId: z.string().trim().max(60).default(""),
  message: short("Message", 3500),
});
export const checkoutSchema = z.object({
  name: short("Name"),
  email,
  address: addressSchema,
  requestKey: key,
  paymentMethod: z.enum(["cod", "partial", "razorpay", "demo"]).optional(),
  buy: z
    .object({ id: short("Product", 120), qty: z.number().int().min(1).max(20) })
    .optional(),
});
