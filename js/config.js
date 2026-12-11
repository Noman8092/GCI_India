/* Supabase keys (Project Settings → API). The anon key is PUBLIC by design;
   data is protected by Row Level Security in supabase/schema.sql.
   NEVER put the service_role key here.
   IMPORTANT: Configure the live UPI ID and QR image in Admin → Settings → Offer & UPI.
   The values below are only fallback defaults for deployments without saved site settings. */
window.GCI_CONFIG = {
    SUPABASE_URL: 'https://sbsqffawkjqusrunldka.supabase.co', // e.g. 'https://abcdxyz.supabase.co'
    // Fallback UPI settings only. The recommended source is Admin → Settings → Offer & UPI.
    // The same saved UPI ID, payee name and QR image are used by Courses and the PDF Store.
    UPI_ID: '', // e.g. 'yourname@okhdfcbank'
    UPI_NAME: 'GCI India',
    UPI_QR: '',
    SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNic3FmZmF3a2pxdXNydW5sZGthIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI0NTE5NjEsImV4cCI6MjEwODAyNzk2MX0.OSqaUfe9iUOmxLifkZGTSj4XDzRW6LqTdh9Eqhi4Tv4' // the "anon / public" key
};

/* Home-page banner slides (auto-scroll). `img` is optional: paste any image URL
   (1600x500 works well) to show a photo behind the slide. Add/remove slides freely. */
/* Details printed on the Application Form, Student ID card and Certificate. Edit here. */
window.GCI_ORG = {
    name: 'Global Computer Institute', short: 'GCI India', tagline: 'Learn. Lead. Grow.',
    address: 'Izzatnagar, Road No 7, Nainital Road, Bareilly, Uttar Pradesh, 243122', addressShort: 'Izzatnagar, Road No 7, Nainital Road, Bareilly, UP, India',
    web: 'www.gciindia.com', signatory: 'Raza Sir', signatoryTitle: 'Director, GCI India', whatsapp: '919932295992'
};

window.GCI_BANNERS = [
    {
        shade: 'linear-gradient(90deg, rgba(6,22,74,.94) 0%, rgba(12,38,108,.80) 40%, rgba(16,52,132,.25) 70%, rgba(10,32,96,.04) 100%)',
        eyebrow: 'Online Admission · 2 Min', eyebrowIcon: 'how_to_reg',
        title: 'Take admission online in 2 minutes',
        sub: 'Fill the form, get your Application Form and Student ID card, and a verified certificate when you complete the course.',
        cta: 'Apply for admission', href: '/admission',
        cta2: 'My documents', href2: '/my-admission',
        proof: [['badge', 'Instant Student ID'], ['verified', 'QR Verified Certificate']],
        img: '/assets/hero-admission.webp',
        icons: ['badge', 'how_to_reg', 'workspace_premium']
    },
    {
        shade: 'linear-gradient(90deg, rgba(8,28,58,.95) 0%, rgba(15,61,94,.84) 42%, rgba(15,118,110,.28) 72%, rgba(8,28,58,.05) 100%)',
        eyebrow: 'Authorized Franchise · ₹0 Renewal Fee', eyebrowIcon: 'store',
        title: 'Open Your Authorized GCI India Franchise',
        sub: 'Launch your own computer center with private Branch Panel, branded certificates, Director ID Card & direct UPI/Razorpay payouts.',
        cta: 'Apply for Franchise', href: '/center-register',
        cta2: 'Branch Login', href2: '/center-register',
        proof: [['currency_rupee', 'Zero Renewal Fee'], ['workspace_premium', 'Branded Cert & ID Card']],
        img: '/assets/hero-franchise.webp',
        pos: 'center 10%',
        icons: ['store', 'workspace_premium', 'payments']
    },
    {
        shade: 'linear-gradient(90deg, rgba(4,24,83,.92) 0%, rgba(7,40,117,.78) 38%, rgba(12,63,151,.25) 70%, rgba(9,48,120,.05) 100%)',
        eyebrow: 'Learn. Lead. Grow.', eyebrowIcon: 'auto_awesome',
        title: 'Learn practical skills. Get certified.',
        sub: 'CCC, O Level, Excel and more, taught in Hindi & English.',
        cta: 'Explore courses', href: '/courses/',
        cta2: 'Start free', href2: '/free-courses/',
        proof: [['verified', 'Practical learning'], ['translate', 'Hindi & English']],
        img: '/assets/hero-student.webp',
        icons: ['desktop_windows', 'table_chart', 'workspace_premium']
    },
    {
        shade: 'linear-gradient(90deg, rgba(4,47,36,.94) 0%, rgba(6,78,59,.80) 40%, rgba(15,118,110,.26) 70%, rgba(6,78,59,.05) 100%)',
        eyebrow: '100% Free Starter Courses', eyebrowIcon: 'redeem',
        title: 'Start learning free today',
        sub: 'Typing, computer basics and digital marketing. No card needed.',
        cta: 'See free courses', href: '/free-courses/',
        cta2: 'Free PDF Notes', href2: '/pdfs/',
        proof: [['money_off', 'Zero Fees'], ['workspace_premium', 'Free Certificate']],
        img: '/assets/hero-free.webp',
        icons: ['keyboard', 'campaign', 'school']
    },
    {
        shade: 'linear-gradient(90deg, rgba(15,23,42,.95) 0%, rgba(30,58,138,.82) 42%, rgba(37,99,235,.26) 72%, rgba(15,23,42,.05) 100%)',
        eyebrow: 'Bilingual Study Material · Instant PDF', eyebrowIcon: 'picture_as_pdf',
        title: 'Exam-Ready Notes & PDF Store',
        sub: 'Download CCC, ADCA, Tally Prime, Excel & Computer shortcut guides, practice sets and revision notes in Hindi & English.',
        cta: 'Browse PDF Store', href: '/pdfs/',
        cta2: 'Free Study Notes', href2: '/notes-and-pdfs/',
        proof: [['download', 'Instant Access'], ['translate', 'Hindi & English PDFs']],
        img: '/assets/hero-pdfs.webp',
        pos: 'center 22%',
        icons: ['picture_as_pdf', 'description', 'menu_book']
    },
    {
        shade: 'linear-gradient(90deg, rgba(10,25,47,.94) 0%, rgba(15,58,74,.80) 40%, rgba(15,118,110,.24) 70%, rgba(10,30,45,.05) 100%)',
        eyebrow: 'Seller & GST Services', eyebrowIcon: 'receipt_long',
        title: 'Seller account, listing & GST done for you',
        sub: 'We set up your Flipkart, Amazon and Meesho accounts, list your products and design your images.',
        cta: 'See our services', href: '/services/',
        cta2: 'GST Registration', href2: '/service/gst-registration-for-online-sellers/',
        proof: [['verified_user', 'Expert Team'], ['support_agent', 'WhatsApp Updates']],
        img: '/assets/hero-services.webp',
        icons: ['storefront', 'inventory_2', 'receipt_long']
    },
    {
        shade: 'linear-gradient(90deg, rgba(24,16,64,.95) 0%, rgba(67,24,126,.82) 42%, rgba(124,58,237,.26) 72%, rgba(24,16,64,.05) 100%)',
        eyebrow: 'Live Classes & QR Verification', eyebrowIcon: 'videocam',
        title: 'Join Live Classes & Verify Credentials',
        sub: 'Attend interactive doubt-clearing sessions with GCI India mentors and verify any student certificate or center code online via QR.',
        cta: 'Join Live Classes', href: '/live-classes/',
        cta2: 'Verify Certificate', href2: '/verify-certificate/',
        proof: [['videocam', 'Live Doubt Clearing'], ['verified', 'Instant QR Verification']],
        img: '/assets/hero-live.webp',
        pos: 'center 18%',
        icons: ['videocam', 'verified', 'school']
    },
    {
        shade: 'linear-gradient(90deg, rgba(67,20,7,.94) 0%, rgba(124,45,18,.80) 40%, rgba(194,65,12,.25) 70%, rgba(67,20,7,.05) 100%)',
        eyebrow: 'E-Commerce Seller Mastery', eyebrowIcon: 'storefront',
        title: 'Build your online business',
        sub: 'Sell on Amazon, Flipkart and Meesho with step-by-step training.',
        cta: 'View e-commerce courses', href: '/courses/ecommerce/',
        cta2: 'Seller Services', href2: '/services/',
        proof: [['trending_up', 'Order Growth'], ['local_shipping', 'Amazon · Flipkart · Meesho']],
        img: '/assets/hero-ecommerce.webp',
        icons: ['storefront', 'local_shipping', 'trending_up']
    },
    {
        shade: 'linear-gradient(90deg, rgba(23,16,66,.94) 0%, rgba(59,29,122,.80) 40%, rgba(109,40,217,.26) 70%, rgba(30,27,75,.05) 100%)',
        eyebrow: 'Web Development & Coding', eyebrowIcon: 'code',
        title: 'Code your way to a better career',
        sub: 'Build real websites and a portfolio you can show employers.',
        cta: 'Start web development', href: '/courses/web/',
        cta2: 'Python Course', href2: '/course/core-python-basic-to-advance/',
        proof: [['laptop_mac', 'Real Projects'], ['rocket_launch', 'Job-Ready Portfolio']],
        img: '/assets/hero-webdev.webp',
        icons: ['code', 'web', 'rocket_launch']
    }
];

/* Numbers shown in the dark strip on the home page: [value, suffix, label].
   IMPORTANT: replace these with your REAL figures. Wrong numbers can mislead students and hurt trust. */
window.GCI_STATS = [
    [15000, '+', 'Students enrolled'],
    [8, '', 'Career courses'],
    [4, '.8★', 'Average rating'],
    [100, '%', 'Practical learning']
];