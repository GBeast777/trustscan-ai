import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Link as LinkIcon, 
  Image as ImageIcon, 
  ShieldCheck, 
  AlertTriangle, 
  XCircle, 
  Loader2,
  ChevronRight,
  Upload,
  BarChart3,
  TrendingUp,
  MessageSquare,
  Globe,
  CheckCircle2,
  ArrowLeft,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend
} from 'recharts';
import { analyzeProduct, AnalysisResult } from './services/gemini';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const LOADING_STEPS = [
  "Scraping Reviews",
  "AI Analysis",
  "Fake Detection",
  "Sentiment Analysis",
  "Generating Report"
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'name' | 'link' | 'image' | 'text'>('name');
  const [inputValue, setInputValue] = useState('');
  const [priceValue, setPriceValue] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: any;
    if (isAnalyzing) {
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
      }, 2500);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const handleAnalyze = async () => {
    if (!inputValue && activeTab !== 'image') return;
    
    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    try {
      const data = await analyzeProduct({
        type: activeTab === 'text' ? 'name' : activeTab as any,
        value: inputValue,
        userPrice: priceValue
      });
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to analyze product. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setInputValue(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const SENTIMENT_COLORS = ['#10B981', '#EF4444', '#F59E0B'];

  if (isAnalyzing) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex flex-col items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md glass-card p-10 flex flex-col items-center"
        >
          <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mb-10 border border-emerald-500/20">
            <ShieldCheck className="w-10 h-10 text-emerald-500" />
          </div>
          
          <div className="w-full space-y-4">
            {LOADING_STEPS.map((step, idx) => (
              <div key={step} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                <div className="flex items-center gap-3">
                  {idx < loadingStep ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : idx === loadingStep ? (
                    <Loader2 className="w-5 h-5 text-emerald-500 animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-white/10" />
                  )}
                  <span className={cn(
                    "font-medium",
                    idx === loadingStep ? "text-white" : "text-white/40"
                  )}>{step}</span>
                </div>
                {idx === loadingStep && (
                  <span className="text-[10px] text-emerald-500 uppercase tracking-widest font-bold animate-pulse">Processing...</span>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-white p-6 md:p-12">
        <header className="max-w-7xl mx-auto flex justify-between items-center mb-12">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-emerald-500" />
            <span className="font-bold text-lg tracking-tight">ReviewGuard <span className="text-emerald-500">AI</span></span>
          </div>
          <div className="text-white/40 text-xs font-mono uppercase tracking-widest">
            Fake Review Detection Engine v1.0
          </div>
        </header>

        <main className="max-w-7xl mx-auto">
          <button 
            onClick={() => setResult(null)}
            className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-8 text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            New Analysis
          </button>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <ShieldCheck className="w-8 h-8 text-emerald-500" />
                <h1 className="text-4xl font-black tracking-tight">{result.productName}</h1>
              </div>
              <p className={cn(
                "font-bold text-lg",
                result.verdict === 'Recommended' ? "text-emerald-500" :
                result.verdict === 'Buy with Caution' ? "text-amber-500" : "text-rose-500"
              )}>
                {result.verdict === 'Recommended' ? 'Recommended to Buy' : result.verdict}
              </p>
            </div>
            <div className="text-right">
              <p className="text-white/40 text-sm italic mb-2">Analyzed {result.totalReviewsAnalyzed.toLocaleString()} reviews</p>
              <div className="glass-card p-4 px-8 flex flex-col items-center">
                <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-1">Confidence</span>
                <span className="text-3xl font-black text-emerald-500">{result.confidenceScore}%</span>
              </div>
            </div>
          </div>

          {/* Top Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {[
              { label: 'TRUST SCORE', value: `${result.trustScore}%`, icon: ShieldCheck },
              { label: 'REAL REVIEWS', value: `${result.realReviewPercentage}%`, icon: CheckCircle2 },
              { label: 'FAKE REVIEWS', value: `${result.fakeReviewPercentage}%`, icon: AlertTriangle },
              { label: 'BEST PLATFORM', value: result.platformComparison[0].platform, icon: Globe }
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-8">
                <div className="flex items-center gap-3 mb-4">
                  <stat.icon className="w-4 h-4 text-white/20" />
                  <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest">{stat.label}</span>
                </div>
                <div className="text-3xl font-black">{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            <div className="glass-card p-8">
              <h3 className="text-lg font-bold mb-8">Sentiment Analysis</h3>
              <div className="flex flex-col md:flex-row items-center gap-8">
                <div className="w-48 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Positive', value: result.sentiment.positive },
                          { name: 'Negative', value: result.sentiment.negative },
                          { name: 'Neutral', value: result.sentiment.neutral }
                        ]}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {SENTIMENT_COLORS.map((color, index) => (
                          <Cell key={`cell-${index}`} fill={color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-4 flex-1 w-full">
                  {[
                    { label: 'Positive', value: result.sentiment.positive, color: 'bg-emerald-500' },
                    { label: 'Negative', value: result.sentiment.negative, color: 'bg-rose-500' },
                    { label: 'Neutral', value: result.sentiment.neutral, color: 'bg-amber-500' }
                  ].map((s) => (
                    <div key={s.label} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full", s.color)} />
                        <span className="text-sm text-white/60">{s.label}</span>
                      </div>
                      <span className="font-mono font-bold">{s.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="glass-card p-8">
              <h3 className="text-lg font-bold mb-8">Review Authenticity</h3>
              <div className="space-y-10">
                {[
                  { label: 'Real', value: result.realReviewPercentage, color: 'bg-emerald-500' },
                  { label: 'Fake', value: result.fakeReviewPercentage, color: 'bg-rose-500' }
                ].map((r) => (
                  <div key={r.label}>
                    <div className="flex justify-between mb-3 text-sm font-bold">
                      <span className="text-white/40 uppercase tracking-widest">{r.label}</span>
                      <span>{r.value}%</span>
                    </div>
                    <div className="w-full bg-white/5 h-4 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${r.value}%` }}
                        className={cn("h-full rounded-full shadow-lg", r.color)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Platform Comparison */}
          <div className="glass-card p-8 mb-12">
            <h3 className="text-lg font-bold mb-8">Platform Comparison</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-white/40 text-[10px] font-bold uppercase tracking-widest border-b border-white/5">
                    <th className="pb-4">Platform</th>
                    <th className="pb-4">Rating</th>
                    <th className="pb-4">Trust Score</th>
                    <th className="pb-4">Fake %</th>
                    <th className="pb-4">Price</th>
                    <th className="pb-4">Quality</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {result.platformComparison.map((p, idx) => (
                    <tr key={idx} className="group hover:bg-white/[0.02] transition-colors">
                      <td className="py-6 font-bold flex items-center gap-2">
                        {idx === 0 && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                        {p.platform}
                      </td>
                      <td className="py-6 font-mono">{p.rating.toFixed(1)}</td>
                      <td className="py-6">
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-bold",
                          p.trustScore > 80 ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                        )}>{p.trustScore}%</span>
                      </td>
                      <td className="py-6 font-mono text-rose-400">{p.fakePercentage}%</td>
                      <td className="py-6 font-bold">
                        <div className="flex items-center gap-2">
                          {p.price}
                          <span className="text-[8px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/30 uppercase tracking-tighter animate-pulse">Live</span>
                        </div>
                      </td>
                      <td className="py-6">
                        <div className="w-24 bg-white/5 h-1.5 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${p.qualityScore}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1120] text-white font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-emerald-500 w-6 h-6" />
          <span className="font-bold text-lg tracking-tight">ReviewGuard <span className="text-emerald-500">AI</span></span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-widest text-white/40">
          <a href="#" className="hover:text-white transition-colors">Features</a>
          <a href="#" className="hover:text-white transition-colors">Enterprise</a>
          <a href="#" className="hover:text-white transition-colors">API</a>
          <button className="bg-emerald-500 text-white px-6 py-2 rounded-full hover:bg-emerald-600 transition-all">
            Login
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 pt-20 pb-32">
        {/* Hero Section */}
        <section className="text-center mb-24">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-[10px] font-bold uppercase tracking-widest mb-8"
          >
            <ShieldCheck className="w-3 h-3" />
            AI-Powered Analysis
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl md:text-7xl font-black mb-8 tracking-tighter leading-none"
          >
            Detect Fake Reviews <br /> <span className="text-white/40">Before You Buy</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-lg text-white/40 max-w-2xl mx-auto mb-12 font-medium"
          >
            Powered by NLP & machine learning. Analyze reviews from <br /> Amazon, Flipkart, and Myntra to uncover the truth.
          </motion.p>

          {/* Search Container */}
          <div className="max-w-3xl mx-auto glass-card p-3">
            <div className="flex bg-white/5 rounded-xl mb-3 p-1">
              {[
                { id: 'name', icon: Search, label: 'Product Name' },
                { id: 'link', icon: LinkIcon, label: 'Product Link' },
                { id: 'image', icon: ImageIcon, label: 'Image URL' },
                { id: 'text', icon: FileText, label: 'Details' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setInputValue('');
                  }}
                  className={cn(
                    "flex-1 py-3 flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-widest transition-all rounded-lg",
                    activeTab === tab.id ? "bg-emerald-500 text-white shadow-lg" : "text-white/40 hover:text-white/60"
                  )}
                >
                  <tab.icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col md:flex-row gap-3 p-2">
              <div className="flex-1 flex gap-3">
                {activeTab === 'image' ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 border-2 border-dashed border-white/10 rounded-xl py-6 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-emerald-500/50 hover:bg-white/5 transition-all"
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      className="hidden" 
                      accept="image/*"
                    />
                    {inputValue ? (
                      <img src={inputValue} alt="Preview" className="h-16 rounded-lg object-cover" />
                    ) : (
                      <>
                        <Upload className="w-6 h-6 text-white/20" />
                        <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Upload Product Image</span>
                      </>
                    )}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={activeTab === 'name' ? "e.g., iPhone 14, Samsung Galaxy S24..." : "Paste product URL here..."}
                    className="flex-1 bg-transparent border-none focus:ring-0 text-white placeholder:text-white/20 px-4 font-medium"
                  />
                )}
              </div>
              
              <div className="flex items-center gap-3 border-l border-white/10 pl-3">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20 font-bold text-sm">₹</span>
                  <input
                    type="text"
                    value={priceValue}
                    onChange={(e) => setPriceValue(e.target.value)}
                    placeholder="Price (Optional)"
                    className="w-32 bg-white/5 border border-white/10 rounded-xl py-4 pl-8 pr-4 text-white placeholder:text-white/20 text-sm font-medium focus:border-emerald-500/50 transition-all"
                  />
                </div>
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || (!inputValue && activeTab !== 'image')}
                  className="bg-white/5 text-white px-8 py-4 rounded-xl font-bold hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-3 border border-white/10"
                >
                  <Loader2 className={cn("w-4 h-4", isAnalyzing ? "animate-spin" : "hidden")} />
                  Analyze <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              title: "Fake Detection",
              desc: "ML models identify suspicious review patterns",
              icon: Search
            },
            {
              title: "Sentiment Analysis",
              desc: "NLP-powered sentiment scoring",
              icon: TrendingUp
            },
            {
              title: "Trust Score",
              desc: "Cross-platform comparison & scoring",
              icon: ShieldCheck
            }
          ].map((feature, i) => (
            <div key={i} className="glass-card p-10 flex flex-col items-center text-center group hover:border-emerald-500/30 transition-all">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-6 border border-emerald-500/20 group-hover:scale-110 transition-transform">
                <feature.icon className="w-5 h-5 text-emerald-500" />
              </div>
              <h4 className="text-lg font-bold mb-3">{feature.title}</h4>
              <p className="text-white/40 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </section>
      </main>

      {/* Error Message */}
      {error && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-12 left-1/2 -translate-x-1/2 p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-500 font-bold text-sm"
        >
          {error}
        </motion.div>
      )}
    </div>
  );
}
