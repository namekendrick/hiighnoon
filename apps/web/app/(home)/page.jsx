import { Homepage } from "@/app/(home)/_components/homepage";

/** Guests see the homepage here; the proxy sends signed-in operators to their account. */
export default function LandingPage() {
  return <Homepage />;
}
