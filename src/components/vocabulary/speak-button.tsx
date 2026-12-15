"use client";
import { Volume2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { speak } from "@/lib/speech";

export function SpeakButton({ text, label = "Putar suara" }: { text: string; label?: string }) {
  const [unsupported, setUnsupported] = useState(false);
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={unsupported ? "Suara Jepang tidak tersedia di browser ini" : label} title={unsupported ? "Suara Jepang tidak tersedia di browser ini" : label}
      onClick={() => setUnsupported(!speak(text, 0.9, () => setUnsupported(true)))} disabled={unsupported}>
      <Volume2 />
    </Button>
  );
}
