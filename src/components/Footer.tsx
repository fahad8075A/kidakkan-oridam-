import Link from "next/link";
import { BRAND_NAME } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[#EEEEEE] bg-white pb-24 md:pb-0">
      <div className="mx-auto max-w-[1280px] px-5 py-12 md:px-14">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-3">
            <div className="text-[18px] font-extrabold uppercase tracking-tight text-[#C81E32]">
              {BRAND_NAME}
            </div>
            <p className="text-sm leading-relaxed text-[#6B6B6B]">
              Spare bedrooms in lived-in homes across Kerala, and roommates who
              fit how you live. No broker fees.
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-bold text-[#171717]">Discover</div>
            <ul className="space-y-2 text-[#6B6B6B]">
              <li>
                <Link href="/explore" className="hover:text-[#C81E32]">
                  Explore rooms
                </Link>
              </li>
              <li>
                <Link href="/roommates" className="hover:text-[#C81E32]">
                  Find roommates
                </Link>
              </li>
              <li>
                <Link href="/post" className="hover:text-[#C81E32]">
                  Post a room
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-[#C81E32]">
                  How it works
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-bold text-[#171717]">Popular cities</div>
            <ul className="space-y-2 text-[#6B6B6B]">
              {["Kozhikode", "Kochi", "Malappuram", "Thrissur", "Thiruvananthapuram"].map(
                (city) => (
                  <li key={city}>
                    <Link
                      href={`/explore?city=${encodeURIComponent(city)}`}
                      className="hover:text-[#C81E32]"
                    >
                      Rooms in {city}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="font-bold text-[#171717]">Account</div>
            <ul className="space-y-2 text-[#6B6B6B]">
              <li>
                <Link href="/auth" className="hover:text-[#C81E32]">
                  Login · Sign up
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#C81E32]">
                  My dashboard
                </Link>
              </li>
              <li>
                <Link href="/messages" className="hover:text-[#C81E32]">
                  Messages
                </Link>
              </li>
              <li>
                <Link href="/dashboard?tab=favourites" className="hover:text-[#C81E32]">
                  Saved rooms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#EEEEEE] pt-6 text-xs text-[#6B6B6B] sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} {BRAND_NAME}. Shared living in Kerala.</span>
          <span>Installable PWA · Secure session authentication</span>
        </div>
      </div>
    </footer>
  );
}
