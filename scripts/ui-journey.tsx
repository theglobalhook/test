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
import {
  Cart,
  Checkout,
  Payment,
  OrderScreen,
} from "../src/components/checkout";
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
  await screen.findByRole("button", { name: "Increase quantity" });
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
  await screen.findByRole("heading", { name: "Customer details" });
  const input = (label: string) =>
    screen.getByLabelText(label, { exact: true }) as HTMLInputElement;
  assert.equal(input("First name").value, "Studio");
  assert.equal(input("Last name").value, "Guest");
  assert.equal(input("Email address").value, "demo@theglobalhook.test");
  assert(input("Email address").readOnly);
  assert.equal(input("Flat or house number (optional)").value, "Unit A");
  change("PIN code", "110045");
  await waitFor(() => assert.equal(input("City").value, "New Delhi"));
  assert.equal(input("State / union territory").value, "Delhi");
  change("Landmark (optional)", "Studio gate");
  change("Coupon code", "bloom10");
  click("Apply");
  await waitText("Coupon · BLOOM10");
  click("Continue to payment");
  await waitFor(() =>
    assert(destination.startsWith("/checkout/payment?draft=")),
  );
  const id = new URL(destination, "http://localhost").searchParams.get(
    "draft",
  )!;
  mount(<Payment id={id} />, destination);
  await screen.findByRole("heading", { name: "Payment plan" });
  assert(
    (screen.getByRole("radio", { name: /Pay in full/ }) as HTMLInputElement)
      .checked,
  );
  fireEvent.click(screen.getByRole("radio", { name: /Pay 50% now/ }));
  click("Continue payment");
  click("Simulate a decline");
  await screen.findByRole("alert");
  click("Continue payment");
  click(/^Pay ₹.*\(test\)$/);
  await waitFor(() => assert(destination.startsWith("/orders/")));
  const orderId = destination.split("/")[2].split("?")[0];
  mount(<OrderScreen id={orderId} confirmed />, destination);
  await screen.findByRole("heading", { name: "Shipping address" });
  assert(screen.getByText(/Thank you, Studio/));
  assert(screen.getByText("Track your order"));
  assert(!screen.queryByRole("button", { name: /Remove/ }));
  click("Edit customer and shipping details");
  change("Landmark (optional)", "East studio gate");
  click("Save order details");
  await waitText("Order details updated.");
  assert(
    document
      .querySelector("address")
      ?.textContent?.includes("East studio gate"),
  );
  out(
    "Signed-in checkout, PIN lookup, coupon, split UPI, declined payment, retry, receipt, address edit and tracking",
  );
  mount(<CustomStudio piece="" />, "/custom");
  await waitFor(() =>
    assert(!(button("Continue") as HTMLButtonElement).disabled),
  );
  fireEvent.click(screen.getByRole("radio", { name: /Classic Bouquet/ }));
  click("Continue");
  const briefText = "More daisies and a smaller hand-tied shape.";
  change("Your design notes", briefText);
  click("Continue");
  fireEvent.click(screen.getByRole("radio", { name: "Enter my amount" }));
  change("Your budget in rupees", "2750");
  click(/Preferred delivery date/);
  click("Choose today");
  click("Birthday");
  change("Your name", "Brief Tester");
  change("Mobile number", "9876543210");
  click("Continue");
  click("Send bouquet request");
  await screen.findByRole("heading", {
    name: "We’ve received your request.",
  });
  const rows = await api<CustomRequest[]>("custom");
  assert.equal(rows[0].details.budget, "₹2,750");
  assert.equal(rows[0].details.instructions, briefText);
  assert.equal(rows[0].details.palette, undefined);
  mount(
    <Account products={seedProducts} tab="requests" />,
    "/account?tab=requests",
  );
  await waitText(rows[0].id);
  fireEvent.click(screen.getByText(rows[0].id));
  assert(screen.getByText(briefText));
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
    "Custom bouquet choice, exact budget, submission, saved brief and testimonial selection",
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
