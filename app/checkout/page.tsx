import type { Metadata } from "next";
import SimpleHeader from "@/components/SimpleHeader";
import CheckoutForm from "@/components/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout — Calder & Pine",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <>
      <SimpleHeader cart={false} />
      <main className="checkout marble">
        <CheckoutForm />
      </main>
    </>
  );
}
