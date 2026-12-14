import { waitFor } from "@testing-library/react";
import { renderWithProviders } from "@/test/utils";
import { toast } from "sonner";
import { beforeAll, describe, expect, it, vi } from "vitest";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";

// cmdk measures its list with a ResizeObserver, which jsdom lacks.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  // sonner reads the colour scheme through matchMedia.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});

async function renderToast() {
  renderWithProviders(<Toaster />);
  toast.success("Done");
  await waitFor(() =>
    expect(document.querySelector("[data-type=success]")).not.toBeNull(),
  );
  return document.querySelector("[data-sonner-toaster]")!;
}

function classes(el: Element | null) {
  if (!el) throw new Error("element not found");
  return (el.getAttribute("class") ?? "").split(/\s+/);
}

function bySlot(slot: string) {
  return document.querySelector(`[data-slot=${slot}]`);
}

function expectRaised(el: Element | null) {
  const c = classes(el);
  expect(c).toContain("bg-raised");
  expect(c).toContain("border");
  expect(c).toContain("border-rule");
}

function renderMenu() {
  renderWithProviders(
    <DropdownMenu open modal={false}>
      <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
      <DropdownMenuContent forceMount>
        <DropdownMenuItem>Plain</DropdownMenuItem>
        <DropdownMenuItem variant="destructive">Destructive</DropdownMenuItem>
        <DropdownMenuCheckboxItem checked>Check</DropdownMenuCheckboxItem>
        <DropdownMenuRadioGroup value="a">
          <DropdownMenuRadioItem value="a">Radio</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Sub</DropdownMenuSubTrigger>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>,
  );
}

function renderSelect() {
  renderWithProviders(
    <Select open value="a">
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="a">A</SelectItem>
      </SelectContent>
    </Select>,
  );
}

function renderCommand() {
  renderWithProviders(
    <Command>
      <CommandList>
        <CommandGroup>
          <CommandItem>Feed</CommandItem>
        </CommandGroup>
      </CommandList>
    </Command>,
  );
}

function renderDialog(footer: React.ReactNode) {
  renderWithProviders(
    <Dialog open>
      <DialogContent>
        <DialogTitle>Title</DialogTitle>
        <DialogDescription>Text</DialogDescription>
        {footer}
      </DialogContent>
    </Dialog>,
  );
}

function renderDrawer(footer: React.ReactNode) {
  renderWithProviders(
    <Drawer open>
      <DrawerContent>
        <DrawerTitle>Title</DrawerTitle>
        <DrawerDescription>Text</DrawerDescription>
        {footer}
      </DrawerContent>
    </Drawer>,
  );
}

describe("raised surface", () => {
  it("menu, select list, search list, dialog and drawer are raised with a rule border", () => {
    renderMenu();
    expectRaised(bySlot("dropdown-menu-content"));
  });

  it("select list", () => {
    renderSelect();
    expectRaised(bySlot("select-content"));
  });

  it("search list", () => {
    renderCommand();
    expectRaised(bySlot("command"));
  });

  it("dialog", () => {
    renderDialog(null);
    expectRaised(bySlot("dialog-content"));
  });

  it("drawer", () => {
    renderDrawer(null);
    expect(classes(bySlot("drawer-content"))).toContain("bg-raised");
    expect(classes(bySlot("drawer-content"))).toContain("border-rule");
  });

  it("toast sits on the raised colour with a rule border", async () => {
    const style = (await renderToast()).getAttribute("style")!;
    expect(style).toContain("--normal-bg: var(--raised)");
    expect(style).toContain("--normal-border: var(--rule)");
  });
});

describe("rows", () => {
  it("menu rows are at least 44 px tall", () => {
    renderMenu();
    for (const slot of [
      "dropdown-menu-item",
      "dropdown-menu-checkbox-item",
      "dropdown-menu-radio-item",
      "dropdown-menu-sub-trigger",
    ]) {
      expect(classes(bySlot(slot))).toContain("min-h-11");
    }
  });

  it("select rows are at least 44 px tall", () => {
    renderSelect();
    expect(classes(bySlot("select-item"))).toContain("min-h-11");
  });

  it("search rows are at least 44 px tall", () => {
    renderCommand();
    expect(classes(bySlot("command-item"))).toContain("min-h-11");
  });

  it("highlighted and selected rows take tint and show no outline", () => {
    renderMenu();
    renderSelect();
    renderCommand();
    const menuItem = classes(bySlot("dropdown-menu-item"));
    expect(menuItem).toContain("focus:bg-tint");
    expect(menuItem).toContain("outline-hidden");
    const destructive = classes(
      document.querySelector("[data-variant=destructive]"),
    );
    expect(destructive).toContain("data-[variant=destructive]:focus:bg-tint");
    expect(destructive.join(" ")).not.toMatch(/bg-danger/);
    const selectItem = classes(bySlot("select-item"));
    expect(selectItem).toContain("focus:bg-tint");
    expect(selectItem).toContain("data-[state=checked]:bg-tint");
    expect(selectItem).toContain("outline-hidden");
    const commandItem = classes(bySlot("command-item"));
    expect(commandItem).toContain("data-[selected=true]:bg-tint");
    expect(commandItem).toContain("outline-hidden");
  });
});

describe("toast", () => {
  it("each outcome uses its status colour on its wash", async () => {
    const list = await renderToast();
    expect(
      document
        .querySelector("[data-type=success]")!
        .getAttribute("data-rich-colors"),
    ).toBe("true");
    const style = list.getAttribute("style")!;
    for (const [type, token] of [
      ["success", "success"],
      ["info", "info"],
      ["warning", "warning"],
      ["error", "danger"],
    ]) {
      expect(style).toContain(`--${type}-bg: var(--${token}-wash)`);
      expect(style).toContain(`--${type}-text: var(--${token})`);
      expect(style).toContain(`--${type}-border: var(--${token})`);
    }
  });
});

describe("actions", () => {
  const names = (root: Element) =>
    [...root.querySelectorAll("button")].map((b) => b.textContent);

  it("dialog footer: Cancel is a ghost button before the main action", () => {
    renderDialog(
      <DialogFooter showCloseButton>
        <Button>Save</Button>
      </DialogFooter>,
    );
    const footer = bySlot("dialog-footer")!;
    expect(names(footer)).toEqual(["Close", "Save"]);
    expect(footer.querySelector("button")!.dataset.variant).toBe("ghost");
  });

  it("drawer footer lays out its actions like the dialog's", () => {
    renderDrawer(
      <DrawerFooter>
        <Button variant="ghost">Cancel</Button>
        <Button>Apply</Button>
      </DrawerFooter>,
    );
    const c = classes(bySlot("drawer-footer"));
    expect(c).toContain("flex-col-reverse");
    expect(c).toContain("sm:flex-row");
    expect(c).toContain("sm:justify-end");
  });
});
