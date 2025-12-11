import React, { useState, useEffect } from 'react';
import { Key, AlertCircle } from 'lucide-react';

interface ApiKeyGuardProps {
  children: React.ReactNode;
}

const ApiKeyGuard: React.FC<ApiKeyGuardProps> = ({ children }) => {
  const [hasKey, setHasKey] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const checkKey = async () => {
    try {
      // 1. Production/Deployment Check:
      // If the API_KEY is injected via build-time or runtime environment variables (standard for Google Cloud/Vercel),
      // we use it directly and bypass the "Select Key" UI which is specific to the IDX/Dev environment.
      if (process.env.API_KEY && process.env.API_KEY.length > 0 && process.env.API_KEY !== 'undefined') {
        setHasKey(true);
        setLoading(false);
        return;
      }

      // 2. Development/IDX Check:
      // If no env var is found, we check for the window.aistudio helper (Project IDX specific).
      const aiStudio = (window as any).aistudio;
      if (aiStudio) {
        const selected = await aiStudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        // 3. Fallback:
        // If neither Env Var nor aiStudio is present, we cannot proceed.
        // In a real deployed app, this means the developer forgot to set the API_KEY env var.
        console.warn("No API_KEY found in process.env and window.aistudio is not available.");
        setHasKey(false);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to verify API key status.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    setError(null);
    try {
      const aiStudio = (window as any).aistudio;
      if (aiStudio) {
        await aiStudio.openSelectKey();
        // Assume success as per instructions (Race condition mitigation)
        setHasKey(true);
      } else {
        setError("API Key selection is only available in the Project IDX environment. For deployment, please set the API_KEY environment variable.");
      }
    } catch (err: any) {
      if (err.message && err.message.includes("Requested entity was not found")) {
         setHasKey(false);
         setError("Key selection failed or expired. Please try again.");
      } else {
        setError("An error occurred while selecting the key.");
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-200">
        <div className="animate-pulse">Checking access...</div>
      </div>
    );
  }

  if (!hasKey) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 p-4">
        <div className="max-w-md w-full bg-slate-800 border border-slate-700 rounded-xl p-8 shadow-2xl text-center">
          <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Key className="w-8 h-8 text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Access Required</h1>
          <p className="text-slate-400 mb-8">
            To generate high-fidelity training data using Gemini 3 Pro, a valid API key is required.
          </p>
          
          <button
            onClick={handleSelectKey}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            Select API Key (Dev Mode)
          </button>

          {error && (
            <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-400 text-sm text-left">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6 text-xs text-slate-500 border-t border-slate-700/50 pt-4">
            <strong>Deploying?</strong> Set the <code>API_KEY</code> environment variable in your cloud provider settings to bypass this screen.
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ApiKeyGuard;