"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { IScannerControls } from "@zxing/browser";
import Button from "@/components/ui/Button";

export default function ScannerClient() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const router = useRouter();
  const [status, setStatus] = useState<"starting" | "scanning" | "error" | "found">("starting");
  const [errorMsg, setErrorMsg] = useState("");
  const [manualId, setManualId] = useState("");

  useEffect(() => {
    let cancelled = false;

    // The barcode library is large, so it is fetched only when the camera starts.
    import("@zxing/browser")
      .then(({ BrowserMultiFormatReader }) => new BrowserMultiFormatReader().decodeFromVideoDevice(undefined, videoRef.current!, (result, err, controls) => {
        controlsRef.current = controls;
        if (cancelled) return;
        if (result) {
          setStatus("found");
          controls.stop();
          const text = result.getText().trim();
          // Newer labels (equipment/reagent/location, and re-printed sample
          // labels) encode the full app path directly, e.g.
          // "/inventory/equipment/abc123". Older sample labels just encode
          // the bare Sample ID, so fall back to the sample route for those.
          // A protocol-relative value ("//evil.com") must not be treated as
          // an internal path — Next's router would otherwise navigate off-app.
          if (text.startsWith("//")) {
            router.push(`/samples/${encodeURIComponent(text)}`);
          } else if (text.startsWith("/")) {
            router.push(text);
          } else {
            router.push(`/samples/${encodeURIComponent(text)}`);
          }
        }
      }))
      .then((controls) => {
        // Left the page while the camera was still starting.
        if (cancelled) controls.stop();
        else setStatus("scanning");
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setStatus("error");
        const raw = e instanceof Error ? e.message : "";
        if (/permission|denied|notallowed/i.test(raw)) {
          setErrorMsg("Camera permission was denied. Allow camera access in your browser settings, then try again.");
        } else if (/notreadable|inuse|track/i.test(raw)) {
          setErrorMsg("The camera is in use by another app. Close it and try again.");
        } else if (/notfound|no camera|no camera/i.test(raw)) {
          setErrorMsg("No camera was found on this device. Use manual entry below.");
        } else {
          setErrorMsg("Camera unavailable. Use manual entry below.");
        }
      });

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
    };
  }, [router]);

  const cornerColor = status === "found" ? "var(--color-ok-solid)" : "var(--color-brand-500)";

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6 py-8 mx-3.5 mt-3.5 mb-2.5 pb-bottom-nav bg-ink-900 rounded-card">
      <div
        className={`relative w-[232px] h-[232px] rounded-card overflow-hidden bg-white/[0.04] ${
          status === "scanning" ? "frame-glow" : ""
        }`}
      >
        <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
        <Corner pos="tl" color={cornerColor} />
        <Corner pos="tr" color={cornerColor} />
        <Corner pos="bl" color={cornerColor} />
        <Corner pos="br" color={cornerColor} />
        {status === "scanning" && (
          <div
            className="scan-line absolute left-5 right-5 h-[2px]"
            style={{ background: "var(--color-brand-500)", boxShadow: "0 0 14px rgba(43,141,184,0.9)" }}
          />
        )}
        {status === "found" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/35">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <span className="success-ring-burst" />
              <div className="success-pop relative z-10 w-14 h-14 rounded-full bg-ok-solid flex items-center justify-center shadow-[0_4px_16px_rgba(40,167,69,0.5)]">
                <CheckIcon />
              </div>
            </div>
          </div>
        )}
      </div>

      <div
        key={status}
        className={`text-center text-body leading-relaxed ${
          status === "found" ? "pop-in text-[#6EE7A8] font-semibold" : "text-ink-300"
        } ${status === "error" ? "shake-x" : ""}`}
      >
        {status === "starting" && "Requesting camera access…"}
        {status === "scanning" && (
          <>
            Hold the barcode or QR label inside the frame.
            <br />
            Scanning works offline.
          </>
        )}
        {status === "found" && "Got it — opening…"}
        {status === "error" && (errorMsg || "Camera unavailable. Use manual entry below.")}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manualId.trim()) router.push(`/samples/${manualId.trim()}`);
        }}
        className="w-full flex flex-col gap-2.5"
      >
        <input
          type="text"
          value={manualId}
          onChange={(e) => setManualId(e.target.value)}
          placeholder="Enter Sample ID e.g. LAB-24-0143"
          className="text-body px-4 py-3.5 rounded-control border border-white/15 bg-white/10 text-action-fg placeholder:text-[#8C97A6]"
        />
        <Button type="submit">Look Up Sample ID</Button>
      </form>
    </div>
  );
}

type CornerPos = "tl" | "tr" | "bl" | "br";

/** Corner border color transitions to green once a code is found. */
function Corner({ pos, color }: { pos: CornerPos; color: string }) {
  const border = `3.5px solid ${color}`;
  const styles: Record<CornerPos, React.CSSProperties> = {
    tl: { top: 0, left: 0, borderTop: border, borderLeft: border, borderRadius: "14px 0 0 0" },
    tr: { top: 0, right: 0, borderTop: border, borderRight: border, borderRadius: "0 14px 0 0" },
    bl: { bottom: 0, left: 0, borderBottom: border, borderLeft: border, borderRadius: "0 0 0 14px" },
    br: { bottom: 0, right: 0, borderBottom: border, borderRight: border, borderRadius: "0 0 14px 0" },
  };
  return <div className="absolute w-[38px] h-[38px] transition-colors duration-300" style={styles[pos]} />;
}

function CheckIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--color-action-fg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}
