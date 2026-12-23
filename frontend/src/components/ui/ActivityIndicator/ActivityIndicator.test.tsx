import { render, screen } from "@testing-library/react";
import { ActivityIndicator } from "./ActivityIndicator";
test("communicates read status without relying on color", () => {
  const { rerender } = render(<ActivityIndicator unread>New photo</ActivityIndicator>);
  expect(screen.getByText("Unread:")).toBeInTheDocument();
  rerender(<ActivityIndicator unread={false}>New photo</ActivityIndicator>);
  expect(screen.queryByText("Unread:")).not.toBeInTheDocument();
  expect(screen.getByText("Unread:")).toBeInTheDocument();
});
