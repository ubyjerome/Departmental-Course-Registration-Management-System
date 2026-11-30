import React, { useState } from 'react';
import { 
  Database, 
  Key, 
  ShieldCheck, 
  ExternalLink, 
  Check, 
  Copy, 
  X, 
  Info,
  Server,
  ArrowRight
} from 'lucide-react';
import { SUPABASE_CONFIG, SUPABASE_SQL_SCHEMA } from '../lib/supabase-schema';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseGuideModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'status' | 'schema' | 'architecture'>('status');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopySchema = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#166534] bg-[#14532D] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#166534] text-[#DCFCE7] flex items-center justify-center border border-green-500/30">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Supabase PostgreSQL Architecture & Defense Guide</h2>
              <p className="text-xs text-green-100">
                Department of Computer Science • IT Defense Technical Specifications
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-green-200 hover:text-white hover:bg-[#166534] transition"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab navigation */}
        <div className="flex border-b border-[#DCFCE7] bg-[#F0FDF4] px-6 gap-6 text-sm font-medium">
          <button
            onClick={() => setActiveTab('status')}
            className={`py-3 border-b-2 flex items-center gap-2 transition ${
              activeTab === 'status' 
                ? 'border-[#14532D] text-[#14532D] font-bold' 
                : 'border-transparent text-slate-600 hover:text-[#166534]'
            }`}
          >
            <Server className="w-4 h-4" />
            1. Current Configuration Status
          </button>
          <button
            onClick={() => setActiveTab('schema')}
            className={`py-3 border-b-2 flex items-center gap-2 transition ${
              activeTab === 'schema' 
                ? 'border-[#14532D] text-[#14532D] font-bold' 
                : 'border-transparent text-slate-600 hover:text-[#166534]'
            }`}
          >
            <Database className="w-4 h-4" />
            2. PostgreSQL Relational DDL
          </button>
          <button
            onClick={() => setActiveTab('architecture')}
            className={`py-3 border-b-2 flex items-center gap-2 transition ${
              activeTab === 'architecture' 
                ? 'border-[#14532D] text-[#14532D] font-bold' 
                : 'border-transparent text-slate-600 hover:text-[#166534]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            3. Frontend-to-Database Flow
          </button>
        </div>

        {/* Content area */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'status' && (
            <div className="space-y-6">
              {/* Honest Status Banner */}
              <div className="p-4 rounded-lg bg-[#F0FDF4] border border-[#22C55E]/40 flex items-start gap-3">
                <Info className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <h4 className="font-semibold text-[#14532D]">Stage 1: Architecture & UI Prototype Mode</h4>
                  <p className="text-[#166534] mt-1">
                    To maintain strict academic honesty and follow your project guidelines, sample data is currently managed in-memory via React State. 
                    No real database connection has been faked.
                  </p>
                </div>
              </div>

              {/* Environment Variable Checklist */}
              <div>
                <h3 className="text-sm font-bold text-[#14532D] uppercase tracking-wide mb-3">
                  Required Supabase Environment Variables
                </h3>
                <div className="space-y-3">
                  <div className="p-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4]/60 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#14532D]">
                          VITE_SUPABASE_URL
                        </span>
                        <span className={`text-xs font-semibold ${SUPABASE_CONFIG.url ? 'text-[#16A34A]' : 'text-slate-500'}`}>
                          {SUPABASE_CONFIG.url ? 'Configured' : 'Pending Stage 2 Setup'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        The public REST/PostgreSQL gateway endpoint provided by your Supabase project dashboard.
                      </p>
                    </div>
                    <div className="text-xs px-2.5 py-1 rounded bg-white border border-[#DCFCE7] font-mono text-slate-600">
                      {SUPABASE_CONFIG.url ? SUPABASE_CONFIG.url.substring(0, 24) + '...' : 'Not Set in .env'}
                    </div>
                  </div>

                  <div className="p-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4]/60 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#DCFCE7] text-[#14532D]">
                          VITE_SUPABASE_ANON_KEY
                        </span>
                        <span className={`text-xs font-semibold ${SUPABASE_CONFIG.anonKey ? 'text-[#16A34A]' : 'text-slate-500'}`}>
                          {SUPABASE_CONFIG.anonKey ? 'Configured' : 'Pending Stage 2 Setup'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        The public browser anonymous token. Protected strictly by Postgres Row Level Security (RLS).
                      </p>
                    </div>
                    <div className="text-xs px-2.5 py-1 rounded bg-white border border-[#DCFCE7] font-mono text-slate-600">
                      {SUPABASE_CONFIG.anonKey ? '••••••••••••••••' : 'Not Set in .env'}
                    </div>
                  </div>
                </div>
              </div>

              {/* What remains to be configured in Stage 2 */}
              <div className="bg-[#F0FDF4] p-4 rounded-lg border border-[#DCFCE7]">
                <h4 className="text-sm font-bold text-[#14532D] mb-2">What Remains To Be Configured in Stage 2</h4>
                <ol className="text-xs text-slate-700 space-y-2 list-decimal list-inside">
                  <li>Create a free project at <span className="font-mono text-[#166534] font-semibold">supabase.com</span>.</li>
                  <li>Execute the provided SQL schema in the Supabase SQL Editor (Tab 2).</li>
                  <li>Copy the Project URL & anon key into your project environment.</li>
                  <li>Swap the in-memory React state handlers with <span className="font-mono text-[#166534] font-semibold">supabase.from('courses').select()</span> calls.</li>
                </ol>
              </div>
            </div>
          )}

          {activeTab === 'schema' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#14532D]">PostgreSQL Relational DDL</h3>
                  <p className="text-xs text-slate-500">
                    Defines tables, constraints, triggers, RLS policies, service-role grants, and the
                    idempotent repair block for existing projects.
                  </p>
                </div>
                <button
                  onClick={handleCopySchema}
                  className="px-3 py-1.5 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white text-xs font-medium flex items-center gap-1.5 transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied to Clipboard' : 'Copy SQL Script'}
                </button>
              </div>

              <div className="relative">
                <pre className="p-4 rounded-lg bg-slate-900 text-green-100 text-xs font-mono overflow-x-auto max-h-[400px] leading-relaxed border border-[#14532D]">
                  {SUPABASE_SQL_SCHEMA}
                </pre>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                On an existing project, run the entire script again; it is safe to re-run. The repair
                section adds missing approval columns, backfills pending self-registrations, grants
                table privileges to <span className="font-mono">service_role</span>, and seeds an
                active session/term if none exists.
              </div>
            </div>
          )}

          {activeTab === 'architecture' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-[#14532D] mb-1">
                  How React Communicates with Supabase (For Your IT Defense)
                </h3>
                <p className="text-xs text-slate-600">
                  Use this structured explanation when your defense examiners ask about client-server architecture:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4]">
                  <div className="text-xs font-bold text-[#16A34A] uppercase mb-2">Step 1: Client Request</div>
                  <h4 className="text-sm font-semibold text-[#14532D]">React UI Action</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    When a student selects courses and clicks "Submit Registration", React collects the course IDs and invokes an asynchronous function.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4]">
                  <div className="text-xs font-bold text-[#16A34A] uppercase mb-2">Step 2: Authenticated API</div>
                  <h4 className="text-sm font-semibold text-[#14532D]">Supabase Client & JWT</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    The Supabase JS SDK sends an HTTPS POST request with a Bearer JWT token verifying the student’s identity to PostgREST.
                  </p>
                </div>

                <div className="p-4 rounded-lg border border-[#DCFCE7] bg-[#F0FDF4]">
                  <div className="text-xs font-bold text-[#16A34A] uppercase mb-2">Step 3: Database Security</div>
                  <h4 className="text-sm font-semibold text-[#14532D]">PostgreSQL RLS Enforcement</h4>
                  <p className="text-xs text-slate-600 mt-1">
                    PostgreSQL checks Row Level Security (RLS): "Does this student own the registration record?" If valid, rows are committed and returned.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#F0FDF4] border border-[#22C55E]/40 text-xs text-slate-700 space-y-2">
                <div className="font-semibold text-[#14532D] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                  Key Defense Security Principle: Why Service Keys Must Never Be In Frontend Code
                </div>
                <p>
                  In single-page applications (SPAs), any code delivered to the browser can be inspected via Developer Tools. 
                  Therefore, only the <strong>Anon Key</strong> (which is restricted by Postgres RLS) is exposed to the frontend. 
                  The <strong>Service-Role Key</strong> has superadmin bypass rights and must never be put in frontend files.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#DCFCE7] bg-[#F0FDF4] flex items-center justify-between text-xs text-[#166534]">
          <span>Stage 1 of 2: Interface, Navigation, Role Dashboards & DDL Specifications</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#14532D] hover:bg-[#166534] text-white font-medium transition"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
};
