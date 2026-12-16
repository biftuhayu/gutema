import { DnsAddressManager } from "@/components/users/DnsAddressManager";
import { api } from "@/lib/api";
import type { DnsAddressRecord } from "@app/types";

export default async function SocialAccountsPage() {
  const records = await api<DnsAddressRecord[]>("/dns-address?category=social");
  return <DnsAddressManager records={records} category="social" />;
}
