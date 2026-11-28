import { z } from "zod";

export const jsonObjectSchema = z.record(z.string(), z.json());

export type JsonObject = z.infer<typeof jsonObjectSchema>;

export type JsonValue = z.infer<ReturnType<typeof z.json>>;
