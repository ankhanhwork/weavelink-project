import { redirect } from "next/navigation";

// The About Dony page was removed by the owner (2026-12-20); old links land on the homepage.
export default function AboutPage() { redirect("/"); }
