'use client';

import React, { useState, useEffect } from 'react';
import { Brain, CheckCircle2, AlertCircle, Plus, Phone, DollarSign, FileText, User } from 'lucide-react';
import { Customer } from '../../../shared/types';

interface VoiceCorrectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawTranscript: string;
  initialCustomerName: string;
  initialType: 'DEBIT' | 'CREDIT';
  initialAmount: number;
  initialPhone?: string;
  initialDescription?: string;
  customers: Customer[];
  onSaveCorrection: (correction: {
    customerName: string;
    phone?: string;
    type: 'DEBIT' | 'CREDIT';
    amount: number;
    description: string;
    teachModel: boolean;
  }) => void;
}

export default function VoiceCorrectionModal({
  isOpen,
  onClose,
  rawTranscript,
  initialCustomerName,
  initialType,
  initialAmount,
  initialPhone = '',
  initialDescription = '',
  customers,
  onSaveCorrection,
}: VoiceCorrectionModalProps) {
  const [customerMode, setCustomerMode] = useState<'select' | 'new'>('select');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customCustomerName, setCustomCustomerName] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [txType, setTxType] = useState<'DEBIT' | 'CREDIT'>('DEBIT');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [teachModel, setTeachModel] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setTxType(initialType);
      setAmount(initialAmount > 0 ? initialAmount.toString() : '');
      setDescription(initialDescription || '');
      setTeachModel(true);
      setErrorMsg('');

      // Find if initial customer exists
      const match = customers.find(c => c.name.toLowerCase() === initialCustomerName.toLowerCase());
      if (match) {
        setSelectedCustomerId(match.customer_id);
        setCustomerMode('select');
        setCustomCustomerName('');
        setPhone(match.phone || initialPhone || '');
      } else {
        setCustomerMode('new');
        setCustomCustomerName(initialCustomerName || '');
        setSelectedCustomerId('');
        setPhone(initialPhone || '');
      }
    }
  }, [isOpen, initialCustomerName, initialType, initialAmount, initialPhone, initialDescription, customers]);

  if (!isOpen) return null;

  const handleSelectCustomerChange = (cid: string) => {
    setSelectedCustomerId(cid);
    const found = customers.find(c => c.customer_id === cid);
    if (found && found.phone) {
      setPhone(found.phone);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    let finalName = '';
    if (customerMode === 'select') {
      const found = customers.find(c => c.customer_id === selectedCustomerId);
      if (!found) {
        setErrorMsg('कृपया लिस्ट से ग्राहक चुनें या नया ग्राहक नाम दर्ज करें।');
        return;
      }
      finalName = found.name;
    } else {
      finalName = customCustomerName.trim();
      if (!finalName) {
        setErrorMsg('कृपया सही ग्राहक नाम दर्ज करें।');
        return;
      }
    }

    const amtNum = parseFloat(amount);
    if (isNaN(amtNum) || amtNum <= 0) {
      setErrorMsg('कृपया 0 से अधिक वैध रकम दर्ज करें।');
      return;
    }

    onSaveCorrection({
      customerName: finalName,
      phone: phone.trim(),
      type: txType,
      amount: amtNum,
      description: description.trim() || (txType === 'DEBIT' ? 'उधार दिया' : 'जमा प्राप्त हुआ'),
      teachModel
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-purple-200 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-purple-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 shadow-xs">
              <Brain className="w-6 h-6 text-purple-700" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-slate-900 text-base">
                  गलती सुधारें व AI मॉडल को सिखाएं
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                  Adaptive ML
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                AI की गलती को ठीक करें — मॉडल तुरंत सीखेगा और दोबारा वही गलती नहीं दोहराएगा
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold text-xs transition"
          >
            ✕
          </button>
        </div>

        {/* Spoken Transcript Card */}
        {rawTranscript && (
          <div className="p-3 bg-slate-900 text-white rounded-2xl text-xs space-y-1">
            <div className="text-[10px] uppercase tracking-wider text-rose-400 font-bold flex items-center gap-1.5">
              <span>🎙️ माइक द्वारा सुना गया वाक्य (Raw Speech):</span>
            </div>
            <p className="font-mono text-slate-200 text-sm font-semibold">&quot;{rawTranscript}&quot;</p>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Selection / New Customer */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-purple-600" />
                <span>सही ग्राहक (Correct Customer Name)</span>
              </label>
              <div className="inline-flex text-[11px] font-bold bg-slate-100 p-0.5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setCustomerMode('select')}
                  className={`px-2 py-0.5 rounded ${customerMode === 'select' ? 'bg-white shadow-xs text-purple-700 font-black' : 'text-slate-500'}`}
                >
                  मौजूदा ग्राहक
                </button>
                <button
                  type="button"
                  onClick={() => setCustomerMode('new')}
                  className={`px-2 py-0.5 rounded ${customerMode === 'new' ? 'bg-white shadow-xs text-purple-700 font-black' : 'text-slate-500'}`}
                >
                  + नया ग्राहक
                </button>
              </div>
            </div>

            {customerMode === 'select' ? (
              <select
                value={selectedCustomerId}
                onChange={e => handleSelectCustomerChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 bg-white font-bold text-slate-900 outline-none focus:border-purple-600"
              >
                <option value="" disabled>-- ग्राहक चुनें (Select Customer) --</option>
                {customers.map(c => (
                  <option key={c.customer_id} value={c.customer_id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''} - ₹{c.current_balance} बाकी
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                placeholder="उदा. दुर्वा जी, अमित सिंघानिया, रमेश"
                value={customCustomerName}
                onChange={e => setCustomCustomerName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 font-bold text-slate-900 outline-none focus:border-purple-600"
              />
            )}
          </div>

          {/* Phone Number */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>मोबाइल नंबर (WhatsApp Phone Number, optional)</span>
            </label>
            <input
              type="tel"
              placeholder="उदा. 9820012345"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono outline-none focus:border-purple-600"
            />
          </div>

          {/* Transaction Type & Amount Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Type */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800">
                लेनदेन प्रकार (Transaction Type)
              </label>
              <div className="flex rounded-xl overflow-hidden border border-slate-300">
                <button
                  type="button"
                  onClick={() => setTxType('DEBIT')}
                  className={`flex-1 py-2 text-xs font-black transition ${
                    txType === 'DEBIT' ? 'bg-rose-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  उधार लिया (-) Diye
                </button>
                <button
                  type="button"
                  onClick={() => setTxType('CREDIT')}
                  className={`flex-1 py-2 text-xs font-black transition ${
                    txType === 'CREDIT' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  पैसे दिए (+) Paye
                </button>
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
                <span>रकम (Amount ₹)</span>
              </label>
              <input
                type="number"
                placeholder="उदा. 200"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 font-mono font-black text-sm outline-none focus:border-purple-600"
                required
              />
            </div>
          </div>

          {/* Description / Items */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-indigo-600" />
              <span>विवरण या सामान (Description / Items)</span>
            </label>
            <input
              type="text"
              placeholder="उदा. 5kg आटा, 2 पैकेट तेल, नकद जमा"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
            />
          </div>

          {/* AI Active Learning Checkbox */}
          <div className="p-3.5 bg-purple-50 rounded-2xl border border-purple-200 space-y-1.5">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={teachModel}
                onChange={e => setTeachModel(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 mt-0.5 accent-purple-600"
              />
              <div>
                <span className="text-xs font-black text-purple-900 block">
                  🧠 इस सुधार को AI मॉडल की मेमोरी में सिखाएं (Train AI Model)
                </span>
                <span className="text-[11px] text-purple-700 leading-snug block">
                  मॉडल इसे याद रखेगा ताकि अगली बार जब आप यह नाम या वाक्य बोलें, तो वह अपने आप सही ग्राहक और रकम चुनेगा।
                </span>
              </div>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-300 transition"
            >
              रद्द करें (Cancel)
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-black rounded-xl shadow-md flex items-center justify-center gap-2 transition active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>सेव करें व AI को सिखाएं</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
