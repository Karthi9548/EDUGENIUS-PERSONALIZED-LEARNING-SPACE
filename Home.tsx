import React, { useState, useRef } from 'react';
import { GlassCard } from '../components/common/GlassCard';
import { Upload, BookOpen, BrainCircuit, Zap, ChevronRight, FileText, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { Difficulty } from '../types';
import * as pdfjs from 'pdfjs-dist';
import * as mammoth from 'mammoth';

// Use the standard Vite approach for loading the worker
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface HomeProps {
  onStart: (mode: 'upload' | 'topic', source: string, difficulty: Difficulty) => void;
  isLoading: boolean;
}

export const Home: React.FC<HomeProps> = ({ onStart, isLoading }) => {
  const [mode, setMode] = useState<'upload' | 'topic'>('topic');
  const [subject, setSubject] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [fileName, setFileName] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const extractTextFromPDF = async (arrayBuffer: ArrayBuffer): Promise<string> => {
    // Timeout for PDF parsing to prevent silent hangs
    const timeoutPromise = new Promise<never>((_, reject) => 
      setTimeout(() => reject(new Error("Document parsing timed out. The file might be too complex.")), 15000)
    );

    const parsePromise = (async () => {
      try {
        // Ensure we use Uint8Array for better cross-environment stability
        const uint8Array = new Uint8Array(arrayBuffer);
        
        // Basic check for PDF magic number (%PDF-)
        const header = new TextDecoder().decode(uint8Array.slice(0, 5));
        if (header !== '%PDF-') {
          throw new Error("This file does not appear to be a valid PDF (invalid header). If it's a Word doc, please rename it to .docx.");
        }

        const loadingTask = pdfjs.getDocument({ 
          data: uint8Array,
          useSystemFonts: true,
          disableFontFace: true,
        });
        const pdf = await loadingTask.promise;
        let fullText = "";
        
        const pagesToScan = Math.min(pdf.numPages, 10);
        
        for (let i = 1; i <= pagesToScan; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => item.str || "")
            .join(" ");
          fullText += pageText + "\n";
          
          if (fullText.length > 50000) break;
        }
        return fullText.trim();
      } catch (err: any) {
        console.error("PDF.js error details:", err);
        throw err;
      }
    })();

    return Promise.race([parsePromise, timeoutPromise]);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setExtracting(true);
    setError(null);
    setFileContent('');

    const extension = file.name.split('.').pop()?.toLowerCase();

    try {
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // Auto-detect by magic numbers
      const isPDF = uint8Array[0] === 0x25 && uint8Array[1] === 0x50 && uint8Array[2] === 0x44 && uint8Array[3] === 0x46; // %PDF
      const isZip = uint8Array[0] === 0x50 && uint8Array[1] === 0x4B && uint8Array[2] === 0x03 && uint8Array[3] === 0x04; // PK.. (ZIP/DOCX)

      if (isPDF) {
        const text = await extractTextFromPDF(arrayBuffer);
        if (text.length < 20) { // Reduced threshold
          throw new Error("The PDF seems to be empty or contains only images (scanned document).");
        }
        setFileContent(text);
      } else if (isZip || extension === 'docx') {
        const result = await mammoth.extractRawText({ arrayBuffer });
        const text = result.value;
        if (text.trim().length < 20) { // Reduced threshold
          throw new Error("The Word document does not contain enough extractable text.");
        }
        setFileContent(text.slice(0, 30000));
      } else if (extension === 'txt' || file.type === 'text/plain') {
        const text = new TextDecoder().decode(uint8Array);
        if (text.trim().length < 10) {
          throw new Error("The text file is too short.");
        }
        setFileContent(text.slice(0, 30000));
      } else if (extension === 'doc') {
        throw new Error("Old Word (.doc) files are not supported. Please save as .docx or .pdf first.");
      } else {
        throw new Error(`The file format is not recognized. Please use a standard PDF, DOCX, or TXT file.`);
      }
    } catch (err: any) {
      console.error("Upload error debugging:", err);
      // Give a more descriptive error if it failed after detection
      setError(err.message || "Failed to process the document. Please ensure it's a valid PDF or DOCX.");
      setFileName(null);
      setFileContent('');
    } finally {
      setExtracting(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleStart = () => {
    if (mode === 'topic') {
      if (!subject.trim()) return;
      onStart('topic', subject.trim(), difficulty);
    } else {
      if (!fileContent.trim()) return;
      onStart('upload', fileContent.trim(), difficulty);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleModeChange = (newMode: 'upload' | 'topic') => {
    setMode(newMode);
    if (newMode === 'upload' && !fileName) {
      // Direct trigger on click often gets blocked by pop-up blockers if async, 
      // but here it's a direct user interaction.
      triggerUpload();
    }
  };

  return (
    <div className="max-w-4xl mx-auto pt-32 px-4 pb-20">
      <div className="text-center mb-12 space-y-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full font-bold text-sm"
        >
          <BrainCircuit className="w-4 h-4" />
          AI Learning Ecosystem
        </motion.div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 leading-tight">
          Master Any Skill with <br/>
          <span className="text-emerald-600">
            Personalized AI Tutoring
          </span>
        </h1>
        <p className="text-slate-500 text-lg max-w-2xl mx-auto">
          Upload documents or pick a topic. Our AI generates adaptive challenges tailored to your mastery levels.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Side: Mode Selection */}
        <div className="space-y-6">
          <GlassCard 
            className={cn(
              "cursor-pointer transition-all duration-300 group",
              mode === 'topic' ? "bg-white/80 border-emerald-200" : "opacity-70 hover:opacity-100"
            )}
            onClick={() => handleModeChange('topic')}
          >
            <div className="flex gap-4">
              <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Select a Topic</h3>
                <p className="text-slate-500 text-sm">Choose any subject and let AI build a quiz.</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard 
            className={cn(
              "cursor-pointer transition-all duration-300 group",
              mode === 'upload' ? "bg-white/80 border-emerald-200" : "opacity-70 hover:opacity-100"
            )}
            onClick={() => handleModeChange('upload')}
          >
            <div className="flex gap-4">
              <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Upload Document</h3>
                <p className="text-slate-500 text-sm">Generate questions directly from your PDFs/DOCs.</p>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Right Side: Inputs */}
        <GlassCard className="flex flex-col justify-between">
          <div className="space-y-6">
            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2 uppercase tracking-wider">
                {mode === 'topic' ? 'Enter Subject' : 'Select Resource'}
              </label>
              {mode === 'topic' ? (
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Quantum Physics, Spanish Grammar..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-slate-800"
                />
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      onChange={handleFileChange}
                      accept=".pdf,.txt,.docx"
                    />
                    <div
                      onClick={triggerUpload}
                      className={cn(
                        "w-full flex items-center justify-center gap-3 px-4 py-8 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:bg-slate-50 transition-colors group",
                        extracting && "opacity-50 cursor-wait",
                        error && "border-rose-200 bg-rose-50/30"
                      )}
                    >
                      {extracting ? (
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                          <span className="text-emerald-600 font-bold text-sm">Parsing content...</span>
                        </div>
                      ) : fileName ? (
                        <div className="flex items-center gap-2 text-emerald-600 font-bold">
                          <FileText className="w-5 h-5" />
                          <span className="truncate max-w-[200px]">{fileName}</span>
                        </div>
                      ) : (
                        <>
                          <Upload className="w-6 h-6 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                          <span className="text-slate-500 font-medium tracking-tight">Click to upload document</span>
                        </>
                      )}
                    </div>
                  </div>
                  {error && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-rose-600 text-xs font-bold px-2 bg-rose-50 p-2 rounded-lg border border-rose-100">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span className="flex-1">{error}</span>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setError(null);
                            setFileName(null);
                            setFileContent('');
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }}
                          className="px-2 py-1 bg-rose-600 text-white rounded-md hover:bg-rose-700 transition-colors whitespace-nowrap"
                        >
                          Reset
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 px-2 italic">
                        Tip: If PDF parsing fails consistently, try saving the file as a .txt and uploading it.
                      </p>
                    </div>
                  )}
                  {fileContent && !extracting && !error && (
                    <div className="flex items-center justify-between px-2 py-2 bg-emerald-50 rounded-lg border border-emerald-100">
                      <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                        Ready: {Math.round(fileContent.length / 1024)} KB Extracted
                      </div>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setFileContent('');
                          setFileName(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-[10px] font-bold text-emerald-700 hover:underline"
                      >
                        Change File
                      </button>
                    </div>
                  )}
                  <p className="text-[10px] text-slate-400 mt-2 italic px-1">
                    * Documents are analyzed locally in your browser for quiz generation and are never stored on our servers.
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2 uppercase tracking-wider">Challenge Intensity</label>
              <div className="flex gap-2">
                {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDifficulty(d)}
                    className={cn(
                      "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
                      difficulty === d 
                        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-100" 
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={handleStart}
            disabled={isLoading || extracting || (mode === 'topic' ? !subject.trim() : !fileContent.trim())}
            className="w-full mt-8 btn-primary flex items-center justify-center gap-2 h-14"
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Zap className="w-5 h-5 fill-amber-300 text-amber-300" />
                Forge Quiz with AI
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </button>
        </GlassCard>
      </div>

      {/* Benefits Section */}
      <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { title: "Adaptive Logic", desc: "Difficulty adjusts based on your mistakes and confidence." },
          { title: "Smart Analysis", desc: "Identify calculation errors vs conceptual gaps instantly." },
          { title: "Study Planner", desc: "Automated daily schedules based on weak topic detection." }
        ].map((benefit, i) => (
          <div key={i} className="p-6 rounded-3xl bg-white border border-emerald-100 text-center card-shadow">
            <h4 className="text-emerald-700 font-bold mb-2">{benefit.title}</h4>
            <p className="text-slate-500 text-sm">{benefit.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
