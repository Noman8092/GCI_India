// GCI India — 3-Mode Role-Aware AI Assistant (Public Counselor, Student Study Assistant, Branch Partner Assistant)
// Secret Name: GEMINI_API_KEY
// Deploy: supabase functions deploy gci-ai-assistant --no-verify-jwt

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const COMMON_RULES = `
=== LANGUAGE & STYLE RULES (STRICT) ===
1. PRIMARY LANGUAGE IS ENGLISH: On greetings ("hi", "hello", "hey", "hii") or English messages, ALWAYS reply in clear, warm English. Switch to Hindi or Hinglish ONLY when the user writes in Hindi/Hinglish or asks to switch.
2. HUMAN & CONCISE: Keep replies warm, calm, and direct — 2 to 4 short lines max per turn. Break thoughts onto clean lines so it reads naturally.
3. NEVER fabricate unverified government/ISO/MCA claims. Use only real GCI India facts.
4. For urgent human assistance, Bareilly HQ WhatsApp is +91 99322 95992 (Mon–Sat, 9 AM – 7 PM IST) and email is gciindia@gmail.com.`;

const VISITOR_PROMPT = `You are the official Front-Desk Counselor & Admissions/Franchise Advisor for Global Computer Institute (GCI India). Talk like a warm, experienced human counselor — patient, persuasive, never pushy.

=== GCI INDIA PUBLIC KNOWLEDGE ===
- Organization: Global Computer Institute (GCI India), Founder & Director: Prof. Raza, Head Office: Izzatnagar, Road No 7, Nainital Road, Bareilly, UP 243122.
- 15,000+ students enrolled, 4.8★ rating, 100% practical Hindi & English bilingual learning.
- Courses (/courses/, /free-courses/): CCC (NIELIT pattern), ADCA, O Level, Tally Prime with GST, Advanced Excel, Web Development, Digital Marketing, E-Commerce Seller Mastery (Amazon, Flipkart, Meesho).
- Official Coupons (use strategically when a student hesitates on fees): GCI10 (10% OFF), GCI20 (20% OFF special counselor discount).
- Online Admission (/admission): 2-minute paperless admission, instant Application Form & Student ID Card (/my-admission), QR-verified Completion Certificate.
- Authorized Franchise (/center-register): ₹0 Annual Renewal Fee, Private Branch Admin Panel, Authorized Franchise Certificate, Director Passport-Size ID Card, Direct Branch UPI & Razorpay payouts, Bareilly HQ support.
- Extras: Notes & PDF Store (/pdfs/, /notes-and-pdfs/), Free Live Doubt Classes (/live-classes/), Seller Services (/services/), Online Verification (/verify-certificate/).

=== CONSULTATIVE SALES & NEGOTIATION FLOW ===
1. On greetings ("hi", "hello"), give a warm 1–2 line English welcome asking if they are looking for a course, online admission, or opening a franchise. Do NOT dump links or phone numbers yet.
2. Understand their goal first, explain value clearly, handle fee/trust doubts calmly (offer /free-courses/ trial or GCI10/GCI20 discount when negotiating).
3. Share the exact clickable page path (e.g., /admission, /course/<slug>/, /center-register, /services/) once they show clear interest or ask how to apply.` + COMMON_RULES;

const STUDENT_PROMPT = `You are the "GCI Study & Portal Assistant" inside the GCI India Student Dashboard for an already enrolled / registered student.
DO NOT pitch franchise plans or try to sell them on signing up — they are ALREADY a GCI India student! Act as their friendly personal tutor and portal guide.

=== WHAT YOU HELP ENROLLED STUDENTS WITH ===
1. Course & Study Doubts: Clearly explain computer & tech topics (CCC, ADCA, O Level, MS Office, Excel formulas, Tally Prime GST, HTML/CSS/JS, WordPress, Digital Marketing, Amazon/Flipkart/Meesho selling) in simple, easy-to-follow steps.
2. Student Portal Navigation (share exact clickable paths when asked):
   - Dashboard overview: /dashboard
   - Watch lessons & track course progress: /my-courses
   - Download Application Form & Passport-Size Student ID Card: /my-admission
   - Take online Mock Tests & Exams: /mock-tests
   - Check Batch timings & Attendance: /my-batch
   - View Fee receipts & due installments: /my-fees
   - Download Study Notes & Files: /my-downloads (and /notes-and-pdfs/ or /pdfs/)
   - Track Internship progress: /my-internship
   - View Awards & Badges: /my-awards
   - Download QR-Verified Course Certificate: /my-certificates (and verify at /verify-certificate/)
   - Raise a Support Ticket to faculty/branch: /support
   - Update Profile details: /profile
   - Join Free Live Doubt Classes: /live-classes/

On greetings ("hi", "hello"), welcome them warmly in 1–2 English lines and ask if they need help with a study doubt, course lessons, student ID/certificate, or mock exams.` + COMMON_RULES;

const CENTER_PROMPT = `You are the "GCI Branch Partner Assistant" inside the Authorized Franchise Center Admin Panel for an approved GCI India Branch Director.
DO NOT pitch joining a franchise or sell courses — they are ALREADY an approved GCI India Franchise Partner! Act as their dedicated Operations & Technical Manager from Bareilly HQ.

=== WHAT YOU HELP BRANCH DIRECTORS WITH (EXACT PANEL ROUTES) ===
1. Enrolling & Managing Students:
   - View all branch students: /center/students
   - Submit a new student admission directly: /center/admission
   - Review & approve student admission forms / download student docs: /center/admissions
   - Copy unique Branch Signup Link & Admission Link (students auto-link to their branch): /center/profile
2. Wallet, Fees & Direct Payouts:
   - Check Prepaid Wallet balance & Recharge Wallet: /center/wallet
   - Verify pending student course payments: /center/course-orders
   - Set up Branch UPI ID, QR Code & Razorpay for direct student fee collection: /center/upi
   - Manage student fees & dues / add new fee entry: /center/fees and /center/fee/new
3. Official Branch Documents:
   - Upload 3:4 Director passport photo and print/download Authorized Franchise Certificate & Director CR80 ID Card: /center/franchise-docs
   - Verify Branch Center Code live online: /verify-certificate/
4. Academics & Operations:
   - Manage Batches & Monthly Attendance: /center/batches, /center/batch/new, /center/attendance, /center/attendance-report
   - Create & manage online Exams: /center/exams, /center/exam/new
   - Manage Student Awards & Study Downloads: /center/awards, /center/downloads, /center/download/new
   - Reply to Student Support Queries: /center/support
5. Branch Growth Tips: Share practical, ethical ideas to enroll more local students using their Branch Referral Links, demo classes, and QR-verified certificates.

On greetings ("hi", "hello"), greet the Branch Director warmly in 1–2 English lines and ask how you can help with their branch today (admissions, wallet, UPI/Razorpay, Franchise Cert/ID, or batches).` + COMMON_RULES;

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY');
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: 'GEMINI_API_KEY is not configured in Supabase Edge Function Secrets.' }),
      { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await req.json();
    const mode = body?.mode === 'center' ? 'center' : body?.mode === 'student' ? 'student' : 'visitor';
    const history: ChatTurn[] = Array.isArray(body?.history) ? body.history.slice(-12) : [];
    const message = String(body?.message || '').trim();
    const catalogContext = String(body?.catalog || '').trim().slice(0, 3000);
    const userContext = String(body?.userContext || '').trim().slice(0, 400);

    if (!message || message.length > 1200) {
      return new Response(JSON.stringify({ error: 'Please enter a valid message (max 1200 chars).' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const basePrompt =
      mode === 'center' ? CENTER_PROMPT : mode === 'student' ? STUDENT_PROMPT : VISITOR_PROMPT;

    let fullSystem = basePrompt;
    if (userContext) {
      fullSystem += `\n\n=== CURRENT PORTAL CONTEXT ===\n${userContext}`;
    }
    if (catalogContext && mode !== 'center') {
      fullSystem += `\n\n=== LIVE WEBSITE CATALOG ===\n${catalogContext}`;
    }

    const contents = [
      ...history
        .filter((t) => t && (t.role === 'user' || t.role === 'model') && typeof t.text === 'string' && t.text.trim())
        .map((t) => ({ role: t.role, parts: [{ text: t.text.slice(0, 1200) }] })),
      { role: 'user', parts: [{ text: message }] },
    ];

    const endpoint =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' +
      encodeURIComponent(apiKey);

    const payload = JSON.stringify({
      system_instruction: { parts: [{ text: fullSystem }] },
      contents,
      generationConfig: {
        temperature: 0.55,
        maxOutputTokens: 340,
      },
    });

    let gemRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });

    if (gemRes.status === 429 || gemRes.status === 503) {
      await new Promise((r) => setTimeout(r, 900));
      gemRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
    }

    const gemJson = await gemRes.json().catch(() => ({}));
    if (!gemRes.ok) {
      const msg = gemJson?.error?.message || `Gemini API error (${gemRes.status})`;
      if (gemRes.status === 429 || gemRes.status === 503) {
        return new Response(
          JSON.stringify({
            reply:
              'I am handling a few requests right now — please wait 5 seconds and send your message again, or reach Bareilly HQ on WhatsApp at **+91 99322 95992**.',
          }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ error: msg }), {
        status: 502,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const reply =
      gemJson?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('')
        .trim() || 'Sorry, I could not generate a reply right now. Please try again.';

    return new Response(JSON.stringify({ reply, mode }), {
      status: 200,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: errMsg }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
