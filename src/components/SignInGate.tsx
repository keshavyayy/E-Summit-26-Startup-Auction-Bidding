import React, { useState } from 'react';
import { Eye, EyeOff, Gavel, KeyRound, ShieldCheck, Trophy, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function SignInGate() {
  const {
    signInWithGoogle,
    signInWithCredentials,
    submittingCredentials,
    authError,
  } = useAuth();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    await signInWithCredentials(username.trim(), password);
  };

  return (
    <div className="min-h-screen bg-[#161219] text-[#EEEAE2] flex flex-col justify-between px-6 py-10">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-11 h-11 rounded-lg bg-[#3B1B23] border border-[#C7B29C]/25 p-1 flex items-center justify-center shrink-0">
            <img
              src="/assets/aistudio/image-0__2__774b302c.png"
              alt="IEDC Innovation & Entrepreneurship Development Center logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <span className="font-display text-xl font-bold tracking-tight text-[#EEEAE2] whitespace-nowrap">
            Startup Auction ||| E-Summit
          </span>
        </div>
        <span className="hidden sm:inline text-xs text-[#C7B29C]">
          12 Teams · ₹10 Cr Starting Wallet · 122 Startup Lots
        </span>
      </div>

      <main className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center my-12">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-medium tracking-[0.18em] text-[#C7B29C]">
            INVESTORS&apos; TABLE · WHERE BOLD IDEAS MEET CALCULATED RISKS
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#EEEAE2] leading-[1.12]">
            Run a disciplined startup auction floor with sealed valuations.
          </h1>
          <p className="text-[15px] text-[#E5D7C5]/85 leading-relaxed max-w-xl">
            Manage sequential bidding across 122 startup ventures for 12 competing teams. Every bid validates team liquidity in real time, enforces ₹10 Lakh overbid penalties automatically, and keeps hidden credit scores sealed until final reveal.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5 border-t border-[#C7B29C]/20">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#F2F5D8] font-semibold text-sm">
                <Wallet className="w-4 h-4 text-[#9B6471]" aria-hidden="true" />
                <span>₹10 Cr Purse</span>
              </div>
              <p className="text-xs text-[#C7B29C] leading-relaxed">
                Each of the 12 teams begins with ₹10 Cr and automated overbid enforcement.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#F2F5D8] font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 text-[#9B6471]" aria-hidden="true" />
                <span>Sealed Credit Scores</span>
              </div>
              <p className="text-xs text-[#C7B29C] leading-relaxed">
                Valuation scores stay strictly isolated on the server during bidding and live standings.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#F2F5D8] font-semibold text-sm">
                <Trophy className="w-4 h-4 text-[#9B6471]" aria-hidden="true" />
                <span>Final Score Reveal</span>
              </div>
              <p className="text-xs text-[#C7B29C] leading-relaxed">
                Unseal hidden credit scores on demand to rank portfolios and capital efficiency.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-[#1E161F] border border-[#6C2933]/45 rounded-xl p-8 space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-[#6C2933] text-[#F2F5D8] flex items-center justify-center shrink-0">
                <Gavel className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#EEEAE2]">
                  Auction Desk Sign-In
                </h2>
                <p className="text-xs text-[#C7B29C] mt-0.5">
                  Organizers get full controls; other Google accounts enter live view-only mode.
                </p>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-[#3B1B23] border border-red-400/50 text-sm text-red-100"
              >
                {authError}
              </div>
            )}

            {/* Google / Gmail Sign-In */}
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={submittingCredentials}
              className="w-full min-h-[44px] px-5 py-3 bg-[#6C2933] hover:bg-[#7E313D] text-[#F2F5D8] font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.24-.93 2.29-1.97 2.99v2.48h3.19c1.86-1.72 2.94-4.25 2.94-7.24 0-.42-.04-.82-.25-1.21z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 22c2.65 0 4.88-.88 6.51-2.38l-3.19-2.48c-.88.59-2.01.94-3.32.94-2.56 0-4.72-1.73-5.5-4.05H3.38v2.55C5 19.79 8.33 22 12.17 22z"
                />
                <path
                  fill="currentColor"
                  d="M6.67 14.03a5.96 5.96 0 0 1 0-3.82V7.66H3.38a9.99 9.99 0 0 0 0 8.92l3.29-2.55z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 5.92c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.98 14.82 2 12.17 2 8.33 2 5 4.21 3.38 7.66l3.29 2.55c.78-2.32 2.94-4.29 5.5-4.29z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-[#C7B29C]/20" />
              <span className="shrink mx-3 text-[11px] font-medium uppercase tracking-wider text-[#9B6471]">
                or user id &amp; password
              </span>
              <div className="flex-grow border-t border-[#C7B29C]/20" />
            </div>

            {/* User ID & Password Login */}
            <form onSubmit={handleCredentialSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-username"
                  className="block text-xs font-medium text-[#E5D7C5]"
                >
                  User ID
                </label>
                <input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter user ID"
                  disabled={submittingCredentials}
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#161219] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] placeholder:text-[#9B6471] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40 transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[#E5D7C5]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    disabled={submittingCredentials}
                    className="w-full min-h-[42px] pl-3.5 pr-10 py-2 bg-[#161219] border border-[#C7B29C]/25 rounded-lg text-sm text-[#EEEAE2] placeholder:text-[#9B6471] focus:outline-none focus:border-[#F2F5D8]/70 focus:ring-2 focus:ring-[#6C2933]/40 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#C7B29C] hover:text-[#EEEAE2] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  submittingCredentials || !username.trim() || !password
                }
                className="w-full min-h-[44px] px-5 py-2.5 bg-[#2B1721] hover:bg-[#3B1B23] text-[#F2F5D8] border border-[#C7B29C]/30 font-medium text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5D8]"
              >
                <KeyRound className="w-4 h-4" aria-hidden="true" />
                <span>
                  {submittingCredentials ? 'Signing In...' : 'Sign in with User ID'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-[#9B6471]">
        Startup Auction ||| E-Summit · IEDC Innovation &amp; Entrepreneurship Development Center
      </footer>
    </div>
  );
}
