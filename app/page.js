"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

export default function Home() {
  const [step, setStep] = useState("SELECT");
  const [loading, setLoading] = useState(false);
  
  // Data State
  const [skillInput, setSkillInput] = useState("");
  const [skills, setSkills] = useState([]); // Initialize as empty array
  const [questions, setQuestions] = useState([]); // Initialize as empty array
  const [answers, setAnswers] = useState({});
  const [analysis, setAnalysis] = useState("");

  const addSkill = () => {
    if (skillInput.trim()) {
      setSkills([...skills, skillInput.trim()]);
      setSkillInput("");
    }
  };

  const startAssessment = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/assess", {
        method: "POST",
        body: JSON.stringify({ type: "GENERATE_QUESTIONS", payload: { skills: skills.join(", ") } }),
      });
      
      if (!res.ok) throw new Error("API Request Failed");

      const data = await res.json();
      
      // SAFETY CHECK: Ensure questions exist before setting state
      if (data.questions && Array.isArray(data.questions)) {
        setQuestions(data.questions);
        setStep("QUIZ");
      } else {
        alert("The AI couldn't generate questions. Please check your API Key.");
      }
    } catch (e) {
      console.error(e);
      alert("Error generating questions. Check console for details.");
    }
    setLoading(false);
  };

  const submitAnswers = async () => {
    setLoading(true);
    try {
      const qaPayload = questions.map((q, i) => ({
        question: q,
        answer: answers[i] || "No answer provided",
      }));

      const res = await fetch("/api/assess", {
        method: "POST",
        body: JSON.stringify({ 
          type: "ANALYZE_ANSWERS", 
          payload: { skills: skills.join(", "), qa: qaPayload } 
        }),
      });
      
      const data = await res.json();
      if (data.analysis) {
        setAnalysis(data.analysis);
        setStep("RESULT");
      } else {
        alert("Failed to analyze results.");
      }
    } catch (e) {
      alert("Error analyzing answers");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen p-8 bg-slate-50 flex items-center justify-center">
      <Card className="w-full max-w-2xl shadow-lg">
        <CardHeader>
          <CardTitle className="text-2xl text-center">
            {step === "SELECT" && "Select Your Tech Stack"}
            {step === "QUIZ" && "Skill Assessment"}
            {step === "RESULT" && "Your Learning Roadmap"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* STEP 1: SKILL SELECTION */}
          {step === "SELECT" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input 
                  placeholder="Ex: React, Node.js, Python..." 
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addSkill()}
                />
                <Button onClick={addSkill}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {/* SAFETY CHECK: Added ?.map to prevent crashes */}
                {skills?.map((s, i) => (
                  <Badge key={i} variant="secondary" className="px-3 py-1 text-sm">
                    {s}
                  </Badge>
                ))}
              </div>
              <Button 
                className="w-full mt-4" 
                onClick={startAssessment} 
                disabled={skills.length === 0 || loading}
              >
                {loading ? <Loader2 className="animate-spin mr-2" /> : "Start Quiz"}
              </Button>
            </div>
          )}

          {/* STEP 2: QUIZ INTERFACE */}
          {step === "QUIZ" && (
            <div className="space-y-6">
              {/* SAFETY CHECK: Added ?.map to prevent crashes */}
              {questions?.map((q, index) => (
                <div key={index} className="space-y-2">
                  <label className="font-medium text-slate-700">
                    {index + 1}. {q}
                  </label>
                  <Textarea 
                    placeholder="Type your answer here..."
                    onChange={(e) => setAnswers({ ...answers, [index]: e.target.value })}
                  />
                </div>
              ))}
              <Button className="w-full" onClick={submitAnswers} disabled={loading}>
                {loading ? <Loader2 className="animate-spin mr-2" /> : "Get Roadmap"}
              </Button>
            </div>
          )}

          {/* STEP 3: ANALYSIS RESULT */}
          {step === "RESULT" && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-100 rounded-md whitespace-pre-wrap text-sm leading-relaxed">
                {analysis}
              </div>
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={() => { setStep("SELECT"); setSkills([]); setAnalysis(""); setQuestions([]); }}
              >
                Start New Assessment
              </Button>
            </div>
          )}

        </CardContent>
      </Card>
    </div>
  );
}