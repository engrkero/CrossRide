import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Plus, 
  Trash2, 
  Navigation, 
  CreditCard, 
  QrCode, 
  PhoneCall, 
  Clock, 
  Shield, 
  Check, 
  Video, 
  Smartphone,
  Wallet as WalletIcon,
  X
} from 'lucide-react';
import { Trip, FleetTier, UserWallet, FleetVehicle } from '../types';
import { createNewTrip, fetchWallet, topUpPaystackWallet, triggerLiveSos, parseAndDispatchOfflineSms } from '../services/api';
import { ThreeVehicleCanvas } from './ThreeVehicleCanvas';
import confetti from 'canvas-confetti';

interface PassengerAppProps {
  activeTrip: Trip | null;
  vehicles: FleetVehicle[];
  onTripCreated: (trip: Trip) => void;
  onOpenSos: (tripToken: string) => void;
}

const PRESET_LOCATIONS = [
  { address: 'Victoria Island Financial Center, Tower 1', lat: 6.4281, lng: 3.4219 },
  { address: 'Eko Atlantic Boulevard, Marina Gate', lat: 6.4150, lng: 3.4090 },
  { address: 'Ikoyi Executive Club, Parkview Estate', lat: 6.4531, lng: 3.4350 },
  { address: 'Murtala Muhammed International Airport (LOS), VIP Terminal', lat: 6.5774, lng: 3.3212 },
  { address: 'Lekki Phase 1, Admiralty Way High-Street', lat: 6.4474, lng: 3.4723 },
  { address: 'Civic Centre Event Plaza, Ozumba Mbadiwe', lat: 6.4355, lng: 3.4172 },
];

export const PassengerApp: React.FC<PassengerAppProps> = ({
  activeTrip,
  vehicles,
  onTripCreated,
  onOpenSos,
}) => {
  // Form State
  const [passengerName, setPassengerName] = useState('Alex Vance');
  const [passengerPhone, setPassengerPhone] = useState('+234-802-992-1842');
  const [tier, setTier] = useState<FleetTier>('executive');
  
  const [pickup, setPickup] = useState(PRESET_LOCATIONS[0]);
  const [dropoff, setDropoff] = useState(PRESET_LOCATIONS[3]);
  const [additionalStops, setAdditionalStops] = useState<{ address: string; lat: number; lng: number }[]>([]);
  
  const [referralCode, setReferralCode] = useState('');
  const [referralApplied, setReferralApplied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'paystack_wallet' | 'paystack_virtual_acct' | 'zap_qr'>('paystack_wallet');
  
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Wallet & Modals
  const [wallet, setWallet] = useState<UserWallet | null>(null);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsPayload, setSmsPayload] = useState('CR#dp3w#dp3t#executive');
  const [smsResult, setSmsResult] = useState<string | null>(null);
  const [topUpAmount, setTopUpAmount] = useState(50);
  const [isTopUpLoading, setIsTopUpLoading] = useState(false);

  // Load wallet on mount
  useEffect(() => {
    fetchWallet('pass_usr_alex99').then(setWallet).catch(() => {});
  }, []);

  // Distance & Price Calculations (locked upfront pricing)
  const estimatedKm = Math.max(12.4 + additionalStops.length * 4.2, 5.0);
  const estimatedMin = Math.round(estimatedKm * 2.1);

  const baseRate = tier === 'executive' ? 4.50 : 1.85;
  const kmRate = tier === 'executive' ? 1.75 : 0.85;
  const minRate = tier === 'executive' ? 0.55 : 0.25;

  const rawFare = baseRate + (estimatedKm * kmRate) + (estimatedMin * minRate);
  const discount = referralApplied ? 5.00 : 0.00;
  const finalFare = Math.max(rawFare - discount, 2.00);

  // Handle Add / Remove Stop
  const handleAddStop = () => {
    if (additionalStops.length >= 3) return;
    const available = PRESET_LOCATIONS.filter(
      (loc) => loc.address !== pickup.address && loc.address !== dropoff.address && !additionalStops.some(s => s.address === loc.address)
    );
    const nextStop = available[0] || PRESET_LOCATIONS[2];
    setAdditionalStops([...additionalStops, nextStop]);
  };

  const handleRemoveStop = (index: number) => {
    setAdditionalStops(additionalStops.filter((_, i) => i !== index));
  };

  // Handle Apply Referral Token
  const handleApplyReferral = () => {
    if (!referralCode.trim()) return;
    setReferralApplied(true);
    confetti({ particleCount: 40, spread: 60 });
  };

  // Handle Submit Booking
  const handleBookRide = async () => {
    setIsBooking(true);
    setBookingError(null);
    try {
      const result = await createNewTrip({
        passengerName,
        passengerPhone,
        tier,
        pickup,
        dropoff,
        additionalStops,
        referralCode: referralApplied ? referralCode : undefined,
        paymentMethod,
      });
      onTripCreated(result.trip);
      confetti({ particleCount: 60, spread: 70 });
    } catch (err: any) {
      setBookingError(err.message || 'Booking request failed');
    } finally {
      setIsBooking(false);
    }
  };

  // Handle SOS Click
  const handleSosClick = async () => {
    if (!activeTrip) return;
    try {
      const res = await triggerLiveSos(activeTrip.id, 'Passenger activated emergency assistance');
      onOpenSos(res.tripToken);
    } catch (e: any) {
      alert('SOS signal failed: ' + e.message);
    }
  };

  // Handle Top-up
  const handleTopUp = async () => {
    setIsTopUpLoading(true);
    try {
      const updated = await topUpPaystackWallet('pass_usr_alex99', topUpAmount);
      setWallet(updated);
      setShowWalletModal(false);
      confetti({ particleCount: 30, spread: 50 });
    } catch (e) {
      console.error(e);
    } finally {
      setIsTopUpLoading(false);
    }
  };

  // Handle SMS Dispatch
  const handleSmsDispatch = async () => {
    try {
      const res = await parseAndDispatchOfflineSms(smsPayload);
      setSmsResult(res.message);
    } catch (e: any) {
      setSmsResult('SMS Gateway Error: ' + e.message);
    }
  };

  const assignedVehicle = vehicles.find((v) => v.id === activeTrip?.vehicleId) || vehicles[0];

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header Bar with Wallet & Quick Action Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm">
          <div>
            <span className="text-xs font-bold tracking-wider text-blue-600 uppercase">
              Passenger Portal
            </span>
            <h1 className="text-2xl font-bold text-slate-950 font-display mt-0.5">
              Book Executive Chauffeur
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              100% company-owned vehicles with locked upfront rates.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSmsModal(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all"
            >
              <Smartphone className="w-4 h-4 text-slate-600" />
              <span>Offline SMS Booking</span>
            </button>

            <button
              onClick={() => setShowWalletModal(true)}
              className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-sm transition-all"
            >
              <WalletIcon className="w-4 h-4 text-slate-300" />
              <span>Wallet: ${wallet ? wallet.balance.toFixed(2) : '145.50'}</span>
            </button>
          </div>
        </div>

        {/* ACTIVE TRIP BANNER (if ride in progress or arriving) */}
        {activeTrip && activeTrip.status !== 'completed' && activeTrip.status !== 'cancelled' && (
          <div className="p-6 rounded-2xl bg-white border-2 border-blue-600 shadow-md space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 uppercase">
                    Trip #{activeTrip.id.substring(0, 10)}
                  </span>
                  <span className="text-sm font-semibold text-slate-700">
                    Status: <span className="text-blue-600 capitalize">{activeTrip.status.replace('_', ' ')}</span>
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-950 mt-1 font-display">
                  {assignedVehicle?.model || '2026 Toyota Alphard Hybrid VIP'}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  Chauffeur: <strong>{assignedVehicle?.driverName}</strong> (License Plate: {assignedVehicle?.plate})
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-xs text-slate-500 font-medium">Locked Fare</span>
                  <p className="text-2xl font-bold text-slate-950 font-display">${activeTrip.totalFare.toFixed(2)}</p>
                </div>

                <button
                  onClick={handleSosClick}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-2 shadow-sm"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>Emergency Assist (SOS)</span>
                </button>
              </div>
            </div>

            {/* Punctuality SLA Banner */}
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
              <div className="flex items-center gap-2 font-medium">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>On-Time Arrival Guarantee Active: 5% automatic credit applied if delay exceeds 20 minutes.</span>
              </div>
              <span className="font-semibold text-emerald-900">Protected</span>
            </div>
          </div>
        )}

        {/* Main Grid: Left Booking Form, Right 3D Visualizer & Fare Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Ride Booking Form (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-6">
              
              <div className="pb-4 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-950 font-display">
                  Select Locations & Fleet Tier
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Multi-stop planning supported up to 5 total waypoints.
                </p>
              </div>

              {/* Tier Selection */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Choose Fleet Class
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTier('executive')}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      tier === 'executive'
                        ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider">Executive VIP</span>
                      <span className="text-sm font-bold">$4.50 Base</span>
                    </div>
                    <h4 className={`text-base font-bold font-display mt-1 ${tier === 'executive' ? 'text-white' : 'text-slate-950'}`}>
                      Toyota Alphard VIP
                    </h4>
                    <p className={`text-xs mt-1 ${tier === 'executive' ? 'text-slate-300' : 'text-slate-500'}`}>
                      Lounge Captain Chairs, Wi-Fi & Privacy Partition
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTier('standard')}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      tier === 'standard'
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider">Standard</span>
                      <span className="text-sm font-bold">$1.85 Base</span>
                    </div>
                    <h4 className={`text-base font-bold font-display mt-1 ${tier === 'standard' ? 'text-white' : 'text-slate-950'}`}>
                      Toyota Corolla Hybrid
                    </h4>
                    <p className={`text-xs mt-1 ${tier === 'standard' ? 'text-blue-100' : 'text-slate-500'}`}>
                      Smooth 4-passenger ultra-low emission hybrid
                    </p>
                  </button>
                </div>
              </div>

              {/* Pickup & Destination Routing */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Route Details
                </label>

                {/* Pickup */}
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Pickup Location</span>
                  <select
                    value={pickup.address}
                    onChange={(e) => {
                      const loc = PRESET_LOCATIONS.find((l) => l.address === e.target.value);
                      if (loc) setPickup(loc);
                    }}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {PRESET_LOCATIONS.map((loc, idx) => (
                      <option key={idx} value={loc.address}>{loc.address}</option>
                    ))}
                  </select>
                </div>

                {/* Intermediate Stops */}
                {additionalStops.map((stop, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs font-bold text-slate-500 px-2">Stop {idx + 1}</span>
                    <select
                      value={stop.address}
                      onChange={(e) => {
                        const loc = PRESET_LOCATIONS.find((l) => l.address === e.target.value);
                        if (loc) {
                          const updated = [...additionalStops];
                          updated[idx] = loc;
                          setAdditionalStops(updated);
                        }
                      }}
                      className="flex-1 bg-transparent text-sm font-medium text-slate-900 focus:outline-none"
                    >
                      {PRESET_LOCATIONS.map((l, i) => (
                        <option key={i} value={l.address}>{l.address}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveStop(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {/* Add Stop Button */}
                {additionalStops.length < 3 && (
                  <button
                    type="button"
                    onClick={handleAddStop}
                    className="w-full py-2 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Waypoint Stop (Up to 3 additional stops)</span>
                  </button>
                )}

                {/* Dropoff Destination */}
                <div className="space-y-1 pt-1">
                  <span className="text-xs font-semibold text-slate-600">Destination</span>
                  <select
                    value={dropoff.address}
                    onChange={(e) => {
                      const loc = PRESET_LOCATIONS.find((l) => l.address === e.target.value);
                      if (loc) setDropoff(loc);
                    }}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {PRESET_LOCATIONS.map((loc, idx) => (
                      <option key={idx} value={loc.address}>{loc.address}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Guest Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Passenger Full Name</span>
                  <input
                    type="text"
                    value={passengerName}
                    onChange={(e) => setPassengerName(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-600">Phone (AES-256 Encrypted)</span>
                  <input
                    type="text"
                    value={passengerPhone}
                    onChange={(e) => setPassengerPhone(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Referral Voucher */}
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-600">Referral Code or Voucher</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter RIDE5FREE for $5 credit"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    className="flex-1 p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleApplyReferral}
                    className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
                {referralApplied && (
                  <p className="text-xs text-emerald-600 font-semibold mt-1">
                    ✓ Voucher applied: $5.00 discount credited.
                  </p>
                )}
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Payment Method
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('paystack_wallet')}
                    className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                      paymentMethod === 'paystack_wallet'
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    Paystack Wallet
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('paystack_virtual_acct')}
                    className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                      paymentMethod === 'paystack_virtual_acct'
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    Virtual Account
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('zap_qr')}
                    className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                      paymentMethod === 'zap_qr'
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    Zap QR Scan
                  </button>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="button"
                onClick={handleBookRide}
                disabled={isBooking}
                className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-sm transition-all flex items-center justify-center gap-2"
              >
                {isBooking ? 'Dispatching Nearest Vehicle...' : `Confirm & Request Chauffeur ($${finalFare.toFixed(2)})`}
              </button>

              {bookingError && (
                <p className="text-xs text-rose-600 font-semibold text-center">
                  {bookingError}
                </p>
              )}

            </div>
          </div>

          {/* Right: 3D Vehicle Preview & Locked Fare Breakdown (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* 3D Model Box */}
            <div className="h-[280px] w-full">
              <ThreeVehicleCanvas 
                tier={tier} 
                speedKmH={0} 
                interactive={true}
              />
            </div>

            {/* Locked Upfront Fare Breakdown */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
              <div className="pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">
                  Transparent Pricing Breakdown
                </span>
                <h4 className="text-lg font-bold text-slate-950 font-display mt-0.5">
                  Locked Upfront Quote
                </h4>
              </div>

              <div className="space-y-2.5 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Base Flag Drop</span>
                  <span className="font-semibold text-slate-900">${baseRate.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Distance ({estimatedKm.toFixed(1)} km)</span>
                  <span className="font-semibold text-slate-900">${(estimatedKm * kmRate).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Duration (~{estimatedMin} mins)</span>
                  <span className="font-semibold text-slate-900">${(estimatedMin * minRate).toFixed(2)}</span>
                </div>
                {referralApplied && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Voucher Discount</span>
                    <span>-$5.00</span>
                  </div>
                )}
                <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="text-base font-bold text-slate-950">Total Guaranteed Fare</span>
                  <span className="text-2xl font-bold text-slate-950 font-display">${finalFare.toFixed(2)}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-900">Included with your booking:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-500">
                  <li>20-minute on-time arrival SLA credit guarantee</li>
                  <li>5 minutes complimentary boarding grace window</li>
                  <li>In-cabin security dashcam protection</li>
                </ul>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Paystack Wallet Modal */}
      {showWalletModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 border border-slate-200 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-950 font-display">Paystack Digital Wallet</h3>
              <button onClick={() => setShowWalletModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="text-xs font-semibold text-slate-500 uppercase">Available Balance</span>
              <p className="text-3xl font-bold text-slate-950 font-display">${wallet?.balance.toFixed(2) || '145.50'}</p>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase">Dedicated Virtual Bank Account</span>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1 font-mono">
                <p className="text-slate-600">Bank: <strong className="text-slate-900">Wema Bank (CrossRide Paystack)</strong></p>
                <p className="text-slate-600">Account No: <strong className="text-blue-600">7920194821</strong></p>
                <p className="text-slate-600">Name: <strong className="text-slate-900">CrossRide Fiduciary / Alex Vance</strong></p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 uppercase">Instant Top-Up</span>
              <div className="flex gap-2">
                {[20, 50, 100].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setTopUpAmount(amt)}
                    className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition-all ${
                      topUpAmount === amt ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    +${amt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleTopUp}
                disabled={isTopUpLoading}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-all"
              >
                {isTopUpLoading ? 'Processing...' : `Deposit $${topUpAmount} Instantly`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline SMS Modal */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 border border-slate-200 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-950 font-display">Offline SMS Dispatch</h3>
              <button onClick={() => setShowSmsModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              When traveling in low network zones, send this pre-compiled geohash text to our Africa's Talking gateway number:
            </p>

            <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 font-mono text-sm text-slate-900 break-all">
              {smsPayload}
            </div>

            <button
              type="button"
              onClick={handleSmsDispatch}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-all"
            >
              Simulate Gateway Ingest
            </button>

            {smsResult && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                {smsResult}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
