import React from "react";
import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { OrderCheckoutClient } from "@/components/order/OrderCheckoutClient";

export const metadata: Metadata = {
  title: "Order Request & Basket",
  description: `Review your basket and submit an order request with ${BRAND.name}. No online payment required—personal confirmation by call or WhatsApp.`,
};

export default function OrderPage() {
  return <OrderCheckoutClient />;
}
