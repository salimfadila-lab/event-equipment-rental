import Link from "next/link";
import { UserIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui";

/** Account pages need the database; in preview mode explain instead of erroring. */
export function DemoAccountNotice() {
  return (
    <EmptyState
      icon={<UserIcon className="h-8 w-8" />}
      title="האזור האישי עוד לא פעיל"
      text="התחברות, הזמנות ומעקב סטטוס יפעלו לאחר חיבור מסד הנתונים. בינתיים אפשר לעיין בקטלוג ולהרכיב סל."
      action={
        <Link href="/catalog" className="btn-brand">
          לקטלוג
        </Link>
      }
    />
  );
}
