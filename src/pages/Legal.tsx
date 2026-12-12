import React from 'react';
import { Instagram, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const CONTACT_EMAIL = 'harshityadav6968@gmail.com';
export const OPERATOR = 'Boostupp Media';

export function LegalLayout({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0A0A0B] text-gray-200 font-sans p-6 md:p-12">
      <div className="max-w-3xl mx-auto">
        <header className="mb-12 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <Instagram className="size-5" />
            </div>
            <span className="text-xl font-semibold tracking-tight text-white">Murmur</span>
          </Link>
          <Link to="/" className="text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white flex items-center gap-2">
            <ArrowLeft className="size-3" /> Back to Home
          </Link>
        </header>
        <section className="bg-[#161618] border border-white/5 rounded-[2.5rem] p-8 md:p-12">
          <h1 className="text-4xl font-light text-white tracking-tight mb-2">{title}</h1>
          <p className="text-white/40 text-sm mb-8">Last updated: {updated}</p>
          <div className="space-y-8 text-white/70 leading-relaxed">{children}</div>
        </section>
        <nav className="mt-10 flex justify-center gap-6 text-xs text-white/40">
          <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-white">Terms of Service</Link>
          <Link to="/data-deletion" className="hover:text-white">Data Deletion</Link>
        </nav>
        <p className="mt-4 text-center text-xs text-white/40">Murmur is a product of {OPERATOR}. Contact: {CONTACT_EMAIL}</p>
      </div>
    </div>
  );
}

export function Section({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xl font-medium text-white mb-3">{heading}</h2>
      {children}
    </div>
  );
}

export function Terms() {
  return (
    <LegalLayout title="Terms of Service" updated="December 11, 2026">
      <Section heading="1. The service">
        <p>
          Murmur is a product operated by {OPERATOR} ("we", "us"). It lets owners of Instagram Business and Creator accounts send automatic direct messages when
          someone comments or messages a keyword they choose. You connect your account through Instagram's official
          login, and you can disconnect it at any time.
        </p>
      </Section>
      <Section heading="2. Your responsibilities">
        <ul className="list-disc pl-6 space-y-2">
          <li>You may only connect Instagram accounts you own or are authorised to manage.</li>
          <li>
            You are responsible for the messages your automations send, and must follow Instagram's Community
            Guidelines, the Meta Platform Terms and applicable law. No spam, harassment or misleading content.
          </li>
          <li>Instagram limits automated replies (for example, one private reply per comment, within 7 days). Murmur follows these limits.</li>
        </ul>
      </Section>
      <Section heading="3. Availability">
        <p>
          Murmur depends on Instagram's API. Features can change or stop working if Meta changes its platform or
          restricts access. The service is provided "as is", without warranties.
        </p>
      </Section>
      <Section heading="4. Ending use">
        <p>
          You can stop using Murmur at any time by disconnecting Instagram in Settings. We may suspend accounts
          that break these terms or Meta's policies.
        </p>
      </Section>
      <Section heading="5. Contact">
        <p>Questions about these terms: <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
      </Section>
    </LegalLayout>
  );
}

export function DataDeletion() {
  return (
    <LegalLayout title="Data Deletion Instructions" updated="December 11, 2026">
      <Section heading="What we store">
        <p>
          When you connect Instagram, Murmur stores your Instagram account ID, username, profile picture, access
          token, the keyword rules you create, and a log of automated messages sent (sender ID or username, comment
          text, and delivery status).
        </p>
      </Section>
      <Section heading="Delete your data yourself">
        <ol className="list-decimal pl-6 space-y-2">
          <li>Sign in to Murmur.</li>
          <li>Click <strong>Disconnect Instagram</strong> in the sidebar (or in Settings).</li>
          <li>This immediately deletes your stored access token and Instagram profile data. Your keyword rules and message logs are kept until you ask us to delete them (below).</li>
        </ol>
      </Section>
      <Section heading="Remove Murmur from Instagram">
        <p>
          In Instagram, go to <strong>Settings → Website permissions → Apps and websites</strong>, find Murmur
          (Free Auto DM Sender) and choose <strong>Remove</strong>. This revokes our access to your account.
        </p>
      </Section>
      <Section heading="Ask us to delete everything">
        <p>
          Email <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the address you
          signed in with, with the subject "Delete my data". We delete your account, rules and message logs within
          30 days and confirm by email.
        </p>
      </Section>
    </LegalLayout>
  );
}
