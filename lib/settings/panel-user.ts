// The signed-in freelancer as the panel layout shows them.
import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { panelUser, type PanelUser } from "@/lib/ui/panel-user";

/** `account` comes from `requireFreelancer`. It never throws: the panel works without a name. */
export async function getPanelUser(account: string): Promise<PanelUser> {
  try {
    const db = await createSessionClient();
    const { data, error } = await db.from("freelancers").select("display_name, phone").eq("id", account).single();
    if (error) throw error;
    return panelUser({ displayName: data.display_name, phone: data.phone });
  } catch (cause) {
    // Only the error code: messages from the database can quote the row.
    console.error("Could not load the panel user", (cause as { code?: string } | null)?.code ?? "unknown");
    return panelUser();
  }
}
