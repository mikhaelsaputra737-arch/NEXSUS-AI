"use client";

import * as React from "react";
import { ImageIcon, Loader2, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useChatStore } from "@/store/chat-store";
import { cn } from "@/lib/utils";

const SIZES = [
  { value: "1024x1024", label: "Persegi · 1024×1024" },
  { value: "1344x768", label: "Lanskap · 1344×768" },
  { value: "768x1344", label: "Potret · 768×1344" },
  { value: "1440x720", label: "Lebar · 1440×720" },
  { value: "1152x864", label: "Lanskap · 1152×864" },
  { value: "864x1152", label: "Potret · 864×1152" },
];

export function ImageGenDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const generateImage = useChatStore((s) => s.generateImage);
  const generating = useChatStore((s) => s.generatingImage);

  const [prompt, setPrompt] = React.useState("");
  const [size, setSize] = React.useState("1024x1024");

  const submit = async () => {
    const clean = prompt.trim();
    if (!clean || generating) return;
    setPrompt("");
    onOpenChange(false);
    await generateImage(clean, size);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="nexora-glass max-w-md gap-0 border-border p-0">
        <DialogHeader className="border-b border-border px-5 py-4">
          <DialogTitle className="flex items-center gap-2 text-base">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ImageIcon className="size-4" />
            </span>
            Generasi Gambar AI
          </DialogTitle>
          <DialogDescription className="text-xs">
            Buat gambar dari deskripsi teks menggunakan model generasi gambar.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 p-5">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Deskripsi gambar
            </label>
            <textarea
              autoFocus
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  submit();
                }
              }}
              placeholder="Contoh: Pemandangan kota futuristik saat senja, gaya sinematik, pencahayaan dramatis…"
              rows={4}
              className="scrollbar-thin w-full resize-none rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm outline-none transition-colors focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Ukuran
            </label>
            <Select value={size} onValueChange={setSize}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SIZES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={generating}
            >
              <X className="size-4" />
              Batal
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={submit}
              disabled={!prompt.trim() || generating}
            >
              {generating ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {generating ? "Membuat…" : "Buat gambar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
