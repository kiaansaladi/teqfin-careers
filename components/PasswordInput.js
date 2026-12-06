"use client";

import { useState } from "react";

// A password box with a Show / Hide button. Passes other props (id, autoComplete, …) to the input.
export default function PasswordInput({ invalid, ...props }) {
  const [shown, setShown] = useState(false);
  return (
    <span className={invalid ? "password-field is-invalid" : "password-field"}>
      <input {...props} type={shown ? "text" : "password"} aria-invalid={invalid || undefined} />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setShown(!shown)}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
      >
        {shown ? "Hide" : "Show"}
      </button>
    </span>
  );
}

// The message under "Confirm password", or "" when there is nothing to say yet.
export function matchMessage(password, confirm) {
  if (!confirm) return "";
  return password === confirm ? "" : "The two passwords don't match.";
}
