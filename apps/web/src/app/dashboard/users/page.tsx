import { api } from "@/lib/api";
import { ProfilePhoto } from "@/components/common/ProfilePhoto";
import { DataExportMenu } from "@/components/common/DataExportMenu";
import { GraphExpandButton } from "@/components/common/GraphExpandButton";
import type { Post, Resource, Role, Tour, Transaction, User } from "@app/types";

type UserActivity = {
  expenses: number;
  posts: number;
  tours: number;
  resources: number;
};

export default async function UsersPage() {
  const [users, expenses, posts, tours, resources] = await Promise.all([
    api<User[]>("/users"),
    api<Transaction[]>("/finance/transactions?type=expense"),
    api<Post[]>("/posts"),
    api<Tour[]>("/tours"),
    api<Resource[]>("/resources"),
  ]);
  const activityByUser = new Map<number, UserActivity>(
    users.map((user) => [
      user.id,
      { expenses: 0, posts: 0, tours: 0, resources: 0 },
    ]),
  );
  const legacyActivityByName = new Map<
    string,
    Pick<UserActivity, "expenses" | "posts">
  >();
  const addUserActivity = (userId: number, activity: keyof UserActivity) => {
    const userActivity = activityByUser.get(userId);
    if (userActivity) userActivity[activity] += 1;
  };
  const addLegacyActivity = (
    name: string | null | undefined,
    activity: "expenses" | "posts",
  ) => {
    if (name == null) return;
    const userActivity = legacyActivityByName.get(name) ?? {
      expenses: 0,
      posts: 0,
    };
    userActivity[activity] += 1;
    legacyActivityByName.set(name, userActivity);
  };

  for (const expense of expenses) {
    if (expense.createdById != null)
      addUserActivity(expense.createdById, "expenses");
    else addLegacyActivity(expense.createdBy, "expenses");
  }
  for (const post of posts) {
    if (post.createdById != null) addUserActivity(post.createdById, "posts");
    else addLegacyActivity(post.authorName, "posts");
  }
  for (const tour of tours) {
    if (tour.createdById != null) addUserActivity(tour.createdById, "tours");
  }
  for (const resource of resources) {
    if (resource.createdById != null)
      addUserActivity(resource.createdById, "resources");
  }

  const roleCount = (role: Role) =>
    users.filter((user) => user.role === role).length;
  const activeCount = users.filter((user) => user.active).length;

  const activityFor = (user: User): UserActivity => {
    const activity = activityByUser.get(user.id);
    if (!activity) throw new Error(`Missing activity counters for user ${user.id}.`);
    const legacyActivity = legacyActivityByName.get(user.name);
    return {
      ...activity,
      expenses: activity.expenses + (legacyActivity?.expenses ?? 0),
      posts: activity.posts + (legacyActivity?.posts ?? 0),
    };
  };
  const exportRows = users.map((user) => {
    const activity = activityFor(user);
    const total = activity.expenses + activity.posts + activity.tours + activity.resources;
    return [
      user.name,
      user.email,
      user.role,
      user.active ? "Active" : "Disabled",
      activity.expenses,
      activity.posts,
      activity.tours,
      activity.resources,
      total,
      user.createdAt,
    ];
  });

  return (
    <div id="users-page-panel" className="users-page-panel">
      <div className="users-page-panel-heading">
        <DataExportMenu
          className="users-panel-export"
          title="User accounts"
          visualTarget="#users-page-panel"
          sections={[
            {
              title: "User account summary",
              columns: ["Metric", "Value"],
              rows: [
                ["Total accounts", users.length],
                ["Admin accounts", roleCount("admin")],
                ["Operator accounts", roleCount("operator")],
                ["Active accounts", `${activeCount} of ${users.length}`],
              ],
            },
            {
              title: "Account activity",
              columns: ["Account", "Email", "Role", "Access", "Expenses", "Blog posts", "Tours", "Resources", "Total tasks", "Created"],
              rows: exportRows,
            },
          ]}
        />
      </div>
      <section
        className="stats users-account-stats"
        aria-label="User account summary"
      >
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

      <section
        className="panel scroll user-activity-table-section"
        data-expandable-graph
      >
        <div className="asanti-table-toolbar">
          <p className="section-copy">
            Counts are all-time records created by each account.
          </p>
          <GraphExpandButton viewName="account activity table" />
        </div>
        <table className="user-activity-table">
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
      </section>
    </div>
  );
}
