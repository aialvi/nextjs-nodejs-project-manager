import { redirect } from "next/navigation";

export default function HomePage() {
  // Middleware will handle auth check and redirect
  // This is a fallback redirect
  redirect("/dashboard");
}
