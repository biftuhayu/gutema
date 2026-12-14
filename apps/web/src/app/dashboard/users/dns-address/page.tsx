import { DnsAddressManager } from "@/components/users/DnsAddressManager";
import { api } from "@/lib/api";
import type { DnsAddressRecord } from "@app/types";

export default async function DnsAddressPage() {
  const records = await api<DnsAddressRecord[]>("/dns-address");
  return <DnsAddressManager records={records} />;
}
