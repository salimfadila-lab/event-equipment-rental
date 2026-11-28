import Link from "next/link";
import { SparkIcon } from "@/components/icons";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-4">
      <Link href="/" className="mb-6 flex items-center justify-center gap-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-deep text-white">
          <SparkIcon />
        </span>
        <span className="text-lg font-bold">השכרת ציוד לאירועים</span>
      </Link>
      <div className="card p-6">{children}</div>
    </main>
  );
}
