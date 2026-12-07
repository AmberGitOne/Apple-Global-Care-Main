import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in · Apple Globalcare CRM",
};

export default function LoginPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f4f6f9",
        padding: 24,
      }}
    >
      {/* LoginForm reads the ?from= query param via useSearchParams(), which
          requires a Suspense boundary during static rendering — without it,
          `next build` fails with a "missing Suspense boundary" build error. */}
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
