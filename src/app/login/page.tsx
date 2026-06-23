'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Cpu, Lock, Mail, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }

      router.refresh();
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during sign in.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-industrial-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background glowing design elements */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-industrial-blue/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-industrial-green/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Branding header */}
        <div className="flex flex-col items-center mb-8">
          <div className="bg-industrial-card border border-industrial-border w-14 h-14 rounded-2xl flex items-center justify-center text-industrial-blue shadow-lg shadow-industrial-blue/5 mb-4 glow-green">
            <Cpu size={28} />
          </div>
          <h1 className="text-xl font-bold tracking-wider text-industrial-text uppercase text-center">IoT Server Room Monitor</h1>
          <p className="text-xs text-industrial-muted text-center mt-1">Sistem Monitoring Suhu & Kebisingan Berbasis ESP32</p>
        </div>

        {/* Login form card */}
        <Card className="border-industrial-border/60 bg-industrial-card/50 backdrop-blur-md">
          <CardHeader>
            <CardTitle className="text-lg text-industrial-text">Administrator Login</CardTitle>
            <CardDescription>Enter credentials to access the telemetry dashboard.</CardDescription>
          </CardHeader>
          
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {error && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg border border-industrial-red/20 bg-industrial-red-dim text-industrial-red text-xs">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Email field */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-industrial-muted uppercase">Email Address</label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-industrial-muted" />
                  <Input
                    type="email"
                    placeholder="admin@server.local"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    disabled={isLoading}
                    required
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-industrial-muted uppercase">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-industrial-muted" />
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    disabled={isLoading}
                    required
                  />
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-4">
              <Button type="submit" className="w-full font-bold cursor-pointer" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 size={16} className="animate-spin mr-2" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>
              
              {/* Credentials hint */}
              <div className="w-full p-3 rounded-lg border border-industrial-border bg-industrial-card/30 text-[11px] text-industrial-muted">
                <span className="font-semibold text-industrial-text">Default Credentials:</span>
                <div className="flex justify-between mt-1.5">
                  <span>Email: <code className="text-industrial-blue">admin@server.local</code></span>
                  <span>Pass: <code className="text-industrial-blue">adminpassword123</code></span>
                </div>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </main>
  );
}
