import { listClients } from "@/lib/clients/data";
import { ClientList } from "./client-list";

export default async function Page() {
  return <ClientList clients={await listClients()} newHref="/clients/new" />;
}
