import { getMe } from '@/lib/api';
import { ProfileEditDialog } from '@/components/users/ProfileEditDialog';
import { ProfilePhoto } from '@/components/common/ProfilePhoto';
import { updateProfile } from '../actions';

export default async function ProfilePage() {
  const me = await getMe();
  const photoUrl = `/dashboard/profile/photo?v=${Date.now()}`;

  return (
    <>
      <header className="page-heading profile-page-heading">
        <div>
          <h1>Profile</h1>
          <p className="page-subtitle">Manage your personal information and account security.</p>
        </div>
        <div className="profile-page-actions">
          <ProfileEditDialog
            action={updateProfile}
            name={me.name}
            email={me.email}
            photoUrl={photoUrl}
          />
        </div>
      </header>
      <div className="profile-page-content">
        <section className="profile-hero" aria-label="Profile summary">
          <div className="profile-hero-main">
            <ProfilePhoto name={me.name} src={photoUrl} className="profile-page-avatar" />
            <div className="profile-hero-copy">
              <span className={`badge ${me.role}`}>{me.role}</span>
              <h2>{me.name}</h2>
              <p>{me.email}</p>
            </div>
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
    </>
  );
}
