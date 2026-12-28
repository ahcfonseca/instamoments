"use client";

import { useRef, useState } from "react";
import { emailSchema } from "@instamoments/validation";
import { ActivityIndicator } from "@/components/ui/ActivityIndicator";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

export function ControlPreview() {
  const dialog = useRef<HTMLDialogElement>(null);
  const email = useRef<HTMLInputElement>(null);
  const [sample, setSample] = useState("alex@");
  const [error, setError] = useState("");
  const [checked, setChecked] = useState(false);
  const [unread, setUnread] = useState(true);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <form
        noValidate
        className="grid content-start gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const input = email.current;
          if (!input) return;
          if (!emailSchema.safeParse(input.value).success) {
            setError("Enter a valid email address.");
            input.focus();
            return;
          }
          setChecked(true);
        }}
        onReset={() => {
          setError("");
          setChecked(false);
        }}
      >
        <TextField
          ref={email}
          label="Email address"
          type="email"
          required
          placeholder="you@example.com"
          error={error}
          aria-describedby="preview-note"
          onChange={() => {
            setError("");
            setChecked(false);
          }}
        />
        <p id="preview-note" className="type-caption text-muted" role="status">
          {checked
            ? "Valid format. No email was sent."
            : "Checks the format locally. Nothing is sent."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">Check email</Button>
          <Button type="reset" variant="secondary">
            Reset
          </Button>
        </div>
        <fieldset disabled className="mt-4 grid gap-3">
          <TextField label="Disabled field" placeholder="Unavailable" />
          <Button disabled className="justify-self-start">
            Continue
          </Button>
        </fieldset>
      </form>
      <div className="grid content-start gap-4">
        <h3 className="type-action">Activity</h3>
        <div aria-live="polite">
          <ActivityIndicator unread={unread}>Mina liked your photo.</ActivityIndicator>
        </div>
        <Button
          variant="secondary"
          className="justify-self-start"
          onClick={() => setUnread(!unread)}
        >
          {unread ? "Mark as read" : "Mark as unread"}
        </Button>
        <p className="mt-4 type-action">Error state</p>
        <TextField
          label="Sample email"
          type="email"
          value={sample}
          error={sample ? "Enter a valid email address." : ""}
          readOnly
        />
        <Button
          className="justify-self-start"
          variant={sample ? "danger" : "secondary"}
          onClick={() => (sample ? dialog.current?.showModal() : setSample("alex@"))}
        >
          {sample ? "Clear sample" : "Restore sample"}
        </Button>
        <Dialog ref={dialog} title="Clear sample?">
          <p>This removes the sample email from the preview.</p>
          <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-3">
            <Button type="submit" variant="secondary">
              Cancel
            </Button>
            <Button type="submit" variant="danger" onClick={() => setSample("")}>
              Clear
            </Button>
          </form>
        </Dialog>
      </div>
    </div>
  );
}
