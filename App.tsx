
import React, { useState, useEffect } from 'react';
import AudioRecorder from './components/AudioRecorder';
import ExpenseList from './components/ExpenseList';
import Dashboard from './components/Dashboard';
import SettingsModal from './components/SettingsModal';
import { Expense, Category, Payer } from './types';
import { extractExpenseFromAudio } from './services/geminiService';
import { syncToSheets, fetchFromSheets, deleteFromSheets } from './services/storageService';

const App: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [pendingExpense, setPendingExpense] = useState<Partial<Expense> | null>(null);
  const [sheetUrl, setSheetUrl] = useState<string>(localStorage.getItem('sheet_url') || '');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');

  useEffect(() => {
    const init = async () => {
      const saved = localStorage.getItem('expenses');
      if (saved) setExpenses(JSON.parse(saved));

      if (sheetUrl) {
        setSyncStatus('syncing');
        try {
          const remoteExpenses = await fetchFromSheets(sheetUrl);
          if (remoteExpenses.length > 0) {
            setExpenses(remoteExpenses);
            localStorage.setItem('expenses', JSON.stringify(remoteExpenses));
          }
          setSyncStatus('idle');
        } catch (e) {
          setSyncStatus('error');
        }
      }
    };
    init();
  }, [sheetUrl]);

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  const handleRecordingComplete = async (base64Audio: string) => {
    setIsProcessing(true);
    try {
      const extracted = await extractExpenseFromAudio(base64Audio);
      setPendingExpense({
        ...extracted,
        id: crypto.randomUUID(),
        date: new Date().toISOString()
      });
      setShowConfirmModal(true);
      // Feedback aptico se supportato
      if ('vibrate' in navigator) navigator.vibrate(50);
    } catch (error) {
      console.error("Extraction error:", error);
      alert("Errore nell'analisi. Parla chiaramente indicando importo, categoria e chi paga.");
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmExpense = async () => {
    if (pendingExpense) {
      const newExpense = pendingExpense as Expense;
      const updatedExpenses = [...expenses, newExpense];
      setExpenses(updatedExpenses);
      
      if (sheetUrl) {
        setSyncStatus('syncing');
        await syncToSheets(sheetUrl, newExpense);
        setSyncStatus('idle');
      }

      setPendingExpense(null);
      setShowConfirmModal(false);
    }
  };

  const deleteExpense = async (id: string) => {
    if (confirm("Eliminare questa spesa?")) {
      setExpenses(prev => prev.filter(e => e.id !== id));
      if (sheetUrl) {
        setSyncStatus('syncing');
        await deleteFromSheets(sheetUrl, id);
        setSyncStatus('idle');
      }
    }
  };

  const handleSaveSettings = (url: string) => {
    setSheetUrl(url);
    localStorage.setItem('sheet_url', url);
    setShowSettings(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-indigo-200 shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-lg font-bold text-gray-900 tracking-tight">ExpenseVoice</h1>
          </div>
          
          <div className="flex items-center gap-2">
            {syncStatus === 'syncing' && (
               <div className="w-2 h-2 bg-indigo-500 rounded-full animate-ping"></div>
            )}
            <button 
              onClick={() => setShowSettings(true)}
              className="p-2.5 hover:bg-gray-100 rounded-full text-gray-500 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        <Dashboard expenses={expenses} />
        <div className="mt-8">
          <ExpenseList expenses={expenses} onDelete={deleteExpense} />
        </div>
      </main>

      {/* Floating Record Button for Mobile Feeling */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 w-full max-w-xs px-4 z-40">
        <AudioRecorder 
          onRecordingComplete={handleRecordingComplete} 
          isProcessing={isProcessing} 
        />
      </div>

      {showSettings && (
        <SettingsModal 
          currentUrl={sheetUrl} 
          onSave={handleSaveSettings} 
          onClose={() => setShowSettings(false)} 
        />
      )}

      {showConfirmModal && pendingExpense && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black bg-opacity-60 backdrop-blur-sm">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="bg-indigo-600 px-6 py-5 text-white">
              <h3 className="text-xl font-bold">Conferma Spesa</h3>
              <p className="text-indigo-100 text-sm">Dati estratti dal tuo vocale:</p>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-sm text-gray-500 font-medium">Cosa</span>
                <span className="text-gray-900 font-bold">{pendingExpense.description}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-sm text-gray-500 font-medium">Categoria</span>
                <span className="text-gray-900 font-bold capitalize">{pendingExpense.category}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-sm text-gray-500 font-medium">Chi paga</span>
                <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${pendingExpense.payer === 'Kimon' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'}`}>
                  {pendingExpense.payer}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-gray-500 font-medium">Quanto</span>
                <span className="text-3xl font-black text-indigo-600">€{pendingExpense.amount?.toFixed(2)}</span>
              </div>
              
              <div className="flex gap-3 pt-2">
                <button 
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 py-4 text-gray-500 font-bold hover:bg-gray-50 rounded-2xl transition-colors"
                >
                  Annulla
                </button>
                <button 
                  onClick={confirmExpense}
                  className="flex-2 py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  Conferma e Salva
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
