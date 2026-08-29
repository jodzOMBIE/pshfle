"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Image from "next/image";
import { Screen, SketchButton } from "@/components/ui";

export default function InvitePage() {
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const [link, setLink] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const url = `${window.location.origin}/join/${code}`;
    setLink(url);
    void QRCode.toDataURL(url, {
      margin: 1,
      width: 640,
      color: { dark: "#171717", light: "#f8f7f2" },
    }).then(setQr);
  }, [code]);

  const message = `Join my PSHFL party — ${link}`;

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: "PSHFL", text: "Join my party", url: link });
      return;
    }
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  return (
    <Screen>
      <header className="flex items-center justify-between gap-2">
        <SketchButton size="sm" tone="ghost" onClick={() => router.back()}>
          ←
        </SketchButton>
        <h1 className="text-xl font-bold marker-underline">share room</h1>
        <span className="w-8" />
      </header>

      <div className="sketch flex flex-1 flex-col items-center justify-center gap-4 p-4">
        {qr ? (
          <Image
            src={qr}
            alt="QR code to join the party"
            width={220}
            height={220}
            unoptimized
            className="sketch h-[220px] w-[220px]"
          />
        ) : (
          <div className="h-[220px] w-[220px]" />
        )}
        <p className="text-3xl font-bold tracking-[0.35em]">{code}</p>
        <p className="max-w-full truncate text-xs text-ink/50">{link}</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`sms:?&body=${encodeURIComponent(message)}`}
          className="sketch sketch-press px-3 py-2 text-center text-sm font-semibold"
        >
          SMS
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent("PSHFL party")}&body=${encodeURIComponent(message)}`}
          className="sketch sketch-press px-3 py-2 text-center text-sm font-semibold"
        >
          Mail
        </a>
      </div>

      <SketchButton tone="hot" size="lg" onClick={() => void share()}>
        {copied ? "link copied!" : "share"}
      </SketchButton>
    </Screen>
  );
}
