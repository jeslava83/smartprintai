import { NextRequest, NextResponse } from 'next/server';

// ── Industry default services ─────────────────────────────────────────────
const IND: Record<string,{sv:string[];tl:string;b:string;il:string;ls:string}> = {
  "Car Wash":{sv:["Exterior Hand Wash","Interior Vacuuming","Upholstery Cleaning","Engine Bay Cleaning","Full Detail Package","Hand Wax & Polish","Ceramic Coating","Paint Correction"],tl:"Premium Auto Detailing",b:"TEXT FOR APPOINTMENT",il:"shiny sports car being washed with pressure washer spray and soap bubbles",ls:"Bold automotive badge shield with car silhouette chrome metallic text"},
  "Tree Services":{sv:["Tree Removal","Tree Trimming & Pruning","Stump Grinding","Yard Cleanup","Emergency Service 24/7","Firewood","Land Clearing","Deep Root Fertilization"],tl:"Trees Are Our Passion",b:"FREE ESTIMATES",il:"professional arborist climbing massive oak tree with chainsaw and safety gear",ls:"Circular badge with tree illustration bold white text lime green accents"},
  "Roofing":{sv:["Gable & Hip Roofs","Flat Roofs","New Installation","Leak Repairs","Shingles & Tile","Waterproofing","Gutters & Downspouts","Cool Roofs"],tl:"Quality. Protection. Peace of Mind.",b:"FREE ESTIMATES • LICENSED",il:"roofing crew installing shingles with dramatic sunset sky",ls:"House roof silhouette badge blue accents bold white text"},
  "Painting":{sv:["Interior Painting","Exterior Painting","Drywall Repair","Texture Finish","Wood & Stucco Repair","Venetian Plaster","Cabinet Painting","Color Consultation"],tl:"We Take Pride in Every Detail!",b:"FREE ESTIMATES",il:"painter with large brush making bold dramatic brush strokes",ls:"Paint brush forming letter badge with paint stroke accent"},
  "Landscaping":{sv:["Lawn Mowing & Edging","Trimming & Pruning","Fertilization","Irrigation","Hardscaping","Seasonal Cleanup","Sod Installation","Flower Bed Design"],tl:"Your Lawn Our Passion",b:"FREE ESTIMATES",il:"landscaper on riding mower on manicured green lawn",ls:"Green leaf mower badge bold outdoor typography"},
  "Construction":{sv:["General Construction","Residential Remodeling","Framing & Drywall","Concrete Work","Foundation & Grading","Commercial Build-Out","Kitchen & Bath","Project Management"],tl:"Building Your Dreams With Quality",b:"FREE ESTIMATES • LICENSED",il:"construction crane lifting steel beams at dramatic sunset",ls:"Hard hat crane building silhouette industrial badge"},
  "Plumbing":{sv:["Emergency Repairs","Drain Cleaning","Water Heater Install","Leak Detection","Pipe Installation","Bathroom Remodeling","Sewer Line Services","Gas Line Work"],tl:"Fast. Reliable. Professional.",b:"24/7 EMERGENCY",il:"plumber with wrench working on chrome pipes in modern bathroom",ls:"Wrench pipe crossed emblem blue silver professional badge"},
  "Cleaning":{sv:["Residential Cleaning","Commercial Cleaning","Deep Cleaning","Move In/Out","Window Cleaning","Carpet & Upholstery","Post-Construction","Weekly Plans"],tl:"Spotless Every Time.",b:"FREE ESTIMATE",il:"professional cleaner with supplies in spotlessly clean home",ls:"Sparkle shine emblem teal white badge with cleaning icon"},
  "Photography":{sv:["Wedding Photography","Quinceañera","Family Portraits","Corporate Headshots","Events","Drone Video","Photo & Video Packages","Same Day Preview"],tl:"Capturing Your Priceless Moments",b:"BOOK TODAY",il:"photographer capturing couple at golden hour wedding",ls:"Camera aperture lens elegant badge gold black"},
  "Real Estate":{sv:["Buyer Representation","Home Selling","Investment Properties","Commercial","Property Management","Rentals","Free Market Analysis","Virtual Tours"],tl:"Your Dream Home Awaits",b:"FREE CONSULTATION",il:"luxury modern home with pool at twilight",ls:"House silhouette gold navy luxury real estate badge"},
  "DJ & Entertainment":{sv:["Wedding DJ","Quinceañera","Baptism & Communion","Graduation Parties","Corporate Events","LED Robot Show","Cold Sparklers","Dance on Cloud"],tl:"The Party Starts Here!",b:"BOOK NOW",il:"DJ at turntable with LED robot and colorful laser lights",ls:"Musical notes DJ equipment dynamic badge gold purple"},
  "Towing":{sv:["Emergency Towing","Winch Out","Lock Out","Jump Start","Flat Tire","Flatbed Transport","Motorcycle Towing","Long Distance"],tl:"Fast. Reliable. 24/7.",b:"24/7 EMERGENCY",il:"heavy duty tow truck with amber lights on highway at night",ls:"Tow truck silhouette badge bold emergency typography"},
  "Moving":{sv:["Local Moving","Long Distance","Full Packing","Furniture Assembly","Storage","Piano Moving","Commercial Moving","Senior Moving"],tl:"Your Move Made Easy.",b:"FREE QUOTE",il:"moving truck on highway at sunset with uniformed movers",ls:"Moving truck badge orange black bold typography"},
  "HVAC":{sv:["AC Installation","Heating Install","Emergency Repair","Preventive Maintenance","Air Quality","Duct Cleaning","Thermostat Install","Commercial HVAC"],tl:"Comfort in Every Season",b:"SAME DAY SERVICE",il:"HVAC technician installing AC unit with cool air visualization",ls:"AC unit temperature wave badge blue silver"},
  "Electrician":{sv:["Panel Upgrades","Home Rewiring","Outlets & Switches","EV Charger","Security Lighting","Ceiling Fans","24/7 Emergency","Generator Install"],tl:"Powering Your World Safely",b:"FREE ESTIMATES",il:"electrician working on panel with lightning bolt effects",ls:"Lightning bolt badge yellow black high energy brand"},
  "Pool Care":{sv:["Weekly Cleaning","Chemical Balancing","Filter Cleaning","Equipment Inspection","Green Pool Treatment","Algae Removal","Pool Repair","Seasonal Service"],tl:"Crystal Clear Care",b:"CALL OR TEXT",il:"sparkling crystal clear pool with blue water and palm trees",ls:"Swimming pool wave badge blue white clean typography"},
  "Security":{sv:["Armed Guards","Camera Installation","Access Control","Mobile Patrol","Event Security","Executive Protection","Alarm Systems","Free Assessment"],tl:"Protecting What Matters Most",b:"24/7 MONITORING",il:"security guard at entrance with surveillance cameras",ls:"Shield eye camera badge dark blue silver brand"},
  "Automotive":{sv:["General Repair","Oil Change","Brake Service","Transmission","Engine Diagnostics","Auto Body & Paint","Full Detailing","Free Inspection"],tl:"Experts in Your Vehicle",b:"CALL FOR APPOINTMENT",il:"sports car on hydraulic rack with mechanic and tools",ls:"Gear car silhouette badge red chrome metallic"},
  "Restaurant":{sv:["Dine In","Takeout & Curbside","Delivery","Private Catering","Events","Bar & Cocktails","Sunday Brunch","Family Meals"],tl:"An Experience for Your Senses",b:"RESERVATIONS WELCOME",il:"elegant restaurant with gourmet dishes and warm candlelight",ls:"Fork knife badge warm red gold fine dining typography"},
  "Beauty & Salon":{sv:["Haircuts & Styling","Color & Balayage","Nails & Manicure","Facial Treatments","Eyelash Extensions","Waxing","Bridal Packages","VIP Packages"],tl:"Beauty That Transforms",b:"BOOK NOW",il:"hair stylist in luxury salon with perfect lighting",ls:"Scissors letter badge rose gold black luxury brand"},
  "Legal":{sv:["Family Law","Immigration","Criminal Defense","Business Law","Personal Injury","Workers Comp","Estate Planning","Free Consultation"],tl:"Your Rights Our Priority",b:"FREE CONSULTATION",il:"attorney in law library with scales of justice",ls:"Scales of justice elegant badge navy gold"},
  "Medical":{sv:["General Medicine","Preventive Care","Pediatrics","Chronic Disease","Telehealth","Urgent Care","Annual Physicals","Same Day"],tl:"Your Health Our Mission",b:"ACCEPTING NEW PATIENTS",il:"doctor in white coat with stethoscope in modern office",ls:"Medical cross heartbeat badge blue white"},
  "Finance":{sv:["Tax Preparation","Accounting","Financial Planning","Payroll","Business Formation","IRS Representation","Bookkeeping","Free Estimate"],tl:"Your Financial Future Secured",b:"FREE CONSULTATION",il:"financial advisor with charts graphs and laptop",ls:"Dollar sign arrow badge gold navy wealth management"},
  "Technology":{sv:["Software Development","IT Support","Network Setup","Cloud Solutions","Cybersecurity","Web Design","App Development","Free Consultation"],tl:"Innovating Your Digital Future",b:"FREE CONSULTATION",il:"tech professional at multiple screens with code dashboards",ls:"Circuit board code bracket badge blue silver"},
  "Pest Control":{sv:["Termite Treatment","Rodent Control","Bed Bug Elimination","Ant & Roach","Mosquito Control","Spider Removal","Monthly Plans","Free Inspection"],tl:"Protecting Your Home & Family",b:"SAME DAY SERVICE",il:"exterminator in protective suit with professional equipment",ls:"Shield crossed tools badge green yellow brand"},
  "Flooring":{sv:["Hardwood Install","Tile & Stone","Vinyl & Laminate","Carpet","Epoxy Coating","Floor Refinishing","Subfloor Prep","Free Estimate"],tl:"Beautiful Floors. Exceptional Service.",b:"FREE ESTIMATES",il:"flooring professional installing hardwood in modern home",ls:"Floor tile plank badge warm brown cream typography"},
  "Pressure Washing":{sv:["Driveway & Sidewalk","House Washing","Deck & Patio","Roof Washing","Commercial","Rust & Stain Removal","Fence Cleaning","Graffiti Removal"],tl:"Cleaning Made Powerful",b:"FREE ESTIMATES",il:"pressure washer cleaning concrete with powerful water stream",ls:"Water stream dynamic badge blue white powerful clean"},
  "Handyman":{sv:["Home Repairs","Furniture Assembly","Door & Window","Paint Touch-Ups","Fixture Install","Drywall Patching","Gutter Cleaning","Odd Jobs"],tl:"No Job Too Small",b:"CALL OR TEXT",il:"handyman with toolbelt doing home repairs",ls:"Tool belt hammer badge orange navy tradesman"},
  "Fencing":{sv:["Wood Fencing","Wrought Iron","Chain Link","Vinyl & PVC","Gate Installation","Fence Repair","Commercial","Free Estimate"],tl:"Quality Fencing You Can Trust",b:"FREE ESTIMATES",il:"fence installer building wood and iron fence",ls:"Fence post rail badge natural wood green brown"},
  "Concrete":{sv:["Driveway Install","Patio & Walkways","Stamped Concrete","Foundation Work","Retaining Walls","Concrete Repair","Epoxy Coating","Free Estimate"],tl:"Built Strong. Built to Last.",b:"FREE ESTIMATES",il:"concrete workers pouring and finishing smooth driveway",ls:"Concrete block trowel badge orange gray bold"},
  "Trucking":{sv:["Freight Transport","Long Haul","Local Delivery","Flatbed","Refrigerated","Expedited","Intermodal","24/7 Dispatch"],tl:"Delivering on Every Promise",b:"CALL FOR RATES",il:"semi truck on open highway at dramatic sunset",ls:"Semi truck silhouette badge chrome black"},
  "Solar":{sv:["Panel Installation","Battery Storage","Energy Audit","System Monitoring","Commercial Solar","Solar Roof","EV Charger","Free Consultation"],tl:"Power Your Home with the Sun",b:"FREE CONSULTATION",il:"solar panels on modern home rooftop with bright sun",ls:"Sun ray forming solar badge gold navy"},
  "Catering":{sv:["Corporate Events","Wedding Catering","Quinceañera","Private Parties","Food Truck","Buffet Setup","Custom Menus","Free Tasting"],tl:"Exceptional Food. Memorable Events.",b:"REQUEST A QUOTE",il:"chef presenting elegant catered banquet table",ls:"Chef hat dome elegant catering badge gold burgundy"},
  "Tattoo":{sv:["Custom Design","Cover Ups","Fine Line","Traditional Style","Watercolor","Realism Portraits","Touch Ups","Free Consultations"],tl:"Art That Lasts a Lifetime",b:"WALK-INS WELCOME",il:"tattoo artist working on detailed arm tattoo in studio",ls:"Tattoo needle rose edgy artistic badge red black"},
  "Childcare":{sv:["Full Day Care","Before & After School","Infant & Toddler","Summer Camp","Educational Activities","Meals Included","Licensed & CPR","Safe Environment"],tl:"Where Every Child Shines",b:"SCHEDULE A TOUR",il:"childcare provider with happy children playing colorfully",ls:"Star handprint playful badge yellow blue cheerful"},
  "Consulting":{sv:["Business Strategy","Marketing & Branding","HR Solutions","Operations","Financial Advisory","Executive Coaching","Market Research","Free Session"],tl:"Transforming Businesses. Building Success.",b:"FREE SESSION",il:"consultant presenting strategy on whiteboard to executives",ls:"Monogram geometric badge blue silver executive brand"},
};

const getInd = (i: string) => IND[i] || {
  sv:["Professional Services","Expert Consulting","Custom Solutions","Quality Guaranteed","Fast Turnaround","Free Estimates","Licensed & Insured","100% Satisfaction"],
  tl:"Excellence in Every Project",b:"CONTACT US TODAY",
  il:"professional business owner in modern office",
  ls:"Professional monogram badge with company initial and orange accent"
};

// ── Detect color keywords from special instructions ───────────────────────
const detectColors = (instructions: string): string => {
  const i = (instructions || "").toLowerCase();
  if (i.includes("neon"))          return "NEON COLORS: electric neon green #39FF14, neon pink #FF10F0, neon blue #00FFFF, neon yellow #FFFF00 on jet black background — vibrant glowing neon light effects";
  if (i.includes("rojo") || i.includes("red and black") || i.includes("rojo y negro")) return "RED AND BLACK: crimson red #FF0000 and jet black #000000 — bold high contrast aggressive design";
  if (i.includes("azul") || i.includes("blue and gold") || i.includes("azul y dorado")) return "BLUE AND GOLD: deep royal blue #1E40AF and metallic gold #C9A96E — premium luxury feel";
  if (i.includes("verde") || i.includes("green and black")) return "GREEN AND BLACK: lime green #39FF14 and jet black — bold energetic design";
  if (i.includes("dorado") || i.includes("gold") || i.includes("luxury")) return "GOLD AND BLACK: metallic gold #C9A96E and deep black — ultra luxury premium feel";
  if (i.includes("morado") || i.includes("purple")) return "PURPLE AND BLACK: electric purple #7B2FBE and black with gold accents — entertainment premium feel";
  if (i.includes("naranja") || i.includes("orange")) return "ORANGE AND BLACK: vibrant orange #FF6600 and black — bold energetic design";
  if (i.includes("rosa") || i.includes("pink")) return "ROSE GOLD AND BLACK: rose gold #FF69B4 and elegant black — beauty luxury feel";
  return "";
};

export async function POST(req: NextRequest) {
  try {
    const {
      businessName, ownerName, industry,
      phone, email, website,
      services, specialInstructions, side
    } = await req.json();

    const ind = getInd(industry || "");

    // Use client's own services if provided, otherwise use industry defaults
    const clientServices = (services || "").trim();
    const servicesList = clientServices
      ? clientServices.split(/[\n,]+/).map((s: string) => s.replace(/^[-•*]/,"").trim()).filter(Boolean)
      : ind.sv;
    const servicesDisplay = servicesList.map((s: string) => `• ${s}`).join("\n");
    const servicesInline  = servicesList.join(" | ");

    // Detect color scheme from special instructions
    const colorOverride = detectColors(specialInstructions || "");

    // Build custom note
    const customNote = (specialInstructions || "").trim()
      ? `\n\n⭐ CLIENT SPECIAL REQUESTS — MANDATORY — APPLY EVERY SINGLE ONE:\n"${specialInstructions}"\n`
      : "";

    const colorNote = colorOverride
      ? `\nCOLOR SCHEME OVERRIDE — USE EXACTLY: ${colorOverride}\n`
      : "";

    let prompt = "";

    if (side === "back") {
      prompt = `You are a PROFESSIONAL GRAPHIC DESIGNER creating a premium business card BACK side.
Quality level: like MOO Cards or Vistaprint Pro — print shop quality.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CARD: Horizontal 3.5×2 inch — BACK SIDE ONLY
COMPANY: "${businessName}"
INDUSTRY: ${industry || "Professional Services"}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${colorNote}${customNote}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MANDATORY LAYOUT — FOLLOW EXACTLY:

LEFT SECTION (40%):
✓ Realistic industry illustration: ${ind.il}
✓ Company name "${businessName}" below in bold

RIGHT SECTION (60%):
✓ Header: "OUR SERVICES" large bold text
✓ Divider line under header
✓ LIST EVERY SERVICE with small icon badge:
${servicesDisplay}
✓ White readable text on dark background

BOTTOM BAR (full width):
✓ "${ind.tl}"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL — ALL SERVICES MUST APPEAR:
${servicesInline}

NO contact info on back side.
PHOTO STYLE: Flat lay dark premium surface, studio lighting, ALL service text crystal clear and readable, 4K.`;

    } else {
      prompt = `You are a PROFESSIONAL GRAPHIC DESIGNER creating a premium business card FRONT side.
Bold, modern, youthful — top print shop quality.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CARD: Horizontal 3.5×2 inch — FRONT SIDE
INDUSTRY: ${industry || "Professional Services"}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${colorNote}${customNote}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PROFESSIONAL LOGO — CREATE A REAL DESIGNED LOGO:
Logo for "${businessName}": ${ind.ls}
• Include industry-relevant icon/illustration
• Professionally styled typography for "${businessName}"
• NOT just plain text — must be a real graphic logo design

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXACT CONTACT INFO — PRINT VERBATIM:
★ Company: "${businessName}" ← LARGEST text on entire card
★ Owner: "${ownerName || businessName}"
★ Phone: "${phone}" ← PRINT THIS EXACT NUMBER with ☎ icon — LARGE
★ Email: "${email}" ← PRINT THIS EXACT EMAIL with ✉ icon
${website ? `★ Website: "${website}" ← with 🌐 icon` : ""}
★ Call to action: "${ind.b}"
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INDUSTRY ILLUSTRATION (occupies 40% of card):
${ind.il}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LAYOUT:
LEFT HALF: Professional designed logo + dramatic industry illustration
RIGHT HALF: Phone "${phone}" VERY LARGE, owner name, email, website stacked
BOTTOM BAR: "${ind.b}" text
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL RULES:
✓ Phone MUST show: ${phone}
✓ Email MUST show: ${email}
✓ "${businessName}" = BIGGEST most dominant text
✓ Logo = professionally designed graphic NOT just text
✓ NO watermarks | NO (555) placeholder | NO lorem ipsum
✓ ALL text exactly as specified — no changes

PHOTO STYLE: Professional flat lay dark premium surface, dramatic lighting, ultra sharp readable text, 4K commercial quality.`;
    }

    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-image-1",
        prompt,
        n: 1,
        size: "1024x1024",
        quality: "medium",
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI error:", JSON.stringify(data));
      return NextResponse.json({ error: data.error?.message || "OpenAI error" }, { status: 500 });
    }

    const imageUrl = data.data?.[0]?.url ||
      (data.data?.[0]?.b64_json ? `data:image/png;base64,${data.data[0].b64_json}` : null);

    if (!imageUrl) return NextResponse.json({ error: "No image returned" }, { status: 500 });

    return NextResponse.json({ imageUrl });

  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Server error";
    console.error("Error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
