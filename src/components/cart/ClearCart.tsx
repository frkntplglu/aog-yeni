"use client";

import { useEffect } from "react";
import { cart } from "@/lib/cart";

/** Empties the cart once the customer lands on the success page. */
export function ClearCart() {
  useEffect(() => cart.clear(), []);
  return null;
}
