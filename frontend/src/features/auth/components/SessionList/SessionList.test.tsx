import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SessionList } from "./SessionList";
import { loadSessions, revokeSessions } from "../../actions/sessions.actions";

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: jest.fn() }) }));
jest.mock("../../actions/sessions.actions", () => ({
  loadSessions: jest.fn(),
  revokeSessions: jest.fn(),
}));
const current = {
  id: "a",
  deviceType: null,
  browser: "Chrome",
  operatingSystem: "Windows",
  isCurrent: true,
  createdAt: "2026-01-01T12:00:00Z",
};
const other = {
  ...current,
  id: "b",
  browser: null,
  operatingSystem: null,
  isCurrent: false,
};
const single = { nodes: [current], hasNextPage: false, endCursor: "a" };

beforeEach(() => {
  jest.resetAllMocks();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  jest.mocked(loadSessions).mockResolvedValue({ status: "ready", page: single });
  jest.mocked(revokeSessions).mockResolvedValue("done");
});
test("marks the current session and loads older sessions by cursor", async () => {
  jest.mocked(loadSessions).mockResolvedValue({
    status: "ready",
    page: { nodes: [other], hasNextPage: false, endCursor: "b" },
  });
  render(<SessionList initial={{ ...single, hasNextPage: true }} />);
  expect(screen.getByText("This device")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Sign out Chrome/ })).toBeNull();
  fireEvent.click(screen.getByText("Show more sessions"));
  expect(await screen.findByText("Unknown device")).toBeInTheDocument();
  expect(loadSessions).toHaveBeenCalledWith("a");
  expect(screen.getByText("Chrome on Windows")).toBeInTheDocument();
});
test("requires confirmation before revoking one session", async () => {
  render(<SessionList initial={{ ...single, nodes: [current, other] }} />);
  fireEvent.click(screen.getByText("Sign out"));
  fireEvent.click(screen.getByText("Cancel"));
  expect(revokeSessions).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Sign out"));
  fireEvent.click(screen.getByText("Confirm sign-out"));
  expect(await screen.findByText("No other active sessions.")).toBeInTheDocument();
  expect(revokeSessions).toHaveBeenCalledWith({ kind: "one", id: "b" });
});
test("revokes other sessions even beyond the visible page", async () => {
  render(<SessionList initial={{ ...single, hasNextPage: true }} />);
  fireEvent.click(screen.getByText("Sign out of all other devices"));
  fireEvent.click(screen.getByText("Confirm sign-out"));
  await waitFor(() => expect(revokeSessions).toHaveBeenCalledWith({ kind: "others" }));
  expect(await screen.findByText("All other sessions signed out.")).toBeInTheDocument();
});
test("keeps the list available on refresh failure", async () => {
  jest.mocked(loadSessions).mockResolvedValue({ status: "unavailable" });
  render(<SessionList initial={single} />);
  fireEvent.click(screen.getByText("Refresh"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to load sessions");
  expect(screen.getByText("Chrome on Windows")).toBeInTheDocument();
});

test("uses the browser time zone for both the entry and confirmation", () => {
  const original = Intl.DateTimeFormat.prototype.resolvedOptions;
  const mock = jest
    .spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions")
    .mockImplementation(function (this: Intl.DateTimeFormat) {
      return { ...original.call(this), timeZone: "America/Sao_Paulo" };
    });
  try {
    render(<SessionList initial={{ ...single, nodes: [current, other] }} />);
    expect(screen.getAllByText(/9:00 AM/)).toHaveLength(2);
    fireEvent.click(screen.getByText("Sign out"));
    expect(screen.getByRole("dialog")).toHaveTextContent("9:00 AM");
  } finally {
    mock.mockRestore();
  }
});
test("distinguishes tablets from phones running the same OS", () => {
  render(
    <SessionList
      initial={{
        ...single,
        nodes: [
          current,
          other,
          { ...other, id: "c", deviceType: "mobile", operatingSystem: "Android" },
          { ...other, id: "d", deviceType: "tablet", operatingSystem: "Android" },
        ],
      }}
    />,
  );
  for (const name of ["Computer", "Device", "Phone", "Tablet"])
    expect(screen.getByRole("img", { name })).toBeInTheDocument();
});
