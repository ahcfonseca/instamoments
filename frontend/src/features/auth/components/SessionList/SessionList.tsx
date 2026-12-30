"use client";
import { DeviceIcon } from "./DeviceIcon";
import { useSyncExternalStore, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import type { ActiveSessionsQuery } from "@/lib/graphql/generated";
import { loadSessions, revokeSessions } from "../../actions/sessions.actions";

type Page = ActiveSessionsQuery["activeSessions"];
type Device = Page["nodes"][number];
function label(device: Device) {
  return (
    [device.browser, device.operatingSystem].filter(Boolean).join(" on ") ||
    "Unknown device"
  );
}
const subscribe = () => () => {};
const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const serverZone = () => "UTC";

export function SessionList({ initial }: { initial: Page }) {
  const timeZone = useSyncExternalStore(subscribe, localZone, serverZone);
  const date = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  });
  function signedIn(device: Device) {
    return date.format(new Date(device.createdAt));
  }
  const [page, setPage] = useState(initial);
  const [selected, setSelected] = useState<Device | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const hasOthers = page.hasNextPage || page.nodes.some((row) => !row.isCurrent);

  function confirm(device: Device | null) {
    setSelected(device);
    dialog.current?.showModal();
  }

  function run(work: () => Promise<void>) {
    if (pending) return;
    setError("");
    setNotice("");
    start(async () => {
      try {
        await work();
      } catch {
        setError("Unable to reach the server. Refresh the list and try again.");
      }
    });
  }

  async function refresh(append: boolean) {
    const result = await loadSessions(append ? page.endCursor : null);
    if (result.status === "guest") {
      router.replace("/login");
      return;
    }
    if (result.status !== "ready") {
      setError("Unable to load sessions. Please refresh the list.");
      return;
    }
    const next = result.page;
    const ids = new Set(page.nodes.map((row) => row.id));
    setPage(
      append
        ? {
            ...next,
            nodes: [...page.nodes, ...next.nodes.filter((row) => !ids.has(row.id))],
          }
        : next,
    );
  }

  function revoke() {
    dialog.current?.close();
    run(async () => {
      const result = await revokeSessions(
        selected ? { kind: "one", id: selected.id } : { kind: "others" },
      );
      if (result === "guest") {
        router.replace("/login");
        return;
      }
      if (result === "unavailable") {
        setError("We couldn't confirm sign-out. Refresh the list to check.");
        return;
      }
      setNotice(
        result === "missing"
          ? "This session is no longer available."
          : selected
            ? "Session signed out."
            : "All other sessions signed out.",
      );
      await refresh(false);
    });
  }

  return (
    <section aria-label="Active sessions" className="grid gap-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-subtitle">Active sessions</h2>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => run(() => refresh(false))}
        >
          Refresh
        </Button>
      </div>
      {error && (
        <p role="alert" className="type-body text-danger">
          {error}
        </p>
      )}
      <p role="status" className="type-caption text-muted empty:hidden">
        {pending ? "Updating sessions..." : notice}
      </p>
      <ul
        className="divide-y divide-rule rounded-control border border-rule bg-paper"
        aria-busy={pending}
      >
        {page.nodes.map((device) => (
          <li
            key={device.id}
            className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto]"
          >
            <DeviceIcon
              current={device.isCurrent}
              deviceType={device.deviceType}
              operatingSystem={device.operatingSystem}
            />
            <div className="min-w-0 space-y-1 wrap-anywhere">
              <p className="type-action">{label(device)}</p>
              <p className="type-caption text-muted">
                Signed in <time dateTime={device.createdAt}>{signedIn(device)}</time>
              </p>
            </div>
            {device.isCurrent ? (
              <span className="col-start-2 justify-self-start sm:col-start-3 type-caption rounded-full bg-wash px-3 py-1 font-semibold text-accent">
                This device
              </span>
            ) : (
              <Button
                disabled={pending}
                variant="secondary"
                className="col-start-2 justify-self-start sm:col-start-3"
                aria-label={"Sign out " + label(device) + ", " + signedIn(device)}
                onClick={() => confirm(device)}
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {page.hasNextPage && (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => run(() => refresh(true))}
        >
          Show more sessions
        </Button>
      )}
      {hasOthers ? (
        <Button variant="secondary" disabled={pending} onClick={() => confirm(null)}>
          Sign out of all other devices
        </Button>
      ) : (
        <p className="type-body text-muted">No other active sessions.</p>
      )}
      <Dialog
        ref={dialog}
        title={selected ? "Sign out of this session?" : "Sign out of all other devices?"}
      >
        <p className="type-body">
          {selected
            ? "This will end the session on " +
              label(selected) +
              " started " +
              signedIn(selected) +
              "."
            : "All other sessions will end, including those not shown here. You will stay signed in on this device."}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
          <Button variant="danger" disabled={pending} onClick={revoke}>
            Confirm sign-out
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
