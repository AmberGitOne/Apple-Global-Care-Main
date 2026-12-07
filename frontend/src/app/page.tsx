import { redirect } from "next/navigation";

// The CRM's home/default screen is "command" (Command Centre). Redirect the bare
// root path there so every screen — including the landing one — has its own real URL.
export default function RootPage() {
  redirect("/command");
}
