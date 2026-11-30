import { z } from "zod";

export const variantInputSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Укажите объём или вес").max(40),
  sizeValue: z.string().trim().min(1).max(30),
  priceRub: z.number().int().min(0, "Цена не может быть отрицательной").max(50000),
  isDefault: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
});

export const productInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(90)
    .regex(/^[a-z0-9-]+$/, "Slug может содержать только латиницу, цифры и дефис"),
  categoryId: z.string().min(1, "Выберите категорию"),
  name: z.string().trim().min(2, "Название слишком короткое").max(90),
  shortDescription: z.string().trim().min(4).max(180),
  fullDescription: z.string().trim().min(8).max(1200),
  ingredients: z.string().trim().min(3).max(500),
  allergens: z
    .string()
    .trim()
    .max(240)
    .nullable()
    .optional(),
  imageUrl: z.string().trim().min(1, "Выберите фотографию"),
  imageFocusX: z.number().min(0).max(100).default(50),
  imageFocusY: z.number().min(0).max(100).default(50),
  basePriceRub: z.number().int().min(0).max(50000),
  defaultUnitLabel: z.string().trim().min(1).max(40).default("220 мл"),
  isAvailable: z.boolean().default(true),
  isArchived: z.boolean().default(false),
  isNew: z.boolean().default(false),
  isHit: z.boolean().default(false),
  isSeasonal: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
  variants: z.array(variantInputSchema).min(1, "Нужен хотя бы один вариант объёма"),
});

export const categoryInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(260).default(""),
  imageUrl: z.string().trim().max(300).default(""),
  displayOrder: z.number().int().min(0).default(0),
  isVisible: z.boolean().default(true),
});

export const promotionInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(2)
      .max(80)
      .regex(/^[a-z0-9-]+$/),
    title: z.string().trim().min(2).max(100),
    subtitle: z.string().trim().max(160).default(""),
    description: z.string().trim().max(600).default(""),
    coverImageUrl: z.string().trim().max(300).default(""),
    accentTone: z.enum(["espresso", "mocha", "sand", "noir"]).default("espresso"),
    startsAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Неверная дата начала"),
    endsAt: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Неверная дата окончания"),
    status: z
      .enum(["draft", "scheduled", "active", "paused", "ended", "archived"])
      .default("draft"),
    discountType: z.enum(["percent", "fixed_amount", "special_price"]),
    discountValue: z.number().int().min(0).max(50000),
    priority: z.number().int().min(1).max(100).default(10),
    displayOrder: z.number().int().min(0).default(0),
    showOnHome: z.boolean().default(false),
    showInMenu: z.boolean().default(true),
    products: z
      .array(
        z.object({
          productId: z.string().min(1),
          specialPriceRub: z.number().int().min(0).nullable().optional(),
        })
      )
      .default([]),
  })
  .refine((data) => Date.parse(data.endsAt) > Date.parse(data.startsAt), {
    message: "Дата окончания должна быть позже даты начала",
    path: ["endsAt"],
  })
  .refine(
    (data) => data.discountType !== "percent" || data.discountValue <= 95,
    {
      message: "Скидка в процентах не может превышать 95%",
      path: ["discountValue"],
    }
  );

export const settingsInputSchema = z.object({
  brandName: z.string().trim().min(1).max(40),
  timezone: z.string().trim().min(3).max(60),
  address: z.string().trim().min(4).max(200),
  hours: z.string().trim().min(3).max(80),
  phone: z.string().trim().min(4).max(40),
  email: z.string().trim().email(),
  instagramUrl: z.string().trim().max(240).default(""),
  telegramUrl: z.string().trim().max(240).default(""),
  routeUrl: z.string().trim().max(400).default(""),
  isDemoContacts: z.boolean().default(false),
});

export const loginInputSchema = z.object({
  email: z.string().trim().email("Введите корректный email"),
  password: z.string().min(6, "Пароль не короче 6 символов").max(128),
});
