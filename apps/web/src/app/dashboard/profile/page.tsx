import { getMe } from '@/lib/api';
import { ProfileEditDialog } from '@/components/ProfileEditDialog';
import { ProfilePhoto } from '@/components/ProfilePhoto';
import { updateProfile } from '../actions';

export default async function ProfilePage() {
  const me = await getMe();

  return (
    <>
      <header className="page-heading">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h1>Profile</h1>
          <p className="page-subtitle">Your account information.</p>
        </div>
        <ProfileEditDialog
          action={updateProfile}
          name={me.name}
          email={me.email}
          photoUrl={`/dashboard/profile/photo?v=${Date.now()}`}
        />
      </header>
      <section className="panel">
        <div className="profile-photo-summary">
          <ProfilePhoto name={me.name} src={`/dashboard/profile/photo?v=${Date.now()}`} />
        </div>
        <dl className="profile-details">
          <div><dt>Name</dt><dd>{me.name}</dd></div>
          <div><dt>Email</dt><dd>{me.email}</dd></div>
          <div><dt>Role</dt><dd><span className={`badge ${me.role}`}>{me.role}</span></dd></div>
        </dl>
      </section>
    </>
  );
}
