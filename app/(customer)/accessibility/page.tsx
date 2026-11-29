import Link from "next/link";
import { AccessibilityControls } from "@/components/AccessibilityControls";
import { Alert, Container, PageHeader } from "@/components/ui";
import { toContact } from "@/lib/accessibility";
import { getSetting } from "@/lib/catalog";
import { formatDateHe } from "@/lib/pricing";

export const metadata = { title: "הצהרת נגישות" };

/**
 * Accessibility statement per Regulation 35ה of the Equal Rights for Persons with Disabilities
 * (Service Accessibility Adjustments) Regulations, 2013, and Israeli Standard 5568 (level AA).
 * Contact details come from the admin settings so the owner can keep them current.
 */
export default async function AccessibilityStatementPage() {
  const [name, phone, email, updated] = await Promise.all([
    getSetting<string>("accessibility_coordinator_name", ""),
    getSetting<string>("accessibility_phone", ""),
    getSetting<string>("accessibility_email", ""),
    getSetting<string>("accessibility_updated_at", ""),
  ]);
  const contact = toContact({ name, phone, email, updated });

  return (
    <main>
      <PageHeader title="הצהרת נגישות" subtitle={`עודכן לאחרונה: ${formatDateHe(contact.updatedAt)}`} />
      <Container className="max-w-3xl space-y-6 py-6 leading-relaxed">
        <section className="card space-y-3 p-5 md:p-7">
          <h2 className="font-display text-2xl font-bold">המחויבות שלנו לנגישות</h2>
          <p>
            אנו רואים חשיבות רבה במתן שירות שוויוני לכלל הלקוחות, ופועלים כדי שהאתר יהיה נגיש ונוח לשימוש גם לאנשים עם מוגבלות. ההנגשה
            נעשית בהתאם לחוק שוויון זכויות לאנשים עם מוגבלות, התשנ״ח-1998, ולתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות
            לשירות), התשע״ג-2013.
          </p>
        </section>

        <section className="card space-y-3 p-5 md:p-7" aria-labelledby="level">
          <h2 id="level" className="font-display text-2xl font-bold">
            רמת הנגישות והתקן
          </h2>
          <p>
            האתר מותאם לדרישות <strong>תקן ישראלי 5568</strong> (קווים מנחים לנגישות תכנים באינטרנט), המבוסס על הנחיות{" "}
            <span dir="ltr">WCAG 2.0</span>, ברמת <strong dir="ltr">AA</strong>. ההתאמות בוצעו במהלך פיתוח האתר ונבדקו על ידי צוות הפיתוח.
          </p>
          <Alert>האתר טרם נבדק על ידי מורשה נגישות שירות. אם נתקלתם ברכיב שאינו נגיש — נשמח לשמוע (פרטים למטה) ונטפל בו.</Alert>
        </section>

        <section className="card space-y-3 p-5 md:p-7" aria-labelledby="done">
          <h2 id="done" className="font-display text-2xl font-bold">
            התאמות הנגישות שבוצעו באתר
          </h2>
          <ul className="list-disc space-y-1.5 ps-5">
            <li>האתר כתוב בעברית, מוגדר כשפת העמוד ובכיווניות מימין לשמאל, לתמיכה נכונה בקוראי מסך.</li>
            <li>מבנה עמודים עקבי עם כותרות היררכיות, אזורי ניווט מסומנים וקישור „דילוג לתוכן הראשי” בתחילת כל עמוד.</li>
            <li>ניווט מלא באמצעות מקלדת, עם סימון מיקוד בולט לכל רכיב פעיל.</li>
            <li>כל שדות הטפסים מלווים בתוויות, ושדות חובה מסומנים. הודעות שגיאה ואישור מוקראות אוטומטית לקוראי מסך.</li>
            <li>לכל איור ותמונה של מוצר יש תיאור טקסטואלי.</li>
            <li>ניגודיות צבעים בין טקסט לרקע לפי דרישות רמה AA, וגודל אזורי לחיצה מותאם למסכי מגע.</li>
            <li>האתר מותאם לתצוגה בטלפון, בטאבלט ובמחשב, ותומך בהגדלת טקסט ובזום של הדפדפן ללא גלילה אופקית.</li>
            <li>כיבוד הגדרת „הפחתת תנועה” של מערכת ההפעלה, ואפשרות לעצור אנימציות.</li>
            <li>המחיר והזמינות מוצגים כטקסט, ושלבי ההזמנה מסומנים בסרגל התקדמות נגיש.</li>
          </ul>
        </section>

        <section className="card space-y-4 p-5 md:p-7" aria-labelledby="how">
          <h2 id="how" className="font-display text-2xl font-bold">
            איך להשתמש באפשרויות הנגישות
          </h2>
          <ul className="list-disc space-y-1.5 ps-5">
            <li>
              מעבר בין רכיבים: <kbd className="rounded border border-line bg-surface-low px-1.5">Tab</kbd> קדימה,{" "}
              <kbd className="rounded border border-line bg-surface-low px-1.5">Shift+Tab</kbd> אחורה. הפעלה:{" "}
              <kbd className="rounded border border-line bg-surface-low px-1.5">Enter</kbd> או{" "}
              <kbd className="rounded border border-line bg-surface-low px-1.5">רווח</kbd>.
            </li>
            <li>בלחיצה הראשונה על Tab בכל עמוד יופיע קישור לדילוג ישיר לתוכן הראשי.</li>
            <li>להגדלת כל התוכן אפשר גם להשתמש בזום של הדפדפן (Ctrl ו־+).</li>
          </ul>
          <h3 className="pt-2 text-lg font-semibold">התאמות תצוגה</h3>
          <AccessibilityControls />
        </section>

        <section className="card space-y-3 p-5 md:p-7" aria-labelledby="limits">
          <h2 id="limits" className="font-display text-2xl font-bold">
            רכיבים שייתכן שאינם נגישים במלואם
          </h2>
          <ul className="list-disc space-y-1.5 ps-5">
            <li>
              <strong>דף התשלום</strong> מופעל על ידי ספק סליקה חיצוני. נגישותו באחריות הספק; אם נתקלתם בקושי בתשלום, ניתן להשלים את
              ההזמנה בטלפון.
            </li>
            <li>
              <strong>העוזר הקולי</strong> („דברו איתנו”) הוא ערוץ נוסף ולא חובה. השיחה מוצגת גם בכתב, וכל מה שאפשר לעשות דרכו אפשר לעשות
              גם באתר עצמו.
            </li>
            <li>
              <strong>תמונות מוצרים</strong> שמעלה בעל העסק כוללות את שם המוצר כתיאור; ייתכן שחלקן לא יכללו תיאור מפורט של המראה.
            </li>
          </ul>
        </section>

        <section className="card space-y-3 p-5 md:p-7" aria-labelledby="alt">
          <h2 id="alt" className="font-display text-2xl font-bold">
            דרכים חלופיות לקבלת השירות
          </h2>
          <p>
            אם אינכם יכולים להשתמש באתר או בחלק ממנו, ניתן לקבל מידע על הציוד, לבדוק זמינות ולבצע הזמנה גם בטלפון או בדוא״ל, בפרטים
            שלמטה.
          </p>
        </section>

        <section className="card space-y-3 border-brand/40 p-5 md:p-7" aria-labelledby="contact">
          <h2 id="contact" className="font-display text-2xl font-bold">
            פניות בנושא נגישות
          </h2>
          <p>נתקלתם בבעיית נגישות, או שאתם צריכים התאמה מסוימת? נשמח לשמוע ולטפל בכך.</p>
          {contact.complete ? (
            <dl className="grid gap-2 rounded-xl bg-surface-low p-4 sm:grid-cols-[auto_1fr] sm:gap-x-6">
              <dt className="font-semibold">רכז/ת נגישות</dt>
              <dd>{contact.coordinator}</dd>
              {contact.phone && (
                <>
                  <dt className="font-semibold">טלפון</dt>
                  <dd>
                    <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className="font-medium text-brand-deep underline">
                      {contact.phone}
                    </a>
                  </dd>
                </>
              )}
              {contact.email && (
                <>
                  <dt className="font-semibold">דוא״ל</dt>
                  <dd>
                    <a href={`mailto:${contact.email}`} dir="ltr" className="font-medium text-brand-deep underline">
                      {contact.email}
                    </a>
                  </dd>
                </>
              )}
            </dl>
          ) : (
            <Alert tone="error">פרטי הקשר לפניות נגישות יפורסמו כאן בקרוב.</Alert>
          )}
          <p className="text-sm text-ink-soft">
            כדי שנוכל לטפל בפנייה, נשמח אם תציינו את העמוד שבו נתקלתם בבעיה, תיאור קצר שלה, והדפדפן או הטכנולוגיה המסייעת שבה השתמשתם.
          </p>
        </section>

        <p className="text-center text-sm text-muted">
          הצהרה זו עודכנה לאחרונה ב־{formatDateHe(contact.updatedAt)}. ·{" "}
          <Link href="/" className="text-brand-deep underline">
            חזרה לדף הבית
          </Link>
        </p>
      </Container>
    </main>
  );
}
