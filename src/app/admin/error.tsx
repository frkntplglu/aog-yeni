"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return <div className="grid min-h-dvh place-items-center bg-ink p-8 text-bone"><div><h1 className="text-2xl">Siparişler yüklenemedi.</h1><p className="mt-3 text-mist">Veritabanı bağlantısını kontrol edip tekrar dene.</p><button onClick={reset} className="mt-6 bg-volt px-5 py-3 text-ink">Tekrar dene</button></div></div>;
}
