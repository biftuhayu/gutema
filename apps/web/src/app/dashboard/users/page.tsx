import { api } from "@/lib/api";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import type {
  Post,
  Resource,
  Role,
  Tour,
  Transaction,
  User,
} from "@/lib/types";

type UserActivity = {
  expenses: number;
  posts: number;
  tours: number;
  resources: number;
};

function isCreatedBy(
  createdById: number | null | undefined,
  legacyName: string | null | undefined,
  user: User,
) {
  return createdById != null
    ? createdById === user.id
    : legacyName === user.name;
}

export default async function UsersPage() {
  const [users, expenses, posts, tours, resources] = await Promise.all([
    api<User[]>("/users"),
    api<Transaction[]>("/finance/transactions?type=expense"),
    api<Post[]>("/posts"),
    api<Tour[]>("/tours"),
    api<Resource[]>("/resources"),
  ]);
  const roleCount = (role: Role) =>
    users.filter((user) => user.role === role).length;
  const activeCount = users.filter((user) => user.active).length;

  const activityFor = (user: User): UserActivity => ({
    expenses: expenses.filter((item) =>
      isCreatedBy(item.createdById, item.createdBy, user),
    ).length,
    posts: posts.filter((item) =>
      isCreatedBy(item.createdById, item.authorName, user),
    ).length,
    tours: tours.filter((item) => item.createdById === user.id).length,
    resources: resources.filter((item) => item.createdById === user.id).length,
  });

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Registration overview</h1>
          <p className="page-subtitle">
            Registered team accounts and their all-time activity.
          </p>
        </div>
      </header>

      <section className="stats" aria-label="User account summary">
        <div className="stat">
          <b>{users.length}</b>
          <span>Total accounts</span>
        </div>
        <div className="stat">
          <b>{roleCount("admin")}</b>
          <span>Admin accounts</span>
        </div>
        <div className="stat">
          <b>{roleCount("operator")}</b>
          <span>Operator accounts</span>
        </div>
        <div className="stat">
          <b>
            {activeCount} of {users.length}
          </b>
          <span>Active accounts</span>
        </div>
      </section>

      <section className="panel scroll">
        <h2>Activity by account</h2>
        <p className="section-copy">
          Counts are all-time records created by each account.
        </p>
        <table>
          <thead>
            <tr>
              <th>Account</th>
              <th>Role</th>
              <th>Expenses</th>
              <th>Blog posts</th>
              <th>Tours</th>
              <th>Resources</th>
              <th>Total tasks</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const activity = activityFor(user);
              const total =
                activity.expenses +
                activity.posts +
                activity.tours +
                activity.resources;
              return (
                <tr key={user.id}>
                  <td>
                    <span className="user-account-cell">
                      <ProfilePhoto
                        name={user.name}
                        src={`/dashboard/users/${user.id}/photo`}
                        className="user-account-photo"
                      />
                      {user.name}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${user.role}`}>{user.role}</span>
                  </td>
                  <td>{activity.expenses}</td>
                  <td>{activity.posts}</td>
                  <td>{activity.tours}</td>
                  <td>{activity.resources}</td>
                  <td>
                    <strong>{total}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="activity-note">
          Existing tours and resources created before activity tracking was
          added may not have an attributed account.
        </p>
      </section>
    </>
  );
}
