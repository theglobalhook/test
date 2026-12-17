import env from "./ui-environment.cjs";
import assert from "node:assert/strict";
import React from "react";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
  within,
} from "@testing-library/react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { ShopProvider, api } from "../src/components/store";
import { Header } from "../src/components/chrome";
import { Catalog } from "../src/components/shop";
import { ProductView } from "../src/components/product";
import { Account } from "../src/components/account";
import { Cart, Checkout, OrderScreen } from "../src/components/checkout";
import { CustomStudio } from "../src/components/custom";
import { Discover, StoryBook, Testimonials } from "../src/components/home";
import { seedProducts } from "../src/lib/seed";
import type { CustomRequest, ShopState, Review } from "../src/lib/model";
let destination = "";
const router = {
  push: (u: string) => {
    destination = u;
  },
  replace: (u: string) => {
    destination = u;
  },
  prefetch: () => {},
  back: () => {},
  forward: () => {},
  refresh: () => {},
} as any;
function mount(content: React.ReactNode, path = "/") {
  cleanup();
  history.replaceState(null, "", path);
  return render(
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={path}>
        <ShopProvider>{content}</ShopProvider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>,
  );
}
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const change = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  });
const waitText = (text: string) => screen.findByText(text, { exact: true });
const out = (text: string) => console.log("✓ " + text);
async function main() {
  const p = seedProducts[0];
  mount(
    <>
      <Header />
      <Discover products={seedProducts} />
      <StoryBook />
    </>,
  );
  click("Open menu");
  assert(screen.getByRole("navigation", { name: "Mobile navigation" }));
  click("Close menu");
  click("Luxury Collection");
  assert.equal(
    button("Luxury Collection").getAttribute("aria-pressed"),
    "true",
  );
  click("Next story");
  await screen.findByRole("heading", { name: "The art of handmade flowers" });
  click("Previous story");
  mount(<Catalog initial={{}} products={seedProducts} />, "/shop");
  assert.equal(document.querySelectorAll(".product-card").length, 12);
  click("Load more flowers");
  assert.equal(document.querySelectorAll(".product-card").length, 24);
  click("Single Stems");
  assert.equal(document.querySelectorAll(".product-card").length, 6);
  click("All flowers");
  change("Search flowers", p.name);
  assert.equal(document.querySelectorAll(".product-card").length, 1);
  click("Filters");
  change("Occasion", "Wedding");
  assert(document.querySelector(".empty"));
  click("Clear filters");
  click("Show 1 pieces");
  await waitFor(() =>
    assert(
      !(button("Save " + p.name + " to wishlist") as HTMLButtonElement)
        .disabled,
    ),
  );
  click("Save " + p.name + " to wishlist");
  await screen.findByRole("button", {
    name: "Remove " + p.name + " from wishlist",
  });
  out(
    "Navigation, collection tabs, story slides, search, occasion filters, pagination and wishlist controls",
  );
  mount(<ProductView p={p} related={[]} reviews={[]} />, "/shop/" + p.id);
  click("Show Petal detail");
  click("Enlarge " + p.name + " Petal detail");
  fireEvent.change(screen.getByRole("slider"), { target: { value: "2" } });
  assert.equal(
    document.querySelector<HTMLElement>(".zoom-stage img")?.style.width,
    "200%",
  );
  click("Close enlarged image");
  await waitFor(() =>
    assert(!(button("Add to bag") as HTMLButtonElement).disabled),
  );
  click("Increase quantity");
  click("Add to bag");
  await waitText("View your bag");
  mount(<Cart />, "/cart");
  await screen.findByRole("link", { name: "Proceed to checkout" });
  assert.equal(
    document.querySelector(".bag-photo img")?.getAttribute("src"),
    p.image,
  );
  click("Increase quantity");
  await waitFor(() =>
    assert.equal(document.querySelector(".stepper span")?.textContent, "3"),
  );
  mount(<Account products={seedProducts} tab="profile" />, "/account");
  await screen.findByRole("button", { name: "Use demo login" });
  click("Use demo login");
  await screen.findByRole("button", { name: "Save profile" });
  change("Phone number", "9876543210");
  click("Save profile");
  await waitText("Profile saved");
  mount(
    <Account products={seedProducts} tab="addresses" />,
    "/account?tab=addresses",
  );
  await screen.findByRole("button", { name: "Add address" });
  click("Add address");
  change("Recipient name", "Local Tester");
  change("Phone number", "9876543210");
  change("House / flat number", "Unit A");
  change("Street / area", "Studio Street");
  change("City", "Pune");
  change("State / union territory", "Maharashtra");
  change("PIN code", "411001");
  click("Save address");
  await waitText("Address book updated");
  out(
    "Product gallery and magnification, bag quantities and photo consistency, demo login, profile and address book",
  );
  mount(<Checkout buy="" qty={1} />, "/checkout");
  await screen.findByRole("heading", { name: "Customer information" });
  await waitFor(() =>
    assert.equal(
      (screen.getByLabelText("Full name") as HTMLInputElement).value,
      "Studio Guest",
    ),
  );
  click("Continue");
  await screen.findByRole("heading", { name: "Delivery address" });
  assert.equal(
    (screen.getByLabelText("House / flat number") as HTMLInputElement).value,
    "Unit A",
  );
  click("Continue");
  await screen.findByRole("heading", { name: "Review your order" });
  click("Continue to payment");
  click("Open test payment");
  await screen.findByRole("button", { name: "Simulate a decline" });
  click("Simulate a decline");
  await screen.findByRole("alert");
  click("Approve test payment");
  await waitFor(() => assert(destination.startsWith("/orders/")));
  const orderId = destination.split("/")[2].split("?")[0];
  mount(<OrderScreen id={orderId} confirmed />, destination);
  await screen.findByRole("heading", { name: "Your flowers are ordered." });
  assert(screen.getByRole("heading", { name: "Track your order" }));
  out(
    "Checkout forms, saved address, order review, declined test payment, retry, confirmation and tracking",
  );
  mount(<CustomStudio piece="" />, "/custom");
  await waitFor(() =>
    assert(!(button("Continue") as HTMLButtonElement).disabled),
  );
  change("Preferred flowers", "Tulips and daisies");
  click("Lilac haze");
  const file = (name: string) =>
    new File([env.savedBytes], name, { type: "image/webp" });
  fireEvent.change(screen.getByLabelText("Choose reference images"), {
    target: { files: [file("palette.webp"), file("shape.webp")] },
  });
  await screen.findByRole("button", { name: "Remove shape.webp" });
  click("Remove shape.webp");
  assert.equal(document.querySelectorAll(".upload-previews img").length, 1);
  click("Continue");
  const date = new Date(Date.now() + 40 * 86400000).toISOString().slice(0, 10);
  change("Preferred delivery date", date);
  change(
    "Custom instructions (optional)",
    "Use the lilac palette from the photo.",
  );
  click("Continue");
  change("Customer name", "Brief Tester");
  click("Submit custom request");
  await screen.findByRole("heading", {
    name: "Your brief is with the studio.",
  });
  const rows = await api<CustomRequest[]>("custom");
  assert.equal(rows[0].images.length, 1);
  assert.equal(rows[0].details.palette, "Lilac haze");
  assert.equal(
    rows[0].details.instructions,
    "Use the lilac palette from the photo.",
  );
  mount(
    <Account products={seedProducts} tab="requests" />,
    "/account?tab=requests",
  );
  await waitText(rows[0].id);
  fireEvent.click(screen.getByText(rows[0].id));
  assert(screen.getByRole("img", { name: "Reference 1" }));
  const sample: Review[] = ["A", "B"].map((n, i) => ({
    id: n,
    name: "Fixture " + n,
    avatar: null,
    rating: 4 + i,
    title: "Note " + n,
    body: "Component test " + n,
    productId: p.id,
    productName: p.name,
    created: new Date().toISOString(),
    image: null,
  }));
  mount(<Testimonials reviews={sample} />);
  click("Read review by Fixture B");
  await waitText("“Component test B”");
  click("Pause floral motion");
  assert(button("Resume floral motion"));
  const final = await api<ShopState>("state");
  assert.equal(final.cart.length, 0);
  assert(final.wishlist.includes(p.id));
  out(
    "Custom reference previews, removal, colour choices, submission, saved brief and testimonial selection",
  );
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => {
    cleanup();
    env.close();
  });
