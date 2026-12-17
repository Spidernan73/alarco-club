import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Brand } from "@/components/brand";

export function SiteFooter() {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");

  return (
    <footer className="mt-20 bg-navy-900 pb-24 text-white/70 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Brand light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">{t("about")}</p>
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">{t("club")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/offers" className="hover:text-white">{nav("offers")}</Link></li>
            <li><Link href="/suppliers" className="hover:text-white">{nav("suppliers")}</Link></li>
            <li><Link href="/join" className="hover:text-white">{nav("packages")}</Link></li>
            <li><Link href="/how-it-works" className="hover:text-white">{nav("howItWorks")}</Link></li>
            <li><Link href="/faq" className="hover:text-white">{t("faq")}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">{t("company")}</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link href="/for-business" className="hover:text-white">{t("forBusiness")}</Link></li>
            <li><Link href="/contact" className="hover:text-white">{t("contact")}</Link></li>
            <li><Link href="/legal/terms" className="hover:text-white">{t("terms")}</Link></li>
            <li><Link href="/legal/privacy" className="hover:text-white">{t("privacy")}</Link></li>
            <li><Link href="/legal/cookies" className="hover:text-white">{t("cookies")}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs sm:px-6">
          © 2026 ALARCO CLUB. {t("rights")}
        </p>
      </div>
    </footer>
  );
}
