// ── Design Engine — Industries catalog (150+) ────────────────────────────
// Each entry maps a real-world business type to a category and a shortlist
// of art-direction ids (from artDirections.ts) that fit it by default,
// before any learned weights from Supabase are applied.

export interface IndustryEntry {
  id: string;
  es: string;
  en: string;
  category: string;
  defaultStyles: string[];
}

export const INDUSTRIES: IndustryEntry[] = [
  // ── Trades & Home Services ────────────────────────────────────────────
  { id: "roofing", es: "Techos", en: "Roofing", category: "Trades", defaultStyles: ["industrial", "rugged-industrial", "corporate"] },
  { id: "plumbing", es: "Plomería", en: "Plumbing", category: "Trades", defaultStyles: ["industrial", "modern", "friendly-family"] },
  { id: "electrical", es: "Electricidad", en: "Electrical", category: "Trades", defaultStyles: ["industrial", "high-tech", "corporate"] },
  { id: "hvac", es: "Aire Acondicionado y Calefacción", en: "HVAC", category: "Trades", defaultStyles: ["industrial", "corporate-minimal", "clinical-clean"] },
  { id: "construction", es: "Construcción", en: "Construction", category: "Trades", defaultStyles: ["industrial", "rugged-industrial", "executive"] },
  { id: "remodeling", es: "Remodelación", en: "Remodeling", category: "Trades", defaultStyles: ["modern", "industrial", "boutique-luxury"] },
  { id: "painting", es: "Pintura", en: "Painting Services", category: "Trades", defaultStyles: ["modern", "creative", "fresh-clean"] },
  { id: "flooring", es: "Pisos", en: "Flooring", category: "Trades", defaultStyles: ["modern-luxury", "industrial", "minimal"] },
  { id: "carpentry", es: "Carpintería", en: "Carpentry", category: "Trades", defaultStyles: ["rustic-natural", "artisan", "industrial"] },
  { id: "landscaping", es: "Jardinería y Paisajismo", en: "Landscaping", category: "Trades", defaultStyles: ["organic", "botanical", "earthy"] },
  { id: "tree-service", es: "Servicio de Árboles", en: "Tree Service", category: "Trades", defaultStyles: ["organic", "rugged-industrial", "earthy"] },
  { id: "pest-control", es: "Control de Plagas", en: "Pest Control", category: "Trades", defaultStyles: ["clinical-clean", "corporate", "security-bold"] },
  { id: "cleaning", es: "Limpieza", en: "Cleaning Services", category: "Trades", defaultStyles: ["fresh-clean", "friendly-family", "minimal"] },
  { id: "pressure-washing", es: "Lavado a Presión", en: "Pressure Washing", category: "Trades", defaultStyles: ["fresh-clean", "industrial", "modern"] },
  { id: "handyman", es: "Manitas / Todo Servicio", en: "Handyman", category: "Trades", defaultStyles: ["friendly-family", "industrial", "modern"] },
  { id: "locksmith", es: "Cerrajería", en: "Locksmith", category: "Trades", defaultStyles: ["security-bold", "authoritative", "corporate"] },
  { id: "garage-doors", es: "Puertas de Garaje", en: "Garage Doors", category: "Trades", defaultStyles: ["industrial", "modern", "corporate"] },
  { id: "fencing", es: "Cercas", en: "Fencing", category: "Trades", defaultStyles: ["rustic-natural", "industrial", "corporate"] },
  { id: "pool-service", es: "Servicio de Piscinas", en: "Pool Service", category: "Trades", defaultStyles: ["coastal", "fresh-clean", "modern-luxury"] },
  { id: "solar", es: "Energía Solar", en: "Solar Energy", category: "Trades", defaultStyles: ["high-tech", "futuristic", "corporate-bold"] },

  // ── Automotive ─────────────────────────────────────────────────────────
  { id: "auto-repair", es: "Taller Mecánico", en: "Auto Repair", category: "Automotive", defaultStyles: ["industrial", "rugged-industrial", "bold-modern"] },
  { id: "auto-body", es: "Hojalatería y Pintura", en: "Auto Body Shop", category: "Automotive", defaultStyles: ["industrial", "modern", "vibrant"] },
  { id: "auto-detailing", es: "Detallado Automotriz", en: "Auto Detailing", category: "Automotive", defaultStyles: ["modern-luxury", "neon-bold", "cyber"] },
  { id: "towing", es: "Grúas", en: "Towing", category: "Automotive", defaultStyles: ["industrial", "security-bold", "authoritative"] },
  { id: "car-dealership", es: "Concesionario de Autos", en: "Car Dealership", category: "Automotive", defaultStyles: ["corporate-bold", "modern-luxury", "executive"] },
  { id: "car-wash", es: "Lavado de Autos", en: "Car Wash", category: "Automotive", defaultStyles: ["fresh-clean", "vibrant", "modern"] },
  { id: "tire-shop", es: "Llantera", en: "Tire Shop", category: "Automotive", defaultStyles: ["industrial", "bold-modern", "corporate-bold"] },
  { id: "trucking", es: "Transporte y Fletes", en: "Trucking", category: "Automotive", defaultStyles: ["industrial", "corporate", "authoritative"] },
  { id: "motorcycle-repair", es: "Taller de Motocicletas", en: "Motorcycle Repair", category: "Automotive", defaultStyles: ["rugged-industrial", "urban-industrial", "vintage"] },
  { id: "rv-repair", es: "Reparación de RVs", en: "RV Repair", category: "Automotive", defaultStyles: ["industrial", "coastal", "modern"] },

  // ── Beauty & Wellness ──────────────────────────────────────────────────
  { id: "hair-salon", es: "Salón de Belleza", en: "Hair Salon", category: "Beauty", defaultStyles: ["boutique-luxury", "modern-luxury", "creative"] },
  { id: "barbershop", es: "Barbería", en: "Barbershop", category: "Beauty", defaultStyles: ["vintage", "classic-americana", "urban-industrial"] },
  { id: "nail-salon", es: "Salón de Uñas", en: "Nail Salon", category: "Beauty", defaultStyles: ["pop-color", "boutique-luxury", "playful"] },
  { id: "spa", es: "Spa", en: "Spa", category: "Beauty", defaultStyles: ["spa-wellness", "minimal", "coastal"] },
  { id: "massage-therapy", es: "Masajes Terapéuticos", en: "Massage Therapy", category: "Beauty", defaultStyles: ["spa-wellness", "organic", "scandinavian-minimal"] },
  { id: "medspa", es: "Medspa", en: "Medspa", category: "Beauty", defaultStyles: ["clinical-clean", "modern-luxury", "minimal"] },
  { id: "esthetics", es: "Estética Facial", en: "Esthetics", category: "Beauty", defaultStyles: ["spa-wellness", "boutique-luxury", "fresh-clean"] },
  { id: "makeup-artist", es: "Maquillaje Profesional", en: "Makeup Artist", category: "Beauty", defaultStyles: ["opulent", "vibrant", "editorial"] },
  { id: "eyelash-extensions", es: "Extensiones de Pestañas", en: "Eyelash Extensions", category: "Beauty", defaultStyles: ["boutique-luxury", "pop-color", "playful"] },
  { id: "tattoo", es: "Tatuajes", en: "Tattoo Studio", category: "Beauty", defaultStyles: ["urban-industrial", "creative", "neon-bold"] },
  { id: "piercing", es: "Perforaciones", en: "Piercing Studio", category: "Beauty", defaultStyles: ["urban-industrial", "neon-bold", "creative"] },
  { id: "waxing", es: "Depilación con Cera", en: "Waxing Studio", category: "Beauty", defaultStyles: ["spa-wellness", "fresh-clean", "minimal"] },

  // ── Health & Medical ───────────────────────────────────────────────────
  { id: "dental", es: "Dental", en: "Dental Practice", category: "Medical", defaultStyles: ["clinical-clean", "medical-trust", "corporate-minimal"] },
  { id: "chiropractic", es: "Quiropráctica", en: "Chiropractic", category: "Medical", defaultStyles: ["medical-trust", "spa-wellness", "clinical-clean"] },
  { id: "physical-therapy", es: "Terapia Física", en: "Physical Therapy", category: "Medical", defaultStyles: ["medical-trust", "fresh-clean", "friendly-family"] },
  { id: "family-medicine", es: "Medicina Familiar", en: "Family Medicine", category: "Medical", defaultStyles: ["clinical-clean", "friendly-family", "medical-trust"] },
  { id: "dermatology", es: "Dermatología", en: "Dermatology", category: "Medical", defaultStyles: ["clinical-clean", "modern-luxury", "minimal"] },
  { id: "optometry", es: "Optometría", en: "Optometry", category: "Medical", defaultStyles: ["clinical-clean", "modern", "geometric-modern"] },
  { id: "veterinary", es: "Veterinaria", en: "Veterinary Clinic", category: "Medical", defaultStyles: ["friendly-family", "medical-trust", "organic"] },
  { id: "mental-health", es: "Salud Mental", en: "Mental Health Counseling", category: "Medical", defaultStyles: ["scandinavian-minimal", "spa-wellness", "organic"] },
  { id: "home-health-care", es: "Cuidado a Domicilio", en: "Home Health Care", category: "Medical", defaultStyles: ["friendly-family", "medical-trust", "community-warm"] },
  { id: "urgent-care", es: "Clínica de Urgencias", en: "Urgent Care", category: "Medical", defaultStyles: ["clinical-clean", "corporate-bold", "authoritative"] },
  { id: "pharmacy", es: "Farmacia", en: "Pharmacy", category: "Medical", defaultStyles: ["clinical-clean", "friendly-family", "medical-trust"] },
  { id: "nutritionist", es: "Nutrición", en: "Nutritionist", category: "Medical", defaultStyles: ["organic", "fresh-clean", "spa-wellness"] },

  // ── Legal & Finance ────────────────────────────────────────────────────
  { id: "law-firm", es: "Bufete de Abogados", en: "Law Firm", category: "Legal", defaultStyles: ["executive", "institutional", "authoritative"] },
  { id: "personal-injury-law", es: "Abogado de Lesiones Personales", en: "Personal Injury Law", category: "Legal", defaultStyles: ["authoritative", "corporate-bold", "executive"] },
  { id: "immigration-law", es: "Abogado de Inmigración", en: "Immigration Law", category: "Legal", defaultStyles: ["executive", "friendly-family", "institutional"] },
  { id: "accounting", es: "Contabilidad", en: "Accounting Firm", category: "Legal", defaultStyles: ["corporate-minimal", "executive", "swiss-minimal"] },
  { id: "tax-preparation", es: "Preparación de Impuestos", en: "Tax Preparation", category: "Legal", defaultStyles: ["corporate", "corporate-minimal", "institutional"] },
  { id: "financial-advisor", es: "Asesor Financiero", en: "Financial Advisor", category: "Legal", defaultStyles: ["executive", "corporate-bold", "modern-luxury"] },
  { id: "insurance-agency", es: "Agencia de Seguros", en: "Insurance Agency", category: "Legal", defaultStyles: ["corporate", "authoritative", "institutional"] },
  { id: "notary", es: "Notaría", en: "Notary Public", category: "Legal", defaultStyles: ["institutional", "executive", "corporate-minimal"] },
  { id: "bail-bonds", es: "Fianzas", en: "Bail Bonds", category: "Legal", defaultStyles: ["authoritative", "security-bold", "corporate-bold"] },
  { id: "mortgage-broker", es: "Corredor Hipotecario", en: "Mortgage Broker", category: "Legal", defaultStyles: ["executive", "corporate", "modern-luxury"] },

  // ── Real Estate ────────────────────────────────────────────────────────
  { id: "real-estate-agent", es: "Agente de Bienes Raíces", en: "Real Estate Agent", category: "Real Estate", defaultStyles: ["modern-luxury", "executive", "editorial"] },
  { id: "property-management", es: "Administración de Propiedades", en: "Property Management", category: "Real Estate", defaultStyles: ["corporate", "modern", "institutional"] },
  { id: "home-inspection", es: "Inspección de Casas", en: "Home Inspection", category: "Real Estate", defaultStyles: ["clinical-clean", "corporate-minimal", "authoritative"] },
  { id: "title-company", es: "Compañía de Títulos", en: "Title Company", category: "Real Estate", defaultStyles: ["institutional", "executive", "corporate"] },
  { id: "commercial-real-estate", es: "Bienes Raíces Comerciales", en: "Commercial Real Estate", category: "Real Estate", defaultStyles: ["executive", "corporate-bold", "modern-editorial"] },
  { id: "vacation-rentals", es: "Rentas Vacacionales", en: "Vacation Rentals", category: "Real Estate", defaultStyles: ["coastal", "modern-luxury", "fresh-clean"] },
  { id: "apartment-complex", es: "Complejo de Apartamentos", en: "Apartment Complex", category: "Real Estate", defaultStyles: ["modern", "friendly-family", "corporate-minimal"] },
  { id: "interior-design", es: "Diseño de Interiores", en: "Interior Design", category: "Real Estate", defaultStyles: ["modern-luxury", "scandinavian-minimal", "editorial"] },

  // ── Food & Beverage ────────────────────────────────────────────────────
  { id: "restaurant", es: "Restaurante", en: "Restaurant", category: "Food", defaultStyles: ["gourmet", "culinary-elegant", "modern"] },
  { id: "fast-casual", es: "Comida Rápida Casual", en: "Fast Casual", category: "Food", defaultStyles: ["vibrant", "pop-color", "friendly-family"] },
  { id: "food-truck", es: "Camión de Comida", en: "Food Truck", category: "Food", defaultStyles: ["playful", "vibrant", "urban-industrial"] },
  { id: "bakery", es: "Panadería", en: "Bakery", category: "Food", defaultStyles: ["artisan", "farm-to-table", "handcrafted"] },
  { id: "coffee-shop", es: "Cafetería", en: "Coffee Shop", category: "Food", defaultStyles: ["artisan", "urban-industrial", "scandinavian-minimal"] },
  { id: "bar-pub", es: "Bar / Pub", en: "Bar & Pub", category: "Food", defaultStyles: ["urban-industrial", "vintage", "neon-bold"] },
  { id: "brewery", es: "Cervecería", en: "Brewery", category: "Food", defaultStyles: ["rugged-industrial", "vintage", "urban-industrial"] },
  { id: "winery", es: "Viñedo", en: "Winery", category: "Food", defaultStyles: ["heritage-luxury", "earthy", "editorial"] },
  { id: "catering", es: "Catering", en: "Catering", category: "Food", defaultStyles: ["gourmet", "culinary-elegant", "opulent"] },
  { id: "pizzeria", es: "Pizzería", en: "Pizzeria", category: "Food", defaultStyles: ["classic-americana", "retro-diner", "vibrant"] },
  { id: "food-delivery", es: "Entrega de Comida", en: "Food Delivery", category: "Food", defaultStyles: ["tech-startup", "vibrant", "modern"] },
  { id: "juice-bar", es: "Bar de Jugos", en: "Juice Bar", category: "Food", defaultStyles: ["fresh-clean", "organic", "vibrant"] },
  { id: "ice-cream-shop", es: "Heladería", en: "Ice Cream Shop", category: "Food", defaultStyles: ["playful", "pop-color", "retro-diner"] },
  { id: "meal-prep", es: "Preparación de Comidas", en: "Meal Prep Service", category: "Food", defaultStyles: ["fresh-clean", "organic", "tech-startup"] },
  { id: "butcher-shop", es: "Carnicería", en: "Butcher Shop", category: "Food", defaultStyles: ["rustic-natural", "farm-to-table", "classic-americana"] },

  // ── Retail & Shopping ──────────────────────────────────────────────────
  { id: "boutique-clothing", es: "Boutique de Ropa", en: "Boutique Clothing", category: "Retail", defaultStyles: ["boutique-luxury", "editorial", "modern-luxury"] },
  { id: "jewelry-store", es: "Joyería", en: "Jewelry Store", category: "Retail", defaultStyles: ["luxury", "opulent", "heritage-luxury"] },
  { id: "florist", es: "Florería", en: "Florist", category: "Retail", defaultStyles: ["botanical", "whimsical", "boutique-luxury"] },
  { id: "furniture-store", es: "Mueblería", en: "Furniture Store", category: "Retail", defaultStyles: ["scandinavian-minimal", "modern-luxury", "rustic-natural"] },
  { id: "gift-shop", es: "Tienda de Regalos", en: "Gift Shop", category: "Retail", defaultStyles: ["playful", "handcrafted", "whimsical"] },
  { id: "bookstore", es: "Librería", en: "Bookstore", category: "Retail", defaultStyles: ["editorial", "vintage", "scandinavian-minimal"] },
  { id: "toy-store", es: "Juguetería", en: "Toy Store", category: "Retail", defaultStyles: ["playful", "vibrant", "pop-color"] },
  { id: "pet-store", es: "Tienda de Mascotas", en: "Pet Store", category: "Retail", defaultStyles: ["friendly-family", "playful", "organic"] },
  { id: "smoke-shop", es: "Tienda de Fumadores", en: "Smoke Shop", category: "Retail", defaultStyles: ["urban-industrial", "neon-bold", "cyber"] },
  { id: "liquor-store", es: "Licorería", en: "Liquor Store", category: "Retail", defaultStyles: ["modern-luxury", "vintage", "urban-industrial"] },

  // ── Technology ─────────────────────────────────────────────────────────
  { id: "it-support", es: "Soporte de TI", en: "IT Support", category: "Technology", defaultStyles: ["high-tech", "corporate-minimal", "tech-startup"] },
  { id: "software-development", es: "Desarrollo de Software", en: "Software Development", category: "Technology", defaultStyles: ["tech-startup", "high-tech", "geometric-modern"] },
  { id: "web-design", es: "Diseño Web", en: "Web Design", category: "Technology", defaultStyles: ["modern-editorial", "geometric-modern", "creative"] },
  { id: "cybersecurity", es: "Ciberseguridad", en: "Cybersecurity", category: "Technology", defaultStyles: ["cyber", "authoritative", "high-tech"] },
  { id: "cell-phone-repair", es: "Reparación de Celulares", en: "Cell Phone Repair", category: "Technology", defaultStyles: ["tech-startup", "vibrant", "modern"] },
  { id: "computer-repair", es: "Reparación de Computadoras", en: "Computer Repair", category: "Technology", defaultStyles: ["high-tech", "corporate-minimal", "modern"] },
  { id: "data-analytics", es: "Análisis de Datos", en: "Data Analytics", category: "Technology", defaultStyles: ["high-tech", "swiss-minimal", "corporate-bold"] },
  { id: "app-development", es: "Desarrollo de Apps", en: "App Development", category: "Technology", defaultStyles: ["tech-startup", "vibrant", "geometric-modern"] },
  { id: "telecom", es: "Telecomunicaciones", en: "Telecom", category: "Technology", defaultStyles: ["corporate-bold", "futuristic", "high-tech"] },
  { id: "drone-services", es: "Servicios de Drones", en: "Drone Services", category: "Technology", defaultStyles: ["futuristic", "high-tech", "modern"] },

  // ── Creative & Media ───────────────────────────────────────────────────
  { id: "photography", es: "Fotografía", en: "Photography", category: "Creative", defaultStyles: ["editorial", "modern-luxury", "minimal"] },
  { id: "videography", es: "Videografía", en: "Videography", category: "Creative", defaultStyles: ["editorial", "cyber", "modern-editorial"] },
  { id: "graphic-design", es: "Diseño Gráfico", en: "Graphic Design", category: "Creative", defaultStyles: ["creative", "geometric-modern", "vibrant"] },
  { id: "marketing-agency", es: "Agencia de Marketing", en: "Marketing Agency", category: "Creative", defaultStyles: ["bold-modern", "vibrant", "modern-editorial"] },
  { id: "dj-services", es: "DJ / Entretenimiento", en: "DJ & Entertainment", category: "Creative", defaultStyles: ["neon-bold", "cyber", "vibrant"] },
  { id: "music-production", es: "Producción Musical", en: "Music Production", category: "Creative", defaultStyles: ["cyber", "urban-industrial", "neon-bold"] },
  { id: "recording-studio", es: "Estudio de Grabación", en: "Recording Studio", category: "Creative", defaultStyles: ["urban-industrial", "cyber", "high-tech"] },
  { id: "art-gallery", es: "Galería de Arte", en: "Art Gallery", category: "Creative", defaultStyles: ["minimal", "editorial", "monochrome-minimal"] },
  { id: "sign-making", es: "Rotulación", en: "Sign Making", category: "Creative", defaultStyles: ["bold-modern", "vibrant", "industrial"] },
  { id: "printing-services", es: "Servicios de Impresión", en: "Printing Services", category: "Creative", defaultStyles: ["corporate-minimal", "swiss-minimal", "modern"] },
  { id: "social-media-management", es: "Gestión de Redes Sociales", en: "Social Media Management", category: "Creative", defaultStyles: ["vibrant", "tech-startup", "pop-color"] },
  { id: "content-creator", es: "Creador de Contenido", en: "Content Creator", category: "Creative", defaultStyles: ["vibrant", "playful", "modern-editorial"] },

  // ── Events & Entertainment ─────────────────────────────────────────────
  { id: "event-planning", es: "Planeación de Eventos", en: "Event Planning", category: "Events", defaultStyles: ["opulent", "boutique-luxury", "whimsical"] },
  { id: "wedding-planning", es: "Planeación de Bodas", en: "Wedding Planning", category: "Events", defaultStyles: ["luxury", "boutique-luxury", "whimsical"] },
  { id: "party-rental", es: "Renta de Fiestas", en: "Party Rental", category: "Events", defaultStyles: ["vibrant", "playful", "pop-color"] },
  { id: "bounce-house-rental", es: "Renta de Inflables", en: "Bounce House Rental", category: "Events", defaultStyles: ["playful", "vibrant", "pop-color"] },
  { id: "photo-booth", es: "Cabina de Fotos", en: "Photo Booth Rental", category: "Events", defaultStyles: ["neon-bold", "playful", "vibrant"] },
  { id: "banquet-hall", es: "Salón de Banquetes", en: "Banquet Hall", category: "Events", defaultStyles: ["opulent", "heritage-luxury", "editorial"] },
  { id: "catering-hall", es: "Salón de Eventos", en: "Event Venue", category: "Events", defaultStyles: ["luxury", "modern-luxury", "editorial"] },
  { id: "amusement", es: "Entretenimiento Familiar", en: "Family Entertainment", category: "Events", defaultStyles: ["playful", "vibrant", "friendly-family"] },
  { id: "bowling-alley", es: "Boliche", en: "Bowling Alley", category: "Events", defaultStyles: ["retro-diner", "neon-bold", "vintage"] },
  { id: "escape-room", es: "Cuarto de Escape", en: "Escape Room", category: "Events", defaultStyles: ["cyber", "urban-industrial", "neon-bold"] },

  // ── Education ──────────────────────────────────────────────────────────
  { id: "tutoring", es: "Tutorías", en: "Tutoring", category: "Education", defaultStyles: ["friendly-family", "modern", "fresh-clean"] },
  { id: "daycare", es: "Guardería", en: "Daycare", category: "Education", defaultStyles: ["playful", "friendly-family", "community-warm"] },
  { id: "preschool", es: "Preescolar", en: "Preschool", category: "Education", defaultStyles: ["playful", "whimsical", "friendly-family"] },
  { id: "driving-school", es: "Escuela de Manejo", en: "Driving School", category: "Education", defaultStyles: ["corporate-minimal", "friendly-family", "modern"] },
  { id: "music-lessons", es: "Clases de Música", en: "Music Lessons", category: "Education", defaultStyles: ["editorial", "creative", "friendly-family"] },
  { id: "language-school", es: "Escuela de Idiomas", en: "Language School", category: "Education", defaultStyles: ["modern", "fresh-clean", "friendly-family"] },
  { id: "test-prep", es: "Preparación de Exámenes", en: "Test Prep", category: "Education", defaultStyles: ["corporate-minimal", "swiss-minimal", "modern"] },
  { id: "vocational-training", es: "Capacitación Vocacional", en: "Vocational Training", category: "Education", defaultStyles: ["industrial", "corporate", "modern"] },

  // ── Nonprofit & Community ──────────────────────────────────────────────
  { id: "nonprofit", es: "Organización sin Fines de Lucro", en: "Nonprofit", category: "Nonprofit", defaultStyles: ["community-warm", "friendly-family", "organic"] },
  { id: "church", es: "Iglesia", en: "Church", category: "Nonprofit", defaultStyles: ["heritage-luxury", "community-warm", "editorial"] },
  { id: "community-center", es: "Centro Comunitario", en: "Community Center", category: "Nonprofit", defaultStyles: ["friendly-family", "community-warm", "vibrant"] },
  { id: "animal-shelter", es: "Refugio de Animales", en: "Animal Shelter", category: "Nonprofit", defaultStyles: ["organic", "friendly-family", "community-warm"] },
  { id: "food-bank", es: "Banco de Alimentos", en: "Food Bank", category: "Nonprofit", defaultStyles: ["community-warm", "organic", "friendly-family"] },
  { id: "youth-organization", es: "Organización Juvenil", en: "Youth Organization", category: "Nonprofit", defaultStyles: ["vibrant", "community-warm", "playful"] },

  // ── Professional Services ──────────────────────────────────────────────
  { id: "consulting", es: "Consultoría", en: "Consulting", category: "Professional", defaultStyles: ["executive", "corporate-minimal", "swiss-minimal"] },
  { id: "business-coaching", es: "Coaching Empresarial", en: "Business Coaching", category: "Professional", defaultStyles: ["bold-modern", "executive", "corporate-bold"] },
  { id: "hr-staffing", es: "Reclutamiento de Personal", en: "HR & Staffing", category: "Professional", defaultStyles: ["corporate", "friendly-family", "modern"] },
  { id: "translation-services", es: "Servicios de Traducción", en: "Translation Services", category: "Professional", defaultStyles: ["corporate-minimal", "modern", "editorial"] },
  { id: "virtual-assistant", es: "Asistente Virtual", en: "Virtual Assistant", category: "Professional", defaultStyles: ["tech-startup", "modern", "friendly-family"] },
  { id: "bookkeeping", es: "Contabilidad Básica", en: "Bookkeeping", category: "Professional", defaultStyles: ["corporate-minimal", "swiss-minimal", "institutional"] },
  { id: "architecture", es: "Arquitectura", en: "Architecture", category: "Professional", defaultStyles: ["swiss-minimal", "modern-editorial", "monochrome-minimal"] },
  { id: "engineering", es: "Ingeniería", en: "Engineering Firm", category: "Professional", defaultStyles: ["blueprint-industrial", "corporate", "high-tech"] },
  { id: "surveying", es: "Topografía", en: "Land Surveying", category: "Professional", defaultStyles: ["blueprint-industrial", "corporate-minimal", "institutional"] },
  { id: "security-services", es: "Servicios de Seguridad", en: "Security Services", category: "Professional", defaultStyles: ["security-bold", "authoritative", "corporate-bold"] },

  // ── Fitness & Sports ───────────────────────────────────────────────────
  { id: "gym", es: "Gimnasio", en: "Gym", category: "Fitness", defaultStyles: ["bold-modern", "neon-bold", "industrial"] },
  { id: "personal-training", es: "Entrenamiento Personal", en: "Personal Training", category: "Fitness", defaultStyles: ["bold-modern", "vibrant", "modern"] },
  { id: "yoga-studio", es: "Estudio de Yoga", en: "Yoga Studio", category: "Fitness", defaultStyles: ["spa-wellness", "scandinavian-minimal", "organic"] },
  { id: "martial-arts", es: "Artes Marciales", en: "Martial Arts", category: "Fitness", defaultStyles: ["authoritative", "bold-modern", "urban-industrial"] },
  { id: "dance-studio", es: "Estudio de Baile", en: "Dance Studio", category: "Fitness", defaultStyles: ["vibrant", "editorial", "playful"] },
  { id: "sports-league", es: "Liga Deportiva", en: "Sports League", category: "Fitness", defaultStyles: ["bold-modern", "vibrant", "corporate-bold"] },
  { id: "golf-course", es: "Campo de Golf", en: "Golf Course", category: "Fitness", defaultStyles: ["heritage-luxury", "executive", "coastal"] },
  { id: "swim-school", es: "Escuela de Natación", en: "Swim School", category: "Fitness", defaultStyles: ["coastal", "fresh-clean", "friendly-family"] },

  // ── Pets & Animals ─────────────────────────────────────────────────────
  { id: "pet-grooming", es: "Estética Canina", en: "Pet Grooming", category: "Pets", defaultStyles: ["playful", "friendly-family", "fresh-clean"] },
  { id: "dog-training", es: "Entrenamiento Canino", en: "Dog Training", category: "Pets", defaultStyles: ["friendly-family", "organic", "authoritative"] },
  { id: "pet-boarding", es: "Hospedaje de Mascotas", en: "Pet Boarding", category: "Pets", defaultStyles: ["friendly-family", "playful", "organic"] },
  { id: "pet-sitting", es: "Cuidado de Mascotas", en: "Pet Sitting", category: "Pets", defaultStyles: ["friendly-family", "community-warm", "organic"] },
  { id: "equestrian", es: "Servicios Ecuestres", en: "Equestrian Services", category: "Pets", defaultStyles: ["heritage-luxury", "rustic-natural", "earthy"] },

  // ── Travel & Hospitality ───────────────────────────────────────────────
  { id: "travel-agency", es: "Agencia de Viajes", en: "Travel Agency", category: "Travel", defaultStyles: ["coastal", "modern-luxury", "editorial"] },
  { id: "hotel", es: "Hotel", en: "Hotel", category: "Travel", defaultStyles: ["luxury", "modern-luxury", "coastal"] },
  { id: "bed-and-breakfast", es: "Hostal / B&B", en: "Bed & Breakfast", category: "Travel", defaultStyles: ["rustic-natural", "heritage-luxury", "coastal"] },
  { id: "tour-guide", es: "Guía de Turismo", en: "Tour Guide", category: "Travel", defaultStyles: ["organic", "coastal", "vibrant"] },
  { id: "limo-service", es: "Servicio de Limusinas", en: "Limo Service", category: "Travel", defaultStyles: ["executive", "opulent", "modern-luxury"] },
  { id: "airbnb-host", es: "Anfitrión de Airbnb", en: "Airbnb Host", category: "Travel", defaultStyles: ["scandinavian-minimal", "coastal", "fresh-clean"] },

  // ── Industrial & Manufacturing ─────────────────────────────────────────
  { id: "manufacturing", es: "Manufactura", en: "Manufacturing", category: "Industrial", defaultStyles: ["industrial", "blueprint-industrial", "corporate"] },
  { id: "machine-shop", es: "Taller de Maquinaria", en: "Machine Shop", category: "Industrial", defaultStyles: ["rugged-industrial", "blueprint-industrial", "industrial"] },
  { id: "welding", es: "Soldadura", en: "Welding Services", category: "Industrial", defaultStyles: ["rugged-industrial", "industrial", "urban-industrial"] },
  { id: "warehousing", es: "Almacenamiento", en: "Warehousing", category: "Industrial", defaultStyles: ["industrial", "corporate", "blueprint-industrial"] },
  { id: "industrial-supply", es: "Suministros Industriales", en: "Industrial Supply", category: "Industrial", defaultStyles: ["industrial", "corporate-bold", "authoritative"] },
  { id: "recycling", es: "Reciclaje", en: "Recycling Services", category: "Industrial", defaultStyles: ["organic", "industrial", "fresh-clean"] },

  // ── Agriculture ────────────────────────────────────────────────────────
  { id: "farming", es: "Agricultura", en: "Farming", category: "Agriculture", defaultStyles: ["rustic-natural", "earthy", "farm-to-table"] },
  { id: "nursery-garden-center", es: "Vivero", en: "Nursery & Garden Center", category: "Agriculture", defaultStyles: ["botanical", "organic", "earthy"] },
  { id: "beekeeping", es: "Apicultura", en: "Beekeeping", category: "Agriculture", defaultStyles: ["rustic-natural", "handcrafted", "earthy"] },
  { id: "dairy-farm", es: "Granja Lechera", en: "Dairy Farm", category: "Agriculture", defaultStyles: ["farm-to-table", "rustic-natural", "classic-americana"] },
  { id: "vineyard", es: "Viñedo Agrícola", en: "Vineyard", category: "Agriculture", defaultStyles: ["heritage-luxury", "earthy", "editorial"] },

  // ── Transportation & Logistics ─────────────────────────────────────────
  { id: "moving-company", es: "Mudanzas", en: "Moving Company", category: "Transportation", defaultStyles: ["corporate-bold", "industrial", "friendly-family"] },
  { id: "courier-delivery", es: "Mensajería", en: "Courier & Delivery", category: "Transportation", defaultStyles: ["tech-startup", "vibrant", "corporate-bold"] },
  { id: "logistics", es: "Logística", en: "Logistics", category: "Transportation", defaultStyles: ["corporate", "industrial", "authoritative"] },
  { id: "rideshare-fleet", es: "Flotilla de Transporte", en: "Rideshare Fleet", category: "Transportation", defaultStyles: ["modern", "corporate-bold", "tech-startup"] },
  { id: "boat-services", es: "Servicios Náuticos", en: "Boat Services", category: "Transportation", defaultStyles: ["coastal", "modern-luxury", "industrial"] },
  { id: "aviation-services", es: "Servicios de Aviación", en: "Aviation Services", category: "Transportation", defaultStyles: ["executive", "futuristic", "authoritative"] },
];

export const DEFAULT_INDUSTRY_STYLES = ["corporate", "modern"];

/** Loose match free-text industry input against the catalog (case/diacritic-insensitive). */
export function findIndustry(freeText: string): IndustryEntry | undefined {
  const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const needle = norm(freeText);
  if (!needle) return undefined;
  return (
    INDUSTRIES.find((i) => norm(i.es) === needle || norm(i.en) === needle) ||
    INDUSTRIES.find((i) => norm(i.es).includes(needle) || norm(i.en).includes(needle) || needle.includes(norm(i.en)) || needle.includes(norm(i.es)))
  );
}
