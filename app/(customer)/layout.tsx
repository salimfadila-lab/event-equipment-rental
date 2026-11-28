import { BottomNav } from "@/components/BottomNav";
import { cartCount, readCart } from "@/lib/cart";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const cart = await readCart();
  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-24">
      {children}
      <BottomNav cartCount={cartCount(cart)} />
    </div>
  );
}
