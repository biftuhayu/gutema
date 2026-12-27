import { PHONE_BOOK_GROUPS, type PhoneBookContact } from "@app/types";
import { api, getMe } from "@/lib/api";
import { PhoneBookTable } from "./PhoneBookTable";
import { redirect } from "next/navigation";

export default async function PhoneBookPage() {
  const me = await getMe();
  if (me.role !== "admin") redirect("/dashboard");
  const contacts = await api<PhoneBookContact[]>("/phone-book");
  const canManage = true;
  const withRemarks = contacts.filter((contact) =>
    contact.remark?.trim(),
  ).length;
  const withoutRemarks = contacts.length - withRemarks;
  const groupCounts = PHONE_BOOK_GROUPS.map(({ value, label }) => ({
    value,
    label,
    count: contacts.filter((contact) => contact.group === value).length,
  }));
  const suggestion =
    contacts.length === 0
      ? "Register your first contact to start building a shared directory."
      : withoutRemarks > 0
        ? `Add a short remark to ${withoutRemarks} ${withoutRemarks === 1 ? "contact" : "contacts"} to make them easier to identify.`
        : "All contacts have remarks. Keep details current as your directory grows.";

  return (
    <>
      <header className="page-heading phone-book-page-heading">
        <div>
          <h2>Phone book</h2>
        </div>
      </header>

      <div className="phone-book-overview">
        <section className="phone-book-summary" aria-label="Phone book summary">
          <article className="phone-book-summary-card">
            <span>Total contacts</span>
            <strong>{contacts.length}</strong>
            <small>Shared contact records</small>
          </article>

          <article
            className={`phone-book-summary-card${withoutRemarks ? " needs-attention" : ""}`}
          >
            <span>Need a remark</span>
            <strong>{withoutRemarks}</strong>
            <small>Contacts without an identifying note</small>
          </article>
        </section>
        <section
          className="phone-book-group-summary"
          aria-labelledby="phone-book-group-summary-title"
        >
          <h2 id="phone-book-group-summary-title">Contacts by group</h2>
          <div className="phone-book-group-cards">
            {groupCounts.map(({ value, label, count }) => (
              <article className="phone-book-group-card" key={value}>
                <span>{label}</span>
                <strong>{count}</strong>
              </article>
            ))}
          </div>
        </section>
      </div>
      <PhoneBookTable
        contacts={contacts}
        canManage={canManage}
        withoutRemarks={withoutRemarks}
        suggestion={suggestion}
      />
    </>
  );
}
