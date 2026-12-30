"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

interface RoomOption {
  id: string;
  roomNumber: string;
  roomType: string;
  monthlyRentPaise: number;
}

export function EnquiryForm({
  rooms = [],
  defaultRoomId = "",
}: {
  rooms?: RoomOption[];
  defaultRoomId?: string;
}) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [roomId, setRoomId] = useState(defaultRoomId);
  const [expectedMoveIn, setExpectedMoveIn] = useState("");
  const [occupantCount, setOccupantCount] = useState(1);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mobile,
          email,
          roomId,
          expectedMoveIn,
          occupantCount,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to submit enquiry");
      } else {
        setSubmitted(true);
        setName("");
        setMobile("");
        setEmail("");
        setMessage("");
      }
    } catch {
      setError("Network error while submitting enquiry.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
        <h3 className="mt-3 text-lg font-semibold text-slate-900 dark:text-slate-50">
          Enquiry Submitted
        </h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Thank you for your interest in Sky Building. If everything looks good as per the owner&apos;s requirements, the owner will contact you directly on your mobile number.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="mt-4 rounded-lg border border-slate-200 dark:border-[#1E3355] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-500">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Mobile Number *
          </label>
          <input
            type="tel"
            required
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Email (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Preferred Room
          </label>
          <select
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          >
            <option value="">Any available room</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.roomNumber} — {r.roomType} (₹{(r.monthlyRentPaise / 100).toLocaleString("en-IN")}/mo)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Expected Move-in Date
          </label>
          <input
            type="date"
            value={expectedMoveIn}
            onChange={(e) => setExpectedMoveIn(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            How many people will stay? *
          </label>
          <input
            type="number"
            min={1}
            max={10}
            required
            value={occupantCount}
            onChange={(e) => setOccupantCount(Number(e.target.value) || 1)}
            className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
          Message
        </label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about your requirements or preferred visit timing..."
          className="w-full rounded-lg border border-slate-200 dark:border-[#1E3355] bg-white dark:bg-[#06122D] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-sky-500 focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 dark:bg-[#00BFFF] px-5 py-3 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 disabled:opacity-60"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {loading ? "Submitting..." : "Submit Enquiry"}
      </button>
    </form>
  );
}
