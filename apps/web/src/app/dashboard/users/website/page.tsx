import { DnsAddressManager } from "@/components/users/DnsAddressManager";
import { api } from "@/lib/api";
import type { DnsAddressRecord } from "@app/types";

export default async function WebsiteAccountsPage() {
  const records = await api<DnsAddressRecord[]>("/dns-address?category=website");
  return <DnsAddressManager records={records} category="website" />;
}
