import { BottomNav } from "@/components/BottomNav";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { VoiceAssistant } from "@/components/VoiceAssistant";
import { DemoBanner } from "@/components/ui";
import { cartCount, readCart } from "@/lib/cart";
import { isDemo } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const cart = await readCart();
  let signedIn = false;
  if (!isDemo()) {
    const supabase = await createClient();
    signedIn = Boolean((await supabase.auth.getUser()).data.user);
  }
  const count = cartCount(cart);

  return (
    <div className="flex min-h-dvh flex-col">
      {isDemo() && <DemoBanner />}
      <SiteHeader cartCount={count} signedIn={signedIn} />
      <div id="main-content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </div>
      <SiteFooter />
      <BottomNav cartCount={count} />
      <VoiceAssistant />
    </div>
  );
}
