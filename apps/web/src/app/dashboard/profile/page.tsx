import { getMe } from '@/lib/api';
import { ProfileEditDialog } from '@/components/users/ProfileEditDialog';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';
import { updateProfile } from '../actions';

export default async function ProfilePage() {
  const me = await getMe();
  const photoUrl = `/dashboard/profile/photo?v=${Date.now()}`;

  return (
    <div className="profile-page-content">
      <section className="profile-hero" aria-label="Profile summary">
        <div className="profile-hero-main">
          <ProfilePhoto name={me.name} src={photoUrl} className="profile-page-avatar" />
        </div>
        <div className="profile-page-actions">
          <ProfileEditDialog
            action={updateProfile}
            name={me.name}
            email={me.email}
            photoUrl={photoUrl}
          />
        </div>
      </section>

      <div className="profile-page-columns">
        <section className="panel profile-details-panel">
          <div className="profile-section-heading">
            <div>
              <h2>Personal details</h2>
              <p>Contact information and workspace access.</p>
            </div>
          </div>
          <dl className="profile-details">
            <div><dt>Full name</dt><dd>{me.name}</dd></div>
            <div><dt>Email address</dt><dd>{me.email}</dd></div>
            <div><dt>Access level</dt><dd><span className={`badge ${me.role}`}>{me.role}</span></dd></div>
          </dl>
        </section>
      </div>
    </div>
  );
}
