import React from 'react';
import { Loader2 } from 'lucide-react';

export default function RootPage() {
  return (
    <main className="min-h-screen bg-industrial-bg flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={36} className="animate-spin text-industrial-blue" />
        <span className="text-xs uppercase tracking-wider text-industrial-muted font-bold animate-pulse">
          Initializing monitoring link...
        </span>
      </div>
    </main>
  );
}
