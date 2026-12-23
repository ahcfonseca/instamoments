import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

test("only an explicit submit button submits the form", async () => {
  const user = userEvent.setup();
  const submit = jest.fn((event) => event.preventDefault());
  render(
    <form onSubmit={submit}>
      <Button>Cancel</Button>
      <Button type="submit">Save</Button>
    </form>,
  );
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(submit).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(submit).toHaveBeenCalledTimes(1);
});
test("a disabled action cannot fire", async () => {
  const click = jest.fn();
  render(
    <Button disabled onClick={click}>
      Continue
    </Button>,
  );
  await userEvent.setup().click(screen.getByRole("button", { name: "Continue" }));
  expect(click).not.toHaveBeenCalled();
});
