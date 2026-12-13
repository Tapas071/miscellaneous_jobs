"use client";

import { useActionState, useEffect, useState } from "react";
import { updateProfile } from "@/app/actions/settings";
import { SignOutButton } from "@/components/SignOutButton";

const initialState: { success?: boolean; error?: string } = {};

export function SettingsForm({
  name,
  image,
}: {
  name: string;
  image: string | null;
}) {
  const [state, action, pending] = useActionState(updateProfile, initialState);
  const [selectedImage, setSelectedImage] = useState(image || "/default-avatar.svg");
  const [darkMode, setDarkMode] = useState(false);
  const [reminders, setReminders] = useState(true);

  useEffect(() => {
    setDarkMode(localStorage.getItem("daymark-theme") === "dark");
    setReminders(localStorage.getItem("daymark-reminders") !== "off");
  }, []);

  function toggleTheme() {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("daymark-theme", next ? "dark" : "light");
  }

  function toggleReminders() {
    const next = !reminders;
    setReminders(next);
    localStorage.setItem("daymark-reminders", next ? "on" : "off");
  }

  return (
    <div className="settings-grid">
      <form action={action} className="settings-card">
        <div className="settings-card-heading">
          <h2>Profile</h2>
          <p>Manage your personal information and avatar.</p>
        </div>

        <div className="settings-avatar-row">
          <img src={selectedImage} alt="Selected profile avatar" className="settings-avatar" />
          <div>
            <strong>Profile image</strong>
            <p>Choose the default icon or enter an image URL.</p>
          </div>
        </div>

        <div className="settings-avatar-options">
          <button type="button" className="settings-avatar-option" onClick={() => setSelectedImage("/default-avatar.svg")}>
            <img src="/default-avatar.svg" alt="" />
            <span>Default icon</span>
          </button>
        </div>

        <label className="field-label">Display name
          <input className="form-input mt-2" name="name" defaultValue={name} minLength={2} maxLength={80} required />
        </label>
        <label className="field-label">Avatar image URL
          <input
            className="form-input mt-2"
            name="image"
            value={selectedImage}
            onChange={(event) => setSelectedImage(event.target.value)}
            maxLength={2000}
          />
        </label>

        {state.error && <p role="alert" className="settings-message settings-message-error">{state.error}</p>}
        {state.success && <p role="status" className="settings-message settings-message-success">Profile saved.</p>}
        <button type="submit" disabled={pending} className="settings-primary-button">{pending ? "Saving…" : "Save profile"}</button>
      </form>

      <div className="settings-stack">
        <section className="settings-card">
          <div className="settings-card-heading"><h2>Preferences</h2><p>Customize your Daymark experience.</p></div>
          <div className="settings-toggle-row"><div><strong>Daily reminders</strong><p>Receive reminders to complete your check-in.</p></div><button type="button" role="switch" aria-checked={reminders} onClick={toggleReminders} className={`settings-toggle ${reminders ? "settings-toggle-on" : ""}`}><span /></button></div>
          <div className="settings-toggle-row"><div><strong>Dark appearance</strong><p>Save your preferred dashboard theme.</p></div><button type="button" role="switch" aria-checked={darkMode} onClick={toggleTheme} className={`settings-toggle ${darkMode ? "settings-toggle-on" : ""}`}><span /></button></div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading"><h2>Account</h2><p>Manage access to this account.</p></div>
          <SignOutButton />
        </section>
      </div>
    </div>
  );
}
