import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "./Dialog";

const meta: Meta<typeof Dialog> = {
  title: "UI/Dialog",
  component: Dialog,
  tags: ["autodocs"],
  args: {
    title: "Clear sample?",
    children: "This removes the sample email from the preview.",
  },
  render: function Example(args) {
    const dialog = useRef<HTMLDialogElement>(null);
    return (
      <>
        <Button onClick={() => dialog.current?.showModal()}>Open dialog</Button>
        <Dialog {...args} ref={dialog}>
          <p>{args.children}</p>
          <form method="dialog" className="mt-6 flex flex-wrap justify-end gap-3">
            <Button variant="secondary" type="submit">
              Cancel
            </Button>
            <Button variant="danger" type="submit">
              Clear
            </Button>
          </form>
        </Dialog>
      </>
    );
  },
};
export const Confirmation: StoryObj<typeof meta> = {};

export default meta;
