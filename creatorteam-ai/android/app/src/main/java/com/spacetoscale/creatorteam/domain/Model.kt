package com.spacetoscale.creatorteam.domain

import androidx.compose.ui.graphics.Color
import com.spacetoscale.creatorteam.ui.theme.SpaceColors

/** The three members of the team, plus system notes in a conversation. */
enum class Agent(val label: String, val role: String) {
    OWNER("You", "Channel owner and director"),
    CHATGPT("ChatGPT", "Research, ideas, scripts and planning"),
    CLAUDE("Claude", "Reviewing, improving and checking content"),
    SYSTEM("Team log", "Decisions and notes");

    val color: Color
        get() = when (this) {
            OWNER -> SpaceColors.Owner
            CHATGPT -> SpaceColors.ChatGpt
            CLAUDE -> SpaceColors.Claude
            SYSTEM -> SpaceColors.TextMuted
        }

    val isAi get() = this == CHATGPT || this == CLAUDE
    val provider get() = when (this) { CHATGPT -> "openai"; CLAUDE -> "anthropic"; else -> null }
    fun other(): Agent = if (this == CHATGPT) CLAUDE else CHATGPT

    companion object {
        val ais = listOf(CHATGPT, CLAUDE)
    }
}

enum class Assignee(val label: String) {
    ME("Me"), CHATGPT("ChatGPT"), CLAUDE("Claude");

    val agent get() = when (this) { ME -> Agent.OWNER; CHATGPT -> Agent.CHATGPT; CLAUDE -> Agent.CLAUDE }
}

enum class ProjectStatus(val label: String) {
    IDEA("Idea"), PLANNING("Planning"), SCRIPTING("Scripting"), PRODUCTION("Production"),
    EDITING("Editing"), SCHEDULED("Scheduled"), PUBLISHED("Published");

    val isActive get() = this != PUBLISHED
}

enum class TaskStatus(val label: String) { TODO("To do"), IN_PROGRESS("In progress"), DONE("Done") }

enum class TaskPriority(val label: String) { LOW("Low"), NORMAL("Normal"), HIGH("High") }

/** Approval state for anything an AI produced. */
enum class ReviewState(val label: String) { NONE(""), PENDING("Awaiting your review"), APPROVED("Approved"), REJECTED("Rejected") }

enum class VideoLength(val label: String, val minSeconds: Int, val maxSeconds: Int) {
    UNDER_1("Under 1 minute", 15, 59),
    ONE_TO_THREE("1–3 minutes", 60, 180),
    THREE_TO_FIVE("3–5 minutes", 180, 300),
    FIVE_TO_TEN("5–10 minutes", 300, 600),
    TEN_TO_TWENTY("10–20 minutes", 600, 1200),
    TWENTY_PLUS("20+ minutes", 1200, 2700);

    val targetSeconds get() = (minSeconds + maxSeconds) / 2
    /** Narration at a documentary pace of about 140 words a minute. */
    val targetWords get() = (targetSeconds / 60.0 * 140).toInt()
    val sceneCount get() = when (this) {
        UNDER_1 -> 4; ONE_TO_THREE -> 6; THREE_TO_FIVE -> 8; FIVE_TO_TEN -> 10; TEN_TO_TWENTY -> 14; TWENTY_PLUS -> 18
    }
    val isShort get() = this == UNDER_1
}

enum class VideoStyle(val label: String, val brief: String) {
    CINEMATIC_DOCUMENTARY("Cinematic documentary", "slow, awe-inspiring cinematic documentary with a strong narrative arc"),
    EDUCATIONAL("Educational", "clear, structured explainer that teaches step by step"),
    SPACE_ASTRONOMY("Space and astronomy", "space and astronomy content with a sense of scale and wonder"),
    SCIENCE("Science", "evidence-led science storytelling that stays accurate"),
    HISTORY("History", "historical storytelling with dates, people and consequences"),
    GAMING("Gaming", "energetic gaming video with personality"),
    ENTERTAINMENT("Entertainment", "fast-paced, fun entertainment video"),
}

enum class ProductionFormat(val label: String) { DOCUMENTARY("Documentary"), YOUTUBE_VIDEO("YouTube video") }

enum class MessageKind { CHAT, REVIEW, IMPROVEMENT, DECISION, ERROR, NOTE }

enum class DocKind(val label: String) {
    SCRIPT("Script"), STORYBOARD("Storyboard"), NARRATION("Narration"), DESCRIPTION("Description"),
    NOTES("Notes"), AI_OUTPUT("AI output"), ANALYSIS("Analysis"), OTHER("Other")
}

enum class MediaType(val label: String) { AUDIO("Audio"), IMAGE("Image"), VIDEO("Video") }

enum class MetricSource(val label: String) { MANUAL("Entered by hand"), CSV("Imported CSV"), YOUTUBE("YouTube") }

enum class IdeaStatus(val label: String) { NEW("New"), SHORTLISTED("Shortlisted"), USED("Used"), DISMISSED("Dismissed") }

/** The writing sections of a production in the studio. */
enum class StudioSection(val label: String, val hint: String) {
    SCRIPT("Script", "The full script with sections, narration and on-screen cues"),
    NARRATION("Narration", "Voiceover text only, ready for text-to-speech"),
    INTRO_OUTRO("Intro & outro", "A hook for the first 30 seconds and a closing with a call to action"),
    TITLES("Titles", "Title options ranked for click-through and search"),
    DESCRIPTION("Description", "YouTube description with chapters, links and hashtags"),
    MUSIC("Music", "Background music suggestions for each part"),
    VISUALS("Visuals & footage", "What to show and where to get the footage"),
    EDITING("Editing", "Step-by-step editing instructions"),
}
