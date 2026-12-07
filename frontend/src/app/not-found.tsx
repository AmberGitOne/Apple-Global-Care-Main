import Link from "next/link";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        fontFamily:
          '"Inter","SF Pro Text",-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif',
        color: "#0f1b2a",
        background: "#f4f6f9",
        textAlign: "center",
        padding: 24,
      }}
    >
      <div style={{ fontSize: 15, fontWeight: 600 }}>That screen doesn&apos;t exist</div>
      <div style={{ fontSize: 13, color: "#55637a" }}>
        Check the link, or head back to the Command Centre.
      </div>
      <Link
        href="/command"
        style={{
          marginTop: 8,
          display: "inline-flex",
          height: 32,
          alignItems: "center",
          padding: "0 16px",
          borderRadius: 7,
          background: "#1d4ed8",
          color: "#fff",
          fontSize: 12.5,
          fontWeight: 500,
        }}
      >
        Go to Command Centre
      </Link>
    </div>
  );
}
