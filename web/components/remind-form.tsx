"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";

const STORAGE_KEY = "crichome-number";
const CHANGE_EVENT = "crichome-number-change";

function readNumber() {
  return window.localStorage.getItem(STORAGE_KEY) ?? "";
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function RemindForm() {
  const saved = useSyncExternalStore(subscribe, readNumber, () => "");
  const [number, setNumber] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = number.replace(/[^\d+]/g, "");
    if (clean.replace(/\D/g, "").length < 10) {
      setError("Enter a mobile number with at least 10 digits.");
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, clean);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    setError("");
    setNumber("");
  }

  return (
    <form onSubmit={submit} className="mt-8 flex max-w-xl flex-col gap-3">
      <label htmlFor="phone" className="text-sm text-muted">
        Your mobile number
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="phone"
          name="phone"
          inputMode="tel"
          autoComplete="tel"
          placeholder="03xx xxxxxxx"
          value={number}
          onChange={(event) => {
            setNumber(event.target.value);
            if (error) setError("");
          }}
          className="h-14 flex-1 rounded-xl border border-line bg-white px-4 text-base text-ink outline-none placeholder:text-[#8a918c] focus:border-ink"
        />
        <button
          type="submit"
          className="h-14 rounded-xl bg-ink px-6 text-base font-medium text-white"
        >
          Keep me posted
        </button>
      </div>
      {error ? (
        <p className="text-sm text-wicket" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="text-sm text-muted">
          Saved on this browser: {saved}. The app will use this same number to
          log in.
        </p>
      ) : (
        <p className="text-sm text-muted">
          Stored only on this browser for now. No account is created yet.
        </p>
      )}
    </form>
  );
}
