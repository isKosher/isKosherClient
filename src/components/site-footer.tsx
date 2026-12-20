import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function SiteFooter() {
  return (
    <footer id="contact-Us" className="mt-16 bg-primary text-primary-foreground [--ring:var(--gold-light)]">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm space-y-3">
          <Logo size="sm" tone="inverse" />
          <p className="text-sm leading-relaxed text-primary-foreground/80">
            מדריך המסעדות הכשרות של ישראל — פרטי הכשרות, הגוף המשגיח והתעודה במקום אחד.
          </p>
          <p className="text-xs leading-relaxed text-primary-foreground/65">
            המידע באתר נמסר על ידי בעלי העסקים ומתעדכן מעת לעת. לפני הזמנה, יש לוודא שתעודת הכשרות המוצגת בעסק תואמת
            למידע באתר ושהיא בתוקף.
          </p>
        </div>

        <nav aria-label="גילוי">
          <h2 className="mb-3 text-sm font-semibold text-gold-light">גילוי</h2>
          <ul className="space-y-2 text-sm text-primary-foreground/80">
            <li>
              <Link className="hover:text-primary-foreground hover:underline underline-offset-4" href="/">
                חיפוש מסעדות
              </Link>
            </li>
            <li>
              <Link className="hover:text-primary-foreground hover:underline underline-offset-4" href="/?tab=location">
                מסעדות קרובות אליי
              </Link>
            </li>
            <li>
              <Link className="hover:text-primary-foreground hover:underline underline-offset-4" href="/?tab=filter">
                סינון לפי כשרות וסוג אוכל
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="בעלי עסקים">
          <h2 className="mb-3 text-sm font-semibold text-gold-light">בעלי עסקים</h2>
          <ul className="space-y-2 text-sm text-primary-foreground/80">
            <li>
              <Link className="hover:text-primary-foreground hover:underline underline-offset-4" href="/login">
                כניסה לניהול העסק
              </Link>
            </li>
            <li>
              <Link className="hover:text-primary-foreground hover:underline underline-offset-4" href="/dashboard/create-business">
                הוספת עסק חדש
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-primary-foreground/10">
        <div className="container flex flex-col gap-1 py-5 text-xs text-primary-foreground/65 sm:flex-row sm:items-center sm:justify-between">
          <span dir="ltr" className="self-start sm:self-auto">
            © isKosher
          </span>
          <span>נתוני מפה: © OpenStreetMap</span>
        </div>
      </div>
    </footer>
  );
}
