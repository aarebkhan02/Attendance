import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import api from '../../api/client';
import { ScanLine, CheckCircle2, AlertTriangle, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';

export const StudentScannerPage = () => {
  const [manualToken, setManualToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [scannerActive, setScannerActive] = useState(false);
  const scannerRef = useRef(null);

  useEffect(() => {
    let scanner = null;
    if (scannerActive) {
      try {
        const boxSize = Math.min(240, Math.max(160, window.innerWidth - 110));
        scanner = new Html5QrcodeScanner(
          'qr-reader',
          {
            fps: 10,
            qrbox: { width: boxSize, height: boxSize }
          },
          false
        );

        scanner.render(
          (decodedText) => {
            scanner.clear();
            setScannerActive(false);
            submitToken(decodedText);
          },
          () => {}
        );
        scannerRef.current = scanner;
      } catch (err) {
        console.error('QR Scanner init error:', err);
      }
    }

    return () => {
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (e) {
          // ignore
        }
      }
    };
  }, [scannerActive]);

  const submitToken = async (tokenString) => {
    const cleanToken = tokenString.trim();
    if (!cleanToken) return;

    setSubmitting(true);
    setError('');
    setResult(null);

    try {
      const res = await api.post('/api/qr/verify', { token: cleanToken });
      if (res.data?.success) {
        setResult(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed. QR token may have expired or is invalid.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    submitToken(manualToken);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Classroom QR Check-In</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Scan the dynamic code shown by your faculty to confirm attendance.
        </p>
      </div>

      {/* Success Banner */}
      {result && (
        <div className="p-4 sm:p-5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 shadow-card">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-base text-emerald-900">Attendance Recorded!</h2>
              <p className="text-xs text-emerald-800 mt-1">{result.message}</p>
              <div className="mt-3 p-3.5 bg-white/90 rounded-xl border border-emerald-200/80 text-xs space-y-1">
                <p><strong>Course:</strong> {result.data?.subjectCode} - {result.data?.subjectName}</p>
                <p><strong>Status:</strong> <span className="font-bold text-emerald-700">PRESENT (Provisional)</span></p>
                <p><strong>Check-in Time:</strong> {new Date(result.data?.markedAt).toLocaleTimeString()}</p>
              </div>
              <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <Link
                  to="/student"
                  className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs sm:text-sm"
                >
                  Return to Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setManualToken('');
                  }}
                  className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 bg-white border border-emerald-300 text-emerald-800 font-bold rounded-xl text-xs sm:text-sm cursor-pointer"
                >
                  Scan Another Code
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div role="alert" className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-xs">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-rose-900">Attendance Rejected</p>
            <p className="mt-0.5 leading-relaxed">{error}</p>
          </div>
        </div>
      )}

      {/* Camera Scanner Box */}
      <div className="ui-card p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Camera className="w-4 h-4 text-blue-600" />
          <span>Camera Scanner</span>
        </h2>

        {!scannerActive ? (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <ScanLine className="w-12 h-12 text-slate-400 mx-auto mb-2" />
            <p className="text-xs sm:text-sm text-slate-600 font-medium">Ready to scan classroom QR code</p>
            <button
              type="button"
              onClick={() => setScannerActive(true)}
              className="ui-btn-primary mt-3"
            >
              Start Camera
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div id="qr-reader" className="rounded-xl overflow-hidden border border-slate-200 w-full" />
            <button
              type="button"
              onClick={() => setScannerActive(false)}
              className="ui-btn-secondary w-full"
            >
              Stop Camera
            </button>
          </div>
        )}
      </div>

      {/* Manual Token Verification */}
      <div className="ui-card p-5 sm:p-6">
        <h2 className="text-sm font-bold text-slate-900 mb-1">Manual Token Entry</h2>
        <p className="text-xs text-slate-500 mb-3">
          Paste the QR token directly if camera access is restricted in your browser.
        </p>

        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div>
            <input
              type="text"
              aria-label="QR verification token"
              required
              placeholder="Paste QR token here..."
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              className="ui-input font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ui-btn-primary w-full min-h-[44px]"
          >
            {submitting ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>Verify & Check In</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
