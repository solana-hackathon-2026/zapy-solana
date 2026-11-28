// Payment data for the public payment page and its routes.
import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createCheckoutStore } from "./store";

export const checkoutStore = () => createCheckoutStore(createAdminClient());
