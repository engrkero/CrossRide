import React, { useState } from 'react';
import { 
  Car, 
  User, 
  Lock, 
  ArrowRight,
  Clock,
  Shield,
  Smartphone,
  Check
} from 'lucide-react';
import { ThreeVehicleCanvas } from './ThreeVehicleCanvas';
import { FleetTier } from '../types';

interface LandingPageProps {
  onSelectPersona: (persona: 'passenger' | 'driver' | 'admin') => void;
  securePortalHash: string;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSelectPersona,
  securePortalHash,
}) => {
  const [selectedTier, setSelectedTier] = useState<FleetTier>('executive');

  return (
    <div className="w-full min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      
      {/* 1. Hero Section with 3D Studio Showcase */}
      <section className="relative pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200/80 bg-gradient-to-b from-white via-slate-50 to-slate-100/50">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left Hero Content */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-800 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              <span>100% Company-Owned Luxury Fleet</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 leading-[1.15] font-display">
              Executive Travel, <br />
              <span className="text-blue-600">Guaranteed.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl">
              Travel with certified full-time chauffeurs in standardized, company-maintained hybrid vehicles. Enjoy locked upfront fares, guest privacy, and our automated 20-minute on-time arrival guarantee.
            </p>

            {/* Persona Action CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onSelectPersona('passenger')}
                className="flex items-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow transition-all"
              >
                <span>Book a Ride</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onSelectPersona('driver')}
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-sm bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 shadow-2xs transition-all"
              >
                <Car className="w-4 h-4 text-slate-600" />
                <span>Driver Cockpit</span>
              </button>

              <button
                onClick={() => onSelectPersona('admin')}
                className="flex items-center gap-2 px-4 py-3.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-all"
                title="Fleet & Security Console"
              >
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                <span>Security Console</span>
              </button>
            </div>

            {/* Value Highlights */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200">
              <div>
                <p className="text-xs text-slate-500 font-medium">On-Time Arrival</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">20-Min Guarantee</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Pricing</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">Locked Upfront</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium">Privacy Protection</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">Zero PII Leaks</p>
              </div>
            </div>
          </div>

          {/* Right 3D Interactive Showcase */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <button
                  onClick={() => setSelectedTier('executive')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedTier === 'executive'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Executive Lounge (Alphard)
                </button>
                <button
                  onClick={() => setSelectedTier('standard')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    selectedTier === 'standard'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Standard Comfort (Corolla)
                </button>
              </div>

              <span className="text-xs text-slate-500 font-medium hidden sm:inline">
                Click & drag to inspect 360°
              </span>
            </div>

            {/* 3D Canvas Box */}
            <div className="h-[380px] sm:h-[440px] w-full">
              <ThreeVehicleCanvas 
                tier={selectedTier} 
                speedKmH={0}
                interactive={true}
              />
            </div>
          </div>

        </div>
      </section>

      {/* 2. Standardized Fleet & Rates */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="max-w-2xl mx-auto text-center mb-12 space-y-3">
          <span className="text-xs font-bold tracking-widest text-blue-600 uppercase">
            Transparent Pricing
          </span>
          <h2 className="text-3xl font-bold text-slate-950 tracking-tight font-display">
            Standardized Fleet. No Random Private Cars.
          </h2>
          <p className="text-base text-slate-600 leading-relaxed">
            Every vehicle in our fleet is owned, insured, and maintained by CrossRide with zero private contractor variation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Executive Tier Card */}
          <div className="p-8 rounded-2xl bg-white border-2 border-slate-900 shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 uppercase">
                    Flagship Executive
                  </span>
                  <h3 className="text-2xl font-bold text-slate-950 mt-2 font-display">
                    2026 Toyota Alphard Hybrid VIP
                  </h3>
                  <p className="text-sm text-slate-500 font-medium">Luxury 7-Passenger First-Class Cabin</p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-bold text-slate-950 font-display">$4.50</span>
                  <p className="text-xs text-slate-500 font-medium">Base + $1.75/km</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-700 pt-2 border-t border-slate-100">
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Reclining ottoman captain seats with massage & ventilation</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Soundproof privacy partition with high-speed in-cabin Wi-Fi</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Dual in-cabin safety dashcam stream with real-time assistance</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Certified top-tier chauffeur with executive protocol training</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onSelectPersona('passenger')}
              className="w-full py-3.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white font-semibold text-sm transition-all"
            >
              Book Executive Class
            </button>
          </div>

          {/* Standard Tier Card */}
          <div className="p-8 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 uppercase">
                    Daily Comfort
                  </span>
                  <h3 className="text-2xl font-bold text-slate-950 mt-2 font-display">
                    2026 Toyota Corolla LE Hybrid
                  </h3>
                  <p className="text-sm text-slate-500 font-medium">Modern 4-Passenger Eco Hybrid Sedan</p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-bold text-slate-950 font-display">$1.85</span>
                  <p className="text-xs text-slate-500 font-medium">Base + $0.85/km</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-slate-700 pt-2 border-t border-slate-100">
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Smooth electric-hybrid drive with quiet, climate-controlled cabin</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Multi-stop route planning with locked upfront fare calculation</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Automatic 5-minute complimentary grace waiting window</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>Instant payment via Paystack virtual account, card, or Zap QR</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => onSelectPersona('passenger')}
              className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-all"
            >
              Book Standard Comfort
            </button>
          </div>

        </div>
      </section>

      {/* 3. Core Guarantees & Features */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-white border-t border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto space-y-12">
          
          <div className="max-w-2xl">
            <span className="text-xs font-bold tracking-widest text-blue-600 uppercase">
              Our Commitments
            </span>
            <h2 className="text-3xl font-bold text-slate-950 mt-1 font-display">
              Designed for Reliability & Peace of Mind
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">On-Time Arrival Guarantee</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Punctuality is guaranteed. If your assigned driver arrives more than 20 minutes past the estimated arrival time, 5% of the fare is automatically credited back to your digital wallet.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Zero-PII Privacy Protection</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your personal phone number and private addresses are encrypted at the application layer. Raw contact details are never exposed to drivers or external databases.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 font-display">Offline SMS Dispatch</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                In areas with low network connectivity, dispatch rides offline via compact geohash SMS text messages directly to our carrier gateway.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* 4. Footer */}
      <footer className="mt-auto py-8 px-4 sm:px-6 lg:px-8 bg-slate-950 text-slate-400 text-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-300">
            <Shield className="w-4 h-4 text-blue-400" />
            <span className="font-bold text-white font-display">CrossRide Fleet Operations</span>
            <span>© 2026. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span>Paystack Certified</span>
            <span>•</span>
            <span>100% Owned Fleet</span>
            <span>•</span>
            <span>24/7 Dispatch Control</span>
          </div>
        </div>
      </footer>

    </div>
  );
};
