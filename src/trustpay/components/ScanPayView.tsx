import { ChangeEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Flashlight,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react';
import { trustAudio } from '../audio';
import { formatINR, SAMPLE_MERCHANTS, TRUSTPAY_QR_BANNER } from '../data';
import { BankAccount, SampleMerchant } from '../types';
import { QrMatrixSvg } from './QrMatrixSvg';

interface ScanPayViewProps {
  accounts: BankAccount[];
  onInitiateUpiPayment: (payload: {
    title: string;
    subtitle: string;
    recipientUpi: string;
    amount: number;
    accountId: string;
    note?: string;
    category: 'scan';
  }) => void;
  onShowMyQr: () => void;
}

interface DetectedBarcode {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement | HTMLImageElement | ImageBitmap) => Promise<DetectedBarcode[]>;
}

function parseScannedQrPayload(raw: string): SampleMerchant {
  const trimmed = raw.trim();
  if (trimmed.toLowerCase().startsWith('upi://pay')) {
    try {
      const url = new URL(trimmed);
      const pa = url.searchParams.get('pa') || 'merchant@trustpay';
      const pn = url.searchParams.get('pn') || pa.split('@')[0].toUpperCase();
      const am = Number(url.searchParams.get('am') || '150');
      return {
        id: `qr-${Date.now()}`,
        name: decodeURIComponent(pn),
        upiId: pa,
        category: 'Live Scanned UPI QR',
        city: 'Verified BHIM UPI',
        suggestedAmount: Number.isFinite(am) && am > 0 ? am : 150,
        verified: true,
      };
    } catch {
      // Fallback below
    }
  }
  return {
    id: `qr-${Date.now()}`,
    name: trimmed.includes('@') ? trimmed.split('@')[0].toUpperCase() : 'Scanned QR Merchant',
    upiId: trimmed.includes('@') ? trimmed : 'qrpay@trustpay',
    category: 'Live Scanned QR',
    city: trimmed.slice(0, 36),
    suggestedAmount: 150,
    verified: true,
  };
}

export function ScanPayView({
  accounts,
  onInitiateUpiPayment,
  onShowMyQr,
}: ScanPayViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<string>('Requesting camera permission...');
  const [torchOn, setTorchOn] = useState(false);
  const [scannedMerchant, setScannedMerchant] = useState<SampleMerchant | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [amountInput, setAmountInput] = useState('140');
  const [noteInput, setNoteInput] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? 'acc-hdfc'
  );
  const [formError, setFormError] = useState<string | null>(null);

  const handleSelectMerchant = useCallback((merchant: SampleMerchant) => {
    trustAudio.playScanBeep();
    setScannedMerchant(merchant);
    setAmountInput(String(merchant.suggestedAmount));
    setNoteInput('');
    setFormError(null);
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(
    async (preferredFacing: 'environment' | 'user') => {
      stopCamera();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraActive(false);
        setCameraStatus('Camera API unavailable here — tap a store QR below or upload QR');
        return;
      }

      setCameraStatus('Requesting camera access...');
      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: preferredFacing } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraActive(true);
        setCameraStatus('Camera active — point at any UPI QR code inside the frame');
      } catch (err) {
        setCameraActive(false);
        const msg = err instanceof Error ? err.message : '';
        setCameraStatus(
          msg.toLowerCase().includes('denied') || msg.toLowerCase().includes('permission')
            ? 'Camera permission blocked — allow camera access in browser site settings and tap Allow Camera'
            : 'Camera not detected — tap Allow Camera to retry or tap a store QR below'
        );
      }
    },
    [stopCamera]
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [facingMode, startCamera, stopCamera]);

  // Attach video stream & run live BarcodeDetector QR scanning when cameraActive
  useEffect(() => {
    if (!cameraActive || !videoRef.current) return;
    const videoEl = videoRef.current;
    if (streamRef.current && videoEl.srcObject !== streamRef.current) {
      videoEl.srcObject = streamRef.current;
      void videoEl.play().catch(() => undefined);
    }

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (!BarcodeDetectorCtor) return;

    const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
    const intervalId = window.setInterval(async () => {
      if (!videoEl || videoEl.readyState < 2) return;
      try {
        const codes = await detector.detect(videoEl);
        const hit = codes.find((c) => Boolean(c.rawValue));
        if (hit?.rawValue) {
          handleSelectMerchant(parseScannedQrPayload(hit.rawValue));
        }
      } catch {
        // Ignore single-frame decode errors
      }
    }, 450);

    return () => window.clearInterval(intervalId);
  }, [cameraActive, handleSelectMerchant]);

  const handleToggleTorch = async () => {
    const next = !torchOn;
    setTorchOn(next);
    const track = streamRef.current?.getVideoTracks()[0];
    if (track && 'applyConstraints' in track) {
      try {
        await track.applyConstraints({
          advanced: [{ torch: next } as MediaTrackConstraintSet],
        });
      } catch {
        // Hardware torch not supported on desktop webcams; visual brightness still toggles
      }
    }
  };

  const handleUploadQrImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (BarcodeDetectorCtor) {
      try {
        const bmp = await createImageBitmap(file);
        const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
        const codes = await detector.detect(bmp);
        bmp.close();
        if (codes[0]?.rawValue) {
          handleSelectMerchant(parseScannedQrPayload(codes[0].rawValue));
          e.target.value = '';
          return;
        }
      } catch {
        // Fallback to demo merchant match
      }
    }

    const lower = file.name.toLowerCase();
    const matched =
      SAMPLE_MERCHANTS.find((m) => lower.includes(m.name.split(' ')[0].toLowerCase())) ??
      SAMPLE_MERCHANTS[1];
    handleSelectMerchant(matched);
    e.target.value = '';
  };

  const handleManualResolve = () => {
    const clean = manualInput.trim();
    if (!clean) return;
    const isPhone = /^\d{10}$/.test(clean);
    if (!isPhone && !clean.includes('@')) {
      setFormError('Enter a valid 10-digit mobile number or UPI ID (e.g. store@trustpay)');
      return;
    }
    handleSelectMerchant({
      id: 'manual',
      name: isPhone ? `+91 ${clean}` : clean.split('@')[0].toUpperCase(),
      upiId: isPhone ? `${clean}@trustpay` : clean.toLowerCase(),
      category: isPhone ? 'Mobile UPI Transfer' : 'Direct UPI Handle',
      city: 'Verified BHIM UPI',
      suggestedAmount: 250,
      verified: true,
    });
  };

  const handlePaySubmit = () => {
    if (!scannedMerchant) return;
    const amt = Number(amountInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFormError('Enter an amount greater than ₹0');
      return;
    }
    if (amt > 100000) {
      setFormError('Single UPI limit is ₹1,00,000');
      return;
    }
    setFormError(null);
    onInitiateUpiPayment({
      title: scannedMerchant.name,
      subtitle: 'QR Scan Payment',
      recipientUpi: scannedMerchant.upiId,
      amount: amt,
      accountId: selectedAccountId,
      note: noteInput.trim() || undefined,
      category: 'scan',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: PhonePe Purple QR Scanner Frame */}
      <section className="lg:col-span-7 bg-[#1A0E2E] text-white rounded-3xl overflow-hidden shadow-lg border border-purple-900/40">
        <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-purple-300" />
            <div>
              <h2 className="text-base font-bold">Scan any UPI QR</h2>
              <p className="text-xs text-purple-200/80">
                Works with TrustPay, PhonePe, Google Pay &amp; BHIM QR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onShowMyQr}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
          >
            Show My QR
          </button>
        </div>

        {/* Scanner Viewport */}
        <div className="relative h-72 sm:h-80 bg-slate-950 flex items-center justify-center overflow-hidden">
          {cameraActive ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transition-all ${
                torchOn ? 'brightness-125' : 'brightness-90'
              }`}
            />
          ) : (
            <img
              src={TRUSTPAY_QR_BANNER}
              alt="Customer scanning UPI QR standee"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover opacity-55 transition-all ${
                torchOn ? 'brightness-125' : ''
              }`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A0E2E] via-transparent to-[#1A0E2E]/70" />

          {/* Reticle Frame */}
          <div className="relative z-10 w-56 h-56 rounded-2xl border-2 border-white/25 bg-black/20 backdrop-blur-[1px] overflow-hidden">
            {/* Purple PhonePe Corner Brackets */}
            <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#A855F7] rounded-tl-xl" />
            <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#A855F7] rounded-tr-xl" />
            <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#A855F7] rounded-bl-xl" />
            <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#A855F7] rounded-br-xl" />

            {/* Laser Scan Beam */}
            <div className="animate-scan-sweep mx-3 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_12px_#34D399]" />

            <div className="absolute inset-x-0 bottom-3 text-center">
              <span className="text-[11px] font-medium text-purple-100 bg-black/55 px-2.5 py-1 rounded-md">
                {cameraActive ? 'Camera Live' : 'Ready to Scan'}
              </span>
            </div>
          </div>

          {/* Scanner Action Bar */}
          <div className="absolute bottom-4 inset-x-4 z-20 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={handleToggleTorch}
              className={`h-11 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors ${
                torchOn
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              }`}
            >
              <Flashlight className="w-4 h-4" />
              <span>{torchOn ? 'Torch On' : 'Flashlight'}</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadQrImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-11 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
              <span>Upload QR from Gallery</span>
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#241340] text-xs text-purple-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-purple-300 shrink-0" />
            <span className="truncate">{cameraStatus}</span>
          </div>
          {cameraActive ? (
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Flip Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void startCamera(facingMode)}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Allow Camera</span>
            </button>
          )}
        </div>

        {/* Manual Phone / UPI Search Bar */}
        <div className="p-5 bg-white text-slate-900 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleManualResolve()}
                placeholder="Enter Mobile Number or UPI ID (e.g. cafe@trustpay)"
                className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-[#5F259F] focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={handleManualResolve}
              className="h-11 px-5 rounded-xl bg-[#5F259F] hover:bg-[#451878] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Verify &amp; Pay
            </button>
          </div>

          {/* Instant Tap Merchant Standees */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Tap Nearby Store QR to Scan Instantly
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SAMPLE_MERCHANTS.map((m) => {
                const isSelected = scannedMerchant?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMerchant(m)}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                      isSelected
                        ? 'border-[#5F259F] bg-[#F3ECFA]'
                        : 'border-slate-200 bg-white hover:border-[#5F259F]/50'
                    }`}
                  >
                    <div className="shrink-0">
                      <QrMatrixSvg value={`upi://pay?pa=${m.upiId}&pn=${m.name}`} size={52} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{m.name}</p>
                      <p className="text-xs text-slate-500 truncate">{m.category}</p>
                      <p className="text-[11px] font-mono text-[#5F259F] mt-0.5 truncate">
                        {m.upiId}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Right 5 Cols: Active Merchant Payment Checkout */}
      <aside className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {scannedMerchant ? (
          <div>
            <div className="px-5 py-4 bg-[#5F259F] text-white flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-base truncate">{scannedMerchant.name}</h3>
                    {scannedMerchant.verified && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-mono text-purple-200 truncate">
                    {scannedMerchant.upiId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScannedMerchant(null)}
                className="text-xs text-purple-200 hover:text-white underline shrink-0"
              >
                Change
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Enter Amount (INR)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-extrabold text-slate-800">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full h-14 pl-10 pr-4 rounded-2xl border-2 border-slate-200 focus:border-[#5F259F] text-2xl font-extrabold font-mono text-slate-900 tabular-nums focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {[50, 100, 250, 500, 1000].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setAmountInput(String(chip))}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-[#F3ECFA] text-xs font-bold font-mono text-slate-700 hover:text-[#5F259F] transition-colors"
                    >
                      +{formatINR(chip)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Add a Note (Optional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="e.g. Morning coffee, Groceries"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#5F259F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Pay Using Bank / Wallet
                </label>
                <div className="space-y-2">
                  {accounts.map((acc) => {
                    const active = acc.id === selectedAccountId;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedAccountId(acc.id)}
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          active
                            ? 'border-[#5F259F] bg-[#F3ECFA]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {acc.bankName} · {acc.maskedNumber}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">{acc.upiId}</p>
                        </div>
                        <span className="text-xs font-bold font-mono text-slate-700 tabular-nums">
                          {formatINR(acc.balance)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && <p className="text-xs font-semibold text-rose-600">{formError}</p>}

              <button
                type="button"
                onClick={handlePaySubmit}
                className="w-full h-13 rounded-2xl bg-[#5F259F] hover:bg-[#451878] text-white font-bold text-sm uppercase tracking-wide flex items-center justify-center gap-2 shadow-md transition-colors"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Proceed to Pay {amountInput ? formatINR(Number(amountInput) || 0) : ''}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-7 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#F3ECFA] text-[#5F259F] mx-auto flex items-center justify-center">
              <QrCode className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900">No QR Scanned Yet</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Point your camera at any UPI QR standee, upload a QR screenshot, or tap a nearby
                store card on the left to test instant Scan &amp; Pay.
              </p>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-emerald-700 font-semibold">
              <Sparkles className="w-4 h-4" />
              <span>Earn an assured Scratch Card cashback on QR payments</span>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
