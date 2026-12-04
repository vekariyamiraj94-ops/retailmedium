import React from 'react';
import { motion } from 'framer-motion';
import { Leaf, ShieldCheck, Truck, Heart, Sparkles } from 'lucide-react';
import { CompanyInfoSettings } from '@supermarket/shared';

interface AboutPageProps {
  companyInfo?: CompanyInfoSettings | null;
}

const ICONS = [
  <Leaf className="w-5 h-5" />,
  <ShieldCheck className="w-5 h-5" />,
  <Truck className="w-5 h-5" />,
  <Heart className="w-5 h-5" />
];

const ICON_BG = [
  'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/20',
  'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/20',
  'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-indigo-500/20',
  'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-rose-500/20'
];

export const AboutPage: React.FC<AboutPageProps> = ({ companyInfo }) => {
  const storeName = companyInfo?.storeName || 'Retailmedium';
  const heading =
    companyInfo?.aboutHeading || 'Your Friendly Neighbourhood Indian Supermarket Chain';
  const summary =
    companyInfo?.aboutSummary ||
    'Retailmedium brings trusted Indian kitchen staples, morning-fresh produce, chilled dairy, bakery favourites, spices, personal care, and pooja essentials together under fair transparent INR pricing.';
  const mission =
    companyInfo?.aboutMission ||
    'Real-time inventory visibility and instant Smart Notifications whenever festive deals or fresh arrivals land in store.';
  const highlights = companyInfo?.aboutHighlights || [
    {
      title: 'Farm-to-Shelf Freshness',
      description: 'Fruits, vegetables, and dairy aisles replenished every morning.'
    },
    {
      title: 'Real-Time Savings Alerts',
      description: 'Smart Notifications Centre alerts shoppers immediately on discounts and restocks.'
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8 pb-12 max-w-5xl mx-auto"
    >
      <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 shadow-lg shadow-emerald-950/5 grid grid-cols-1 md:grid-cols-12">
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 via-teal-500 to-indigo-500 z-10" />
        <div className="md:col-span-7 p-8 sm:p-10 space-y-4">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>About {storeName}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {heading}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">{summary}</p>
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50/90 to-cyan-50/80 border border-emerald-200/70 text-xs text-emerald-950 font-medium leading-relaxed">
            <span className="font-extrabold uppercase tracking-wider text-[10px] text-emerald-700 block mb-1">
              Our Promise
            </span>
            {mission}
          </div>
        </div>

        <div className="md:col-span-5 relative min-h-[240px] bg-slate-100">
          <img
            src="/uploads/hero-indian-supermarket.jpg"
            alt={storeName}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/65 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white text-xs font-extrabold drop-shadow">
            18 Complete Supermarket Aisles · Daily INR (₹) Deals
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {highlights.map((item, idx) => (
          <motion.div
            key={idx}
            whileHover={{ y: -3 }}
            className="bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 hover:shadow-xl transition-all space-y-3"
          >
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-md ${
                ICON_BG[idx % ICON_BG.length]
              }`}
            >
              {ICONS[idx % ICONS.length]}
            </div>
            <h2 className="font-extrabold text-sm text-slate-900">{item.title}</h2>
            <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};
