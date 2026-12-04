import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Phone, Mail, Clock, MessageCircle } from 'lucide-react';
import { CompanyInfoSettings } from '@supermarket/shared';

interface ContactPageProps {
  companyInfo?: CompanyInfoSettings | null;
}

export const ContactPage: React.FC<ContactPageProps> = ({ companyInfo }) => {
  const storeName = companyInfo?.storeName || 'Retailmedium';
  const branches = companyInfo?.branches || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8 pb-12 max-w-5xl mx-auto"
    >
      <div className="relative overflow-hidden bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 text-white rounded-3xl p-8 sm:p-10 shadow-xl shadow-emerald-950/15 space-y-3">
        <div className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/15 blur-2xl" />
        <span className="inline-block px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/25 text-xs font-extrabold">
          Contact {storeName}
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Visit or Reach Our Neighbourhood Supermarket
        </h1>
        <p className="text-sm text-emerald-50 max-w-2xl leading-relaxed">
          Have a question about product pack sizes, morning vegetable arrivals, or bulk household orders? Reach our store desk directly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-emerald-100 p-6 shadow-md shadow-emerald-950/5 space-y-4">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
          <h2 className="font-extrabold text-base text-slate-900 pt-1">Flagship Store Information</h2>
          <div className="space-y-3.5 text-xs text-slate-600">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-slate-900">{storeName} Flagship Store</div>
                <div>{companyInfo?.address || '42 MG Road, Indiranagar Market Square'}</div>
                <div className="text-slate-500">{companyInfo?.city || 'Bengaluru, Karnataka 560038'}</div>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-slate-900">Opening Hours</div>
                <div>{companyInfo?.openingHours || 'Monday – Sunday: 7:00 AM – 10:30 PM'}</div>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-slate-900">Customer Desk</div>
                <div>{companyInfo?.phone || '+91 80 4123 7890'}</div>
              </div>
            </div>

            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-slate-900">Email Support</div>
                <div>{companyInfo?.email || 'support@retailmedium.in'}</div>
              </div>
            </div>

            {companyInfo?.socialLinks?.whatsapp && (
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">WhatsApp Order Desk</div>
                  <div>{companyInfo.socialLinks.whatsapp}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="relative overflow-hidden bg-white/95 backdrop-blur-md rounded-3xl border border-indigo-100 p-6 shadow-md shadow-indigo-950/5 space-y-4">
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-400 to-cyan-500" />
          <h2 className="font-extrabold text-base text-slate-900 pt-1">Neighbourhood Branches</h2>
          <div className="space-y-3 text-xs">
            {branches.length > 0 ? (
              branches.map((branch, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-gradient-to-r from-slate-50/90 to-emerald-50/40 border border-slate-200/80"
                >
                  <div className="font-extrabold text-slate-900">{branch.name}</div>
                  <div className="text-slate-600 mt-0.5">{branch.address}</div>
                  <div className="text-[11px] text-emerald-700 font-bold mt-1">
                    Hours: {branch.hours}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500">
                Serving neighbourhood deliveries daily from our flagship market square.
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
