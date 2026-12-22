import { cookies } from "next/headers";

// One-time success message, shown by <Toaster/>. A cookie survives the
// redirect that many actions end with. Never put anything private in it.
export async function flash(message: string) {
  (await cookies()).set("flash", message, { path: "/", maxAge: 30, sameSite: "lax" });
}
