import Link from "next/link";
import { Home, MessageSquare, Search, ShieldCheck, UserCheck } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function HowItWorksPage() {
  const seekerSteps = [
    {
      icon: Search,
      title: "1. Search smartly",
      desc: "Filter shared homes across Kozhikode, Kochi, Malappuram, Thrissur, Trivandrum and Kannur by budget, gender, furnishing, food preference and amenities.",
    },
    {
      icon: UserCheck,
      title: "2. Send a join request",
      desc: "Introduce yourself briefly with your preferred move-in date. Exact addresses stay private until the host accepts your request.",
    },
    {
      icon: MessageSquare,
      title: "3. Chat and visit",
      desc: "Use built-in secure messaging to ask questions, plan a walkthrough, and confirm utility splits before moving in.",
    },
  ];

  return (
    <div className="mx-auto max-w-[1080px] px-5 py-10 md:px-14">
      <div className="hero-gradient mb-10 rounded-[28px] p-8 md:p-12">
        <div className="max-w-2xl space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#C81E32]">
            How {BRAND_NAME} works
          </div>
          <h1 className="text-[30px] font-bold leading-tight text-[#171717] md:text-[42px]">
            Shared living without the guesswork or broker fees.
          </h1>
          <p className="text-sm text-[#6B6B6B] md:text-base">
            We connect people with spare bedrooms directly to respectful
            roommates who fit their budget, schedule, and house rules.
          </p>
        </div>
      </div>

      <ScrollReveal className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-3">
        {seekerSteps.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.title} className="card-surface space-y-3 p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0F1] text-[#C81E32]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-lg font-bold text-[#171717]">{s.title}</h2>
              <p className="text-sm leading-relaxed text-[#6B6B6B]">{s.desc}</p>
            </div>
          );
        })}
      </ScrollReveal>

      <ScrollReveal className="card-surface grid grid-cols-1 gap-6 p-7 md:grid-cols-2 md:p-10">
        <div className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0F1] text-[#C81E32]">
            <Home className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold text-[#171717]">Listing a spare room?</h2>
          <p className="text-sm leading-relaxed text-[#6B6B6B]">
            Our guided 7-step form walks you through location, occupancy, rent,
            deposit, roommate preferences, house rules, and photos in under three
            minutes. Pause or mark filled anytime from your dashboard.
          </p>
          <Link href="/post" className="btn-primary mt-2">
            Post your room
          </Link>
        </div>

        <div className="space-y-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFF0F1] text-[#C81E32]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold text-[#171717]">Safety first</h2>
          <ul className="space-y-2 text-sm text-[#6B6B6B]">
            <li>• Exact street addresses stay hidden until you accept a request.</li>
            <li>• Meet in person or via video walkthrough before paying any deposit.</li>
            <li>• Verified host badges are reviewed by our admin team.</li>
            <li>• All messages and accounts are protected by secure sessions.</li>
          </ul>
        </div>
      </ScrollReveal>
    </div>
  );
}
