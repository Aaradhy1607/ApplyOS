"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2, Check } from "lucide-react";
import { api } from "@/lib/api";
import type {
  CustomQAItem,
  EducationItem,
  ExperienceItem,
  UserProfile,
} from "@/types/applyos";

export default function ProfileVaultPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [skillInput, setSkillInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    api.getProfile().then(setProfile).catch(() => setProfile(null));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSavedBanner(false);
    try {
      const { id: _id, updated_at: _updated, ...payload } = profile;
      const updated = await api.updateProfile(payload);
      setProfile(updated);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-8 text-sm text-slate-500">
        Loading Profile Vault... (Ensure FastAPI backend is running on port 8000)
      </div>
    );
  }

  const updateField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const addSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed || profile.skills.includes(trimmed)) return;
    updateField("skills", [...profile.skills, trimmed]);
    setSkillInput("");
  };

  const addExperience = () => {
    const item: ExperienceItem = {
      id: `exp-${Date.now()}`,
      company: "",
      title: "",
      location: "",
      start_date: "",
      end_date: "Present",
      bullets: [""],
    };
    updateField("experiences", [item, ...profile.experiences]);
  };

  const addEducation = () => {
    const item: EducationItem = {
      id: `edu-${Date.now()}`,
      institution: "",
      degree: "",
      field_of_study: "",
      start_date: "",
      end_date: "",
      gpa: "",
    };
    updateField("education", [...profile.education, item]);
  };

  const addQA = () => {
    const item: CustomQAItem = {
      id: `qa-${Date.now()}`,
      question: "",
      answer: "",
      keywords: [],
    };
    updateField("custom_qa", [...profile.custom_qa, item]);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile Vault</h1>
          <p className="text-sm text-slate-600 mt-1">
            Single source of truth for AI resume tailoring, PDF exports, and Chrome extension auto-fill.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 transition-colors"
        >
          {savedBanner ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saving ? "Saving..." : savedBanner ? "Saved!" : "Save Profile Vault"}
        </button>
      </div>

      {/* Personal & Contact */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Personal & Contact Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
            <input
              value={profile.first_name}
              onChange={(e) => updateField("first_name", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
            <input
              value={profile.last_name}
              onChange={(e) => updateField("last_name", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => updateField("email", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              value={profile.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
            <input
              value={profile.location}
              onChange={(e) => updateField("location", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Years of Experience
            </label>
            <input
              type="number"
              min={0}
              value={profile.years_of_experience}
              onChange={(e) => updateField("years_of_experience", Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">LinkedIn URL</label>
            <input
              value={profile.linkedin_url}
              onChange={(e) => updateField("linkedin_url", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GitHub URL</label>
            <input
              value={profile.github_url}
              onChange={(e) => updateField("github_url", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Portfolio URL</label>
            <input
              value={profile.portfolio_url}
              onChange={(e) => updateField("portfolio_url", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Professional Headline
            </label>
            <input
              value={profile.headline}
              onChange={(e) => updateField("headline", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Summary</label>
            <textarea
              rows={3}
              value={profile.summary}
              onChange={(e) => updateField("summary", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Work Authorization & Preferences */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Work Authorization & Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Work Authorization
            </label>
            <input
              value={profile.work_authorization}
              onChange={(e) => updateField("work_authorization", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Desired Salary
            </label>
            <input
              value={profile.desired_salary}
              onChange={(e) => updateField("desired_salary", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notice Period
            </label>
            <input
              value={profile.notice_period}
              onChange={(e) => updateField("notice_period", e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={profile.requires_sponsorship}
              onChange={(e) => updateField("requires_sponsorship", e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Requires visa sponsorship
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={profile.willing_to_relocate}
              onChange={(e) => updateField("willing_to_relocate", e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Willing to relocate
          </label>
        </div>
      </section>

      {/* Skills */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">Skills</h2>
        <div className="flex gap-2">
          <input
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Add a skill (e.g. Kubernetes, GraphQL)..."
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={addSkill}
            className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
          >
            Add
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {profile.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-semibold text-blue-700"
            >
              {skill}
              <button
                type="button"
                onClick={() =>
                  updateField(
                    "skills",
                    profile.skills.filter((s) => s !== skill)
                  )
                }
                className="text-blue-500 hover:text-blue-800"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </section>

      {/* Experience */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Work Experience</h2>
          <button
            type="button"
            onClick={addExperience}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Role
          </button>
        </div>

        <div className="space-y-4">
          {profile.experiences.map((exp, idx) => (
            <div
              key={exp.id || idx}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
            >
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-500 uppercase">
                  Role #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "experiences",
                      profile.experiences.filter((_, i) => i !== idx)
                    )
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  value={exp.title}
                  onChange={(e) => {
                    const next = [...profile.experiences];
                    next[idx] = { ...exp, title: e.target.value };
                    updateField("experiences", next);
                  }}
                  placeholder="Job Title"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={exp.company}
                  onChange={(e) => {
                    const next = [...profile.experiences];
                    next[idx] = { ...exp, company: e.target.value };
                    updateField("experiences", next);
                  }}
                  placeholder="Company"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={exp.start_date}
                  onChange={(e) => {
                    const next = [...profile.experiences];
                    next[idx] = { ...exp, start_date: e.target.value };
                    updateField("experiences", next);
                  }}
                  placeholder="Start (e.g. 2023-03)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={exp.end_date}
                  onChange={(e) => {
                    const next = [...profile.experiences];
                    next[idx] = { ...exp, end_date: e.target.value };
                    updateField("experiences", next);
                  }}
                  placeholder="End (e.g. Present)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={3}
                value={exp.bullets.join("\n")}
                onChange={(e) => {
                  const next = [...profile.experiences];
                  next[idx] = {
                    ...exp,
                    bullets: e.target.value.split("\n"),
                  };
                  updateField("experiences", next);
                }}
                placeholder="One achievement bullet per line..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Education */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Education</h2>
          <button
            type="button"
            onClick={addEducation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Education
          </button>
        </div>

        <div className="space-y-3">
          {profile.education.map((edu, idx) => (
            <div
              key={edu.id || idx}
              className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <input
                value={edu.institution}
                onChange={(e) => {
                  const next = [...profile.education];
                  next[idx] = { ...edu, institution: e.target.value };
                  updateField("education", next);
                }}
                placeholder="Institution"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                value={edu.degree}
                onChange={(e) => {
                  const next = [...profile.education];
                  next[idx] = { ...edu, degree: e.target.value };
                  updateField("education", next);
                }}
                placeholder="Degree"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                value={edu.end_date}
                onChange={(e) => {
                  const next = [...profile.education];
                  next[idx] = { ...edu, end_date: e.target.value };
                  updateField("education", next);
                }}
                placeholder="Graduation Year"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  value={edu.gpa}
                  onChange={(e) => {
                    const next = [...profile.education];
                    next[idx] = { ...edu, gpa: e.target.value };
                    updateField("education", next);
                  }}
                  placeholder="GPA"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "education",
                      profile.education.filter((_, i) => i !== idx)
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-white px-2.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Saved Application Q&A */}
      <section className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Saved Application Q&amp;A (Extension Auto-Fill)
            </h2>
            <p className="text-xs text-slate-500">
              Matched automatically when the Chrome extension encounters custom screening questions.
            </p>
          </div>
          <button
            type="button"
            onClick={addQA}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Q&amp;A
          </button>
        </div>

        <div className="space-y-3">
          {profile.custom_qa.map((qa, idx) => (
            <div
              key={qa.id || idx}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5"
            >
              <div className="flex gap-2">
                <input
                  value={qa.question}
                  onChange={(e) => {
                    const next = [...profile.custom_qa];
                    next[idx] = { ...qa, question: e.target.value };
                    updateField("custom_qa", next);
                  }}
                  placeholder="Question (e.g. Are you authorized to work?)"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "custom_qa",
                      profile.custom_qa.filter((_, i) => i !== idx)
                    )
                  }
                  className="rounded-xl border border-slate-200 bg-white px-2.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={2}
                value={qa.answer}
                onChange={(e) => {
                  const next = [...profile.custom_qa];
                  next[idx] = { ...qa, answer: e.target.value };
                  updateField("custom_qa", next);
                }}
                placeholder="Saved answer..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                value={qa.keywords.join(", ")}
                onChange={(e) => {
                  const next = [...profile.custom_qa];
                  next[idx] = {
                    ...qa,
                    keywords: e.target.value
                      .split(",")
                      .map((k) => k.trim())
                      .filter(Boolean),
                  };
                  updateField("custom_qa", next);
                }}
                placeholder="Trigger keywords (comma-separated, e.g. sponsorship, visa)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600"
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
