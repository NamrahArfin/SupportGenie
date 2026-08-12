import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { BookOpen, Search, Compass, PenTool, BarChart3, Brain, ArrowRight, Zap, HelpCircle } from 'lucide-react';
import Hero3D from '../components/Hero3D';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const bgY = useTransform(scrollY, [0, 1000], [0, 200]);

  const capabilities = [
    {
      title: 'Learn Something',
      description: 'Ask for concepts explained simply, interview prep, quizzes, or quick flashcards.',
      icon: BookOpen,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
      action: 'Explain binary search like I\'m 5'
    },
    {
      title: 'Research & Search',
      description: 'Find real-time information online, extract citations, and summarize current events.',
      icon: Search,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      action: 'Tell me the latest React v19 features'
    },
    {
      title: 'Study Plans',
      description: 'Create customized 7-day, 30-day, or revision guides with active recall milestones.',
      icon: Compass,
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
      action: 'Create a 10-day DSA study roadmap'
    },
    {
      title: 'Write & Create',
      description: 'Draft career cover letters, professional emails, summaries, or post revisions.',
      icon: PenTool,
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      action: 'Draft an email requesting a deadline extension'
    },
    {
      title: 'Document Intelligence',
      description: 'Upload PDF, DOCX, TXT, or images to transcribe, extract, compare, or ask questions.',
      icon: BarChart3,
      color: 'text-pink-400 bg-pink-500/10 border-pink-500/20',
      action: 'Analyze my uploaded resume.pdf'
    },
    {
      title: 'Long-term Memory',
      description: 'Persist details about your current projects, exam schedules, and preference style.',
      icon: Brain,
      color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
      action: 'Remember that I am studying Java'
    }
  ];

  const handleStart = (promptStr = '') => {
    navigate('/workspace', { state: { prefilledPrompt: promptStr } });
  };

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0, 
      transition: { type: 'spring', stiffness: 80, damping: 15 } 
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg text-gray-100 flex flex-col items-center p-6 relative overflow-x-hidden font-sans">
      {/* Massive Background Typography */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        style={{ y: bgY }}
        className="absolute top-[2%] left-1/2 transform -translate-x-1/2 pointer-events-none select-none z-0 w-full flex justify-center overflow-hidden"
      >
        <span 
          className="font-heading font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-indigo-500/40 to-transparent blur-[1px] whitespace-nowrap"
          style={{ 
            fontSize: 'clamp(2rem, 11.5vw, 15rem)',
            lineHeight: 0.9,
            WebkitTextStroke: '2px rgba(99, 102, 241, 0.4)'
          }}
        >
          SupportGenie
        </span>
      </motion.div>

      {/* Decorative Brand Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[160px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[160px]" />
      </div>

      {/* 3D Background */}
      <Hero3D />

      {/* Main Core Area */}
      <div className="w-full max-w-[1600px] flex flex-col items-center text-center mt-24 sm:mt-56 mb-16 relative z-10 px-4 sm:px-8">


        {/* Hero Headlines */}
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-4xl sm:text-6xl font-extrabold font-display text-white tracking-tight leading-tight w-full flex flex-col gap-8"
        >
          <span className="text-3xl sm:text-4xl lg:text-[45px] xl:text-[48px] whitespace-normal lg:whitespace-nowrap leading-tight">𝓢𝓾𝓹𝓮𝓻𝓬𝓱𝓪𝓻𝓰𝓮 𝓨𝓸𝓾𝓻 𝓟𝓻𝓸𝓭𝓾𝓬𝓽𝓲𝓿𝓲𝓽𝔂 𝔀𝓲𝓽𝓱 𝓪 𝓢𝓲𝓷𝓰𝓵𝓮 𝓐𝓰𝓮𝓷𝓽</span>
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent inline-block">
            A Second Brain That Works Exactly the Way You Do!
          </span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="text-gray-400 text-base sm:text-lg max-w-2xl mt-6 leading-relaxed"
        >
          From deciphering complex code and live web research to analyzing your documents and tracking your schedule, SupportGenie adapts to your unique workflow.
        </motion.p>

        {/* Call to Actions */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 mt-10"
        >
          <button
            onClick={() => handleStart()}
            className="px-8 py-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all duration-150 cursor-pointer"
          >
            Start using SupportGenie
            <ArrowRight className="w-5 h-5" />
          </button>
          
          <a
            href="#capabilities"
            className="px-8 py-4 rounded-xl bg-dark-panel/60 hover:bg-dark-hover/80 text-gray-300 font-semibold border border-dark-border flex items-center justify-center gap-2 hover:text-white transition-colors duration-150 cursor-pointer"
          >
            Explore capabilities
          </a>
        </motion.div>

        {/* Capabilities Grid */}
        <div id="capabilities" className="w-full mt-24 pt-12 border-t border-dark-border">
          <div className="flex flex-col items-center text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold font-heading text-white">
              What can SupportGenie help you with?
            </h2>
            <p className="text-gray-400 mt-2 text-sm sm:text-base">
              Click any quick action below to immediately prefill a workspace query.
            </p>
          </div>

          <motion.div 
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full text-left"
          >
            {capabilities.map((cap, idx) => {
              const Icon = cap.icon;
              return (
                <motion.div
                  key={idx}
                  variants={cardVariants}
                  onClick={() => handleStart(cap.action)}
                  className="p-6 rounded-xl bg-dark-panel/60 border border-dark-border hover:border-dark-hover transition-all duration-200 cursor-pointer group hover:bg-dark-hover/30 flex flex-col justify-between h-full min-h-[190px]"
                >
                  <div>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center border ${cap.color} mb-4`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-heading font-semibold text-lg text-white group-hover:text-indigo-400 transition-colors duration-150">
                      {cap.title}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1 leading-normal">
                      {cap.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400/80 uppercase tracking-wider group-hover:text-indigo-400 mt-4">
                    <span className="truncate">Try: "{cap.action}"</span>
                    <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 group-hover:translate-x-1 transition-transform" />
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>
      
      {/* Footer footer */}
      <footer className="w-full text-center text-xs text-gray-500 py-8 mt-auto border-t border-dark-border max-w-6xl">
        SupportGenie AI Agent
      </footer>
    </div>
  );
};
export default LandingPage;
