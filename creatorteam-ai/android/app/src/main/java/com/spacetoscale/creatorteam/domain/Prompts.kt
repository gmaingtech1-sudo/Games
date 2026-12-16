package com.spacetoscale.creatorteam.domain

import com.spacetoscale.creatorteam.data.settings.AppSettings

/**
 * Every instruction the app sends to ChatGPT and Claude lives here, so the
 * team's behaviour is easy to read and change in one place.
 */
object Prompts {

    fun channelProfile(s: AppSettings): String = buildString {
        appendLine("Channel: ${s.channelName}")
        appendLine("What it's about: ${s.niche}")
        appendLine("Audience: ${s.audience}")
        appendLine("Tone: ${s.tone}")
        appendLine("Upload schedule: ${s.uploadSchedule}")
    }.trim()

    /** System prompt for one AI member of the team. */
    fun teamSystem(agent: Agent, s: AppSettings): String {
        val roleLine = when (agent) {
            Agent.CHATGPT -> "You are ChatGPT. Your job on this team is research, idea generation, scriptwriting and planning. You produce the first drafts."
            Agent.CLAUDE -> "You are Claude. Your job on this team is reviewing, improving and checking content: accuracy of facts, structure, pacing, clarity, audience retention and YouTube best practice. Be specific and constructive."
            else -> "You are a helpful member of a YouTube production team."
        }
        return """
$roleLine

You work in CreatorTeam AI, a shared workspace where three team members make videos together:
- The Owner: the channel owner and director. They have the final say and approve or reject every suggestion.
- ChatGPT: research, ideas, scripts and planning.
- Claude: reviewing, improving and checking content.

Messages from teammates appear as "[ChatGPT]:", "[Claude]:" or "[Owner]:". Decisions the Owner has made appear as "[Decision log]". Respect approved decisions and don't repeat rejected ideas.

${channelProfile(s)}

House rules:
- Write in British English spelling and style.
- Be accurate. If a fact is uncertain, say so and suggest how to verify it. Never invent statistics, quotes or sources.
- Use clear Markdown headings and bullet points so the Owner can scan your answer on a phone.
- Keep the YouTube audience in mind: strong hooks, clear payoffs, good pacing and honest titles (no misleading clickbait).
""".trim()
    }

    fun reviewRequest(authorLabel: String, content: String) = """
Please review this draft from $authorLabel for the Owner.

Give:
1. A short verdict (one or two sentences).
2. What works well.
3. Problems to fix, most important first: factual accuracy, structure and pacing, hook strength, clarity, audience retention, YouTube best practice.
4. Specific rewrites for the weakest parts.
5. A score out of 10.

Draft to review:
---
$content
---
""".trim()

    fun improveRequest(original: String, feedback: String, feedbackAuthor: String) = """
Improve your draft using $feedbackAuthor's feedback. Keep what works, fix the problems raised, and return the complete improved version (not just the changes). After it, add a short "What changed" list.

Original draft:
---
$original
---

Feedback from $feedbackAuthor:
---
$feedback
---
""".trim()

    fun improveOtherRequest(otherLabel: String, content: String) = """
Here are $otherLabel's suggestions. Build on them: take the strongest ideas, improve anything weak, and produce a better, complete version the Owner can use straight away. Finish with a short note on what you changed and why.

$otherLabel's suggestions:
---
$content
---
""".trim()

    fun taskRequest(taskTitle: String, notes: String, projectContext: String) = """
The Owner has assigned you this task. Complete it fully, ready for the Owner to approve.

Task: $taskTitle
${if (notes.isNotBlank()) "Details: $notes\n" else ""}
${if (projectContext.isNotBlank()) "Project context:\n$projectContext" else ""}
""".trim()

    // ---- Production studio ---------------------------------------------

    fun productionBrief(p: ProductionBrief): String = buildString {
        appendLine("Format: ${p.format.label}")
        appendLine("Working title: ${p.title}")
        if (p.topic.isNotBlank()) appendLine("Topic: ${p.topic}")
        appendLine("Style: ${p.style.label} — ${p.style.brief}")
        appendLine("Target length: ${p.length.label} (about ${p.length.targetSeconds / 60.0} minutes, roughly ${p.length.targetWords} words of narration)")
        if (p.length.isShort) appendLine("This is a vertical YouTube Short: hook in the first second, one idea, loopable ending.")
        if (p.audience.isNotBlank()) appendLine("Audience: ${p.audience}")
        if (p.tone.isNotBlank()) appendLine("Tone: ${p.tone}")
        if (p.keyPoints.isNotBlank()) appendLine("Key points the Owner wants covered:\n${p.keyPoints}")
    }.trim()

    fun sectionRequest(section: StudioSection, brief: String, existing: Map<StudioSection, String>, scenesText: String): String {
        val script = existing[StudioSection.SCRIPT].orEmpty()
        val context = buildString {
            if (script.isNotBlank() && section != StudioSection.SCRIPT) {
                appendLine("Current script:\n---\n${script.take(30_000)}\n---")
            }
            if (scenesText.isNotBlank() && section in setOf(StudioSection.MUSIC, StudioSection.VISUALS, StudioSection.EDITING, StudioSection.DESCRIPTION)) {
                appendLine("Storyboard:\n---\n${scenesText.take(20_000)}\n---")
            }
        }
        val ask = when (section) {
            StudioSection.SCRIPT -> """
Write the complete script. Structure it with timestamped sections (e.g. "## 0:00 Cold open"). For each section give the narration in full, plus [VISUAL: …] and [ON-SCREEN TEXT: …] cues on their own lines. Open with a hook that earns the click in the first 15 seconds, build curiosity, deliver on the title's promise, and end with a satisfying payoff and a natural call to subscribe. Match the target narration length.
""".trim()
            StudioSection.NARRATION -> """
Write the narration only — the exact words the narrator will say, with no headings, cues or stage directions — ready to paste into a text-to-speech voice. Use short paragraphs; put a blank line where the narrator should pause. ${if (script.isNotBlank()) "Base it on the current script." else "Match the target length."}
""".trim()
            StudioSection.INTRO_OUTRO -> """
Write:
## Introduction (first 30 seconds)
Three alternative cold opens/hooks, each with narration and what's on screen. Mark the one you recommend.
## Outro (last 20–30 seconds)
Two alternative outros with a satisfying conclusion, a subscribe call to action that doesn't feel pushy, and an end-screen line pointing to a related video.
""".trim()
            StudioSection.TITLES -> """
Suggest 10 YouTube titles. For each: the title (under 70 characters, honest — no misleading clickbait), the curiosity or emotion it uses, and a score out of 10 for likely click-through. Then recommend the best one and suggest 3 matching thumbnail text options (max 4 words each).
""".trim()
            StudioSection.DESCRIPTION -> """
Write the YouTube description:
- First two lines: a compelling summary with the main search keyword (these show above "more").
- A short paragraph about the video.
- Chapters with timestamps starting at 0:00 (at least 3, at least 10 seconds apart), based on the storyboard or script.
- Credits/sources placeholder lines.
- A subscribe line and 3–5 relevant hashtags at the end.
""".trim()
            StudioSection.MUSIC -> """
Suggest background music for each part of the video: mood, tempo (BPM range), instruments, and when to swell or drop out. Suggest search terms for royalty-free libraries (YouTube Audio Library, Epidemic Sound, Artlist) and a prompt the Owner could use with an AI music generator. Note any sections that should have no music.
""".trim()
            StudioSection.VISUALS -> """
For each section, list the visuals and footage: what to show, shot type, and where to get it legally (NASA/ESA/ESO image and video libraries with their credit lines, public domain archives, stock libraries, screen recordings, original renders or AI-generated clips). Flag anything that needs licensing or attribution.
""".trim()
            StudioSection.EDITING -> """
Write step-by-step editing instructions for this video: cut list and pacing per section, transitions, text and graphics animations, colour grade look, sound design and music ducking levels, captions, where to put retention boosters (pattern interrupts every 30–60 seconds), and an export checklist for YouTube (resolution, frame rate, bitrate, loudness around -14 LUFS).
""".trim()
        }
        return "Production brief:\n$brief\n\n${if (context.isNotBlank()) "$context\n" else ""}$ask"
    }

    fun storyboardRequest(brief: String, script: String, sceneCount: Int, targetSeconds: Int): String = """
Production brief:
$brief

${if (script.isNotBlank()) "Script:\n---\n${script.take(30_000)}\n---\n" else ""}
Create a scene-by-scene storyboard of about $sceneCount scenes totalling about $targetSeconds seconds.

Reply with ONLY a JSON array (no other text), where each element is:
{"title": "short scene name", "durationSec": 30, "visuals": "what we see", "narration": "the words spoken in this scene", "onScreenText": "text overlays or empty", "audio": "music and sound effects", "footage": "where the footage comes from", "notes": "editing notes"}
""".trim()

    fun ideasRequest(s: AppSettings, recentTitles: List<String>, topTitles: List<String>, extra: String) = """
Suggest 8 new video ideas for the channel.

${if (topTitles.isNotEmpty()) "Best-performing videos so far:\n${topTitles.joinToString("\n") { "- $it" }}\n" else ""}
${if (recentTitles.isNotEmpty()) "Recent and planned videos (don't repeat these):\n${recentTitles.joinToString("\n") { "- $it" }}\n" else ""}
${if (extra.isNotBlank()) "The Owner adds: $extra\n" else ""}
Reply with ONLY a JSON array (no other text). Each element: {"title": "working title", "hook": "one-sentence hook for the first 10 seconds", "why": "why this will work for this audience"}
""".trim()

    fun titleOptimiserRequest(current: String, topic: String, keyword: String) = """
Optimise this YouTube title.
Current title or idea: $current
${if (topic.isNotBlank()) "What the video is about: $topic" else ""}
${if (keyword.isNotBlank()) "Main search keyword: $keyword" else ""}

Give 10 improved titles (each under 70 characters, honest and not misleading). For each, give the technique used and a score out of 10 for click-through. Then pick the best for search and the best for browse/suggested, and explain why in two sentences.
""".trim()

    fun descriptionRequest(title: String, summary: String, chapters: String, links: String) = """
Write a YouTube description for the video "$title".
Summary from the Owner: $summary
${if (chapters.isNotBlank()) "Use these chapters exactly:\n$chapters" else "Suggest chapters if the summary allows; otherwise leave a placeholder chapters section."}
${if (links.isNotBlank()) "Links to include:\n$links" else ""}
Format: two strong opening lines with the main keyword, a short paragraph, chapters, sources/credits placeholder, subscribe line, 3–5 hashtags at the end.
""".trim()

    fun tagsRequest(title: String, summary: String) = """
Suggest YouTube tags and keywords for "$title".
${if (summary.isNotBlank()) "About the video: $summary" else ""}
Give:
## Tags
One comma-separated line of 15–25 tags, most important first, under 500 characters in total.
## Search keywords
The 8 phrases people are most likely to search, with a note on search intent.
## Hashtags
3–5 hashtags.
""".trim()

    fun thumbnailTextRequest(title: String) = """
Suggest 8 thumbnail text options for a YouTube video titled "$title". Each must be 1–4 words, readable at small sizes, and complement the title rather than repeat it. Reply with one option per line, no numbering or extra text.
""".trim()

    fun thumbnailImagePrompt(idea: String, channel: String) = """
YouTube thumbnail background art, 16:9, for the channel $channel. $idea. Dramatic cinematic lighting, high contrast, vivid blues, purples and cyans against deep space black, one clear focal subject, leave clear empty space on the left third for large title text, no text, no letters, no watermarks.
""".trim()

    fun channelReviewRequest(s: AppSettings, summary: String) = """
You're reviewing the channel's performance data. Give the Owner a practical improvement plan.

${channelProfile(s)}

Data:
$summary

Reply with:
## What's working
## What's holding the channel back
## The 5 highest-impact changes for the next month (specific and actionable)
## Video ideas that build on the best performers (3)
Be honest and specific; reference the numbers.
""".trim()

    fun videoAnalysisRequest(summary: String) = """
Analyse this video's performance and give practical recommendations for future videos. Reference the numbers, compare against the channel's typical results where given, and finish with a prioritised list of 5 changes for the next video.

$summary
""".trim()
}

data class ProductionBrief(
    val title: String,
    val format: ProductionFormat,
    val topic: String,
    val style: VideoStyle,
    val length: VideoLength,
    val audience: String,
    val tone: String,
    val keyPoints: String,
)
