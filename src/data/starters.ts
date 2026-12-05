import type { StarterTemplate } from "../types.ts";

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: "ride-booking",
    label: "Ride Booking App",
    prompt:
      "Ek modern Ride Booking App banao jisme pickup aur drop location select karne ka form ho, ride options (Bike, Auto, Mini Car, Sedan) with estimated fare aur arrival time dikhein, live route map preview card ho, aur Confirm Ride click karne par driver details aur OTP ke sath booking status show ho.",
  },
  {
    id: "mobile-shop",
    label: "Mobile Shop Site",
    prompt:
      "Ek Mobile Shop e-commerce website banao jisme latest smartphones ki showcase grid ho, brand filter (Apple, Samsung, OnePlus, Xiaomi), price search, storage/color variant selector, working shopping cart drawer with quantity controls aur checkout summary ho.",
  },
  {
    id: "chat-app",
    label: "Chat App",
    prompt:
      "Ek clean real-time style Chat App banao jisme left sidebar mein contacts list aur unread badges hon, search contacts feature ho, active conversation window mein message bubbles with timestamps aur simulated smart reply ho, plus emoji quick reactions aur message input box ho.",
  },
  {
    id: "visitor-pass",
    label: "Visitor Pass App",
    prompt:
      "Ek Office / Society Visitor Pass Management App banao jisme naye visitor ka pass create karne ka form ho (naam, phone, purpose, host name), digital visitor pass card with unique pass ID aur SVG QR-style badge generate ho, aur active visitors check-in/check-out log table with search ho.",
  },
  {
    id: "play-store-dm",
    label: "Play Store + DM App",
    prompt:
      "Ek Play Store style Android mobile app banao jisme Direct Message (DM) system built-in ho: bottom navigation tabs (Home, Direct Messages, Store/Listing, Profile), users ko direct message bhejne ka 1-on-1 chat inbox with message history, new chat start karne ka button, read status, aur Play Store app install card with ratings & APK/PWA install guide ho.",
  },
];

export const FOLLOW_UP_SUGGESTIONS: string[] = [
  "Change theme color to deep emerald",
  "Add a booking form modal",
  "Make mobile layout cleaner",
  "Add dark mode toggle button",
];
