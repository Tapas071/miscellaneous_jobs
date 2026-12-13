import Link from "next/link";
import { requireUser } from "@/lib/auth-session";
import { SettingsForm } from "@/components/SettingsForm";

export default async function SettingsPage() {
  const session = await requireUser();
  const user = session.user as typeof session.user & { image?: string | null };

  return (
    <main className="settings-page">
      <aside className="settings-sidebar">
        <Link href="/" className="settings-brand"><span className="sidebar-mark" aria-hidden="true" />Daymark</Link>
        <nav className="settings-nav" aria-label="Settings navigation">
          <Link href="/" className="settings-nav-link">← Dashboard</Link>
          <Link href="/settings" className="settings-nav-link settings-nav-link-active">Settings</Link>
        </nav>
      </aside>
      <div className="settings-main">
        <header className="settings-header">
          <div><p className="eyebrow">ACCOUNT</p><h1>Settings</h1></div>
          <Link href="/" className="settings-back-button">Back to dashboard</Link>
        </header>
        <SettingsForm name={user.name} image={user.image ?? null} />
      </div>
    </main>
  );
}
