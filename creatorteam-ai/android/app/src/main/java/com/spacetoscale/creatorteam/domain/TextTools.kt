package com.spacetoscale.creatorteam.domain

import com.spacetoscale.creatorteam.data.db.SceneEntity
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonPrimitive
import java.util.Locale
import kotlin.math.roundToInt

object TextTools {
    const val NARRATION_WPM = 140

    fun wordCount(text: String): Int = Regex("[\\p{L}\\p{N}'’-]+").findAll(text).count()

    /** Estimated spoken length in seconds at a documentary pace. */
    fun spokenSeconds(text: String, wpm: Int = NARRATION_WPM): Int = (wordCount(text) * 60.0 / wpm).roundToInt()

    private val stopWords = """
        a about above after again against all am an and any are as at be because been before being below between both but by
        can could did do does doing down during each few for from further had has have having he her here hers herself him
        himself his how i if in into is it its itself just let me more most my myself no nor not now of off on once only or
        other our ours ourselves out over own same she should so some such than that the their theirs them themselves then
        there these they this those through to too under until up very was we were what when where which while who whom why
        will with would you your yours yourself yourselves also get got like one two three new video videos make made way
        really even much many us thing things going know see look well still every ever back first last best
    """.trim().split(Regex("\\s+")).toSet()

    data class Keyword(val phrase: String, val score: Int)

    /** Most characteristic single words and two-word phrases in a text. */
    fun keywords(text: String, limit: Int = 20): List<Keyword> {
        val words = Regex("[\\p{L}\\p{N}'-]+").findAll(text.lowercase(Locale.UK)).map { it.value.trim('\'', '-') }.toList()
        val counts = HashMap<String, Int>()
        for (w in words) if (w.length > 2 && w !in stopWords && w.toIntOrNull() == null) counts[w] = (counts[w] ?: 0) + 1
        for (i in 0 until words.size - 1) {
            val a = words[i]
            val b = words[i + 1]
            if (a.length > 2 && b.length > 2 && a !in stopWords && b !in stopWords) {
                val k = "$a $b"
                counts[k] = (counts[k] ?: 0) + 2
            }
        }
        return counts.entries.filter { it.value >= 2 || words.size < 80 }
            .sortedWith(compareByDescending<Map.Entry<String, Int>> { it.value }.thenBy { it.key })
            .take(limit)
            .map { Keyword(it.key, it.value) }
    }

    fun tagsLength(tags: List<String>): Int = tags.sumOf { if (it.contains(' ')) it.length + 2 else it.length } + (tags.size - 1).coerceAtLeast(0)

    data class TitleCheck(val label: String, val passed: Boolean, val advice: String)

    private val powerWords = setOf(
        "secret", "hidden", "impossible", "insane", "incredible", "terrifying", "mind", "biggest", "smallest", "strangest",
        "weird", "mystery", "mysterious", "truth", "real", "actually", "never", "nobody", "everything", "why", "how", "what",
        "scale", "universe", "explained", "inside", "beyond", "end", "first", "last", "only", "dangerous", "deadly", "lost",
    )

    fun checkTitle(title: String, keyword: String = ""): List<TitleCheck> {
        val t = title.trim()
        val words = t.split(Regex("\\s+")).filter { it.isNotBlank() }
        val letters = t.filter { it.isLetter() }
        val capsRatio = if (letters.isEmpty()) 0.0 else letters.count { it.isUpperCase() }.toDouble() / letters.length
        val checks = mutableListOf(
            TitleCheck("Length ${t.length} characters", t.length in 30..70,
                when {
                    t.length > 100 -> "YouTube's limit is 100 characters."
                    t.length > 70 -> "Over 70 characters gets cut off in search and on phones."
                    t.length < 30 -> "Very short titles can lack context; add what the viewer gets."
                    else -> "A good length that shows fully on most screens."
                }),
            TitleCheck("Key idea in the first 50 characters", t.length <= 50 || (keyword.isNotBlank() && t.lowercase(Locale.UK).indexOf(keyword.lowercase(Locale.UK)) in 0..40) || keyword.isBlank() && t.length <= 60,
                "Phones may show only the first 50 or so characters; front-load the hook."),
            TitleCheck("Creates curiosity or emotion", words.any { it.lowercase(Locale.UK).trim('?', '!', ',', '.', ':') in powerWords } || t.contains('?'),
                "Words like why, how, hidden, biggest or a question invite the click without misleading."),
            TitleCheck("Uses a specific number or scale", t.any { it.isDigit() },
                "Specific numbers (\"10 billion years\", \"3 planets\") make a promise concrete."),
            TitleCheck("Not shouting", capsRatio < 0.5,
                "Mostly capital letters reads as clickbait; use caps on one word at most."),
            TitleCheck("Clean punctuation", !t.contains("!!") && !t.contains("??") && t.count { it == '|' } <= 1,
                "Repeated !! or ?? looks spammy."),
        )
        if (keyword.isNotBlank()) {
            checks += TitleCheck("Contains \"$keyword\"", t.contains(keyword, ignoreCase = true),
                "Including the phrase people search for helps the video appear in search.")
        }
        return checks
    }

    fun titleScore(checks: List<TitleCheck>): Int = (checks.count { it.passed } * 100.0 / checks.size).roundToInt()

    /** YouTube chapters from a storyboard: first at 0:00, at least 10 seconds each. */
    fun chapters(scenes: List<SceneEntity>): String {
        if (scenes.isEmpty()) return ""
        val lines = mutableListOf<String>()
        var t = 0
        var lastStart = -100
        for ((i, s) in scenes.withIndex()) {
            if (i == 0 || t - lastStart >= 10) {
                lines += "${duration(t)} ${s.title.ifBlank { "Part ${i + 1}" }}"
                lastStart = t
            }
            t += s.durationSec.coerceAtLeast(1)
        }
        return lines.joinToString("\n")
    }

    fun scenesAsText(scenes: List<SceneEntity>): String = buildString {
        var t = 0
        for ((i, s) in scenes.withIndex()) {
            appendLine("Scene ${i + 1} (${duration(t)}, ${s.durationSec}s): ${s.title}")
            if (s.visuals.isNotBlank()) appendLine("  Visuals: ${s.visuals}")
            if (s.narration.isNotBlank()) appendLine("  Narration: ${s.narration}")
            if (s.onScreenText.isNotBlank()) appendLine("  On screen: ${s.onScreenText}")
            if (s.audio.isNotBlank()) appendLine("  Audio: ${s.audio}")
            if (s.footage.isNotBlank()) appendLine("  Footage: ${s.footage}")
            if (s.notes.isNotBlank()) appendLine("  Notes: ${s.notes}")
            t += s.durationSec
        }
    }.trim()

    private val lenientJson = Json { ignoreUnknownKeys = true; isLenient = true }

    /** Finds and parses the first JSON array in an AI reply (which may include code fences). */
    fun extractJsonArray(text: String): List<JsonObject>? {
        val start = text.indexOf('[')
        val end = text.lastIndexOf(']')
        if (start < 0 || end <= start) return null
        return runCatching {
            lenientJson.parseToJsonElement(text.substring(start, end + 1)).jsonArray.filterIsInstance<JsonObject>()
        }.getOrNull()
    }

    fun JsonObject.str(key: String): String = (this[key] as? JsonPrimitive)?.contentOrNull?.trim().orEmpty()
    fun JsonObject.int(key: String): Int? = (this[key] as? JsonPrimitive)?.let { it.intOrNull ?: it.contentOrNull?.filter(Char::isDigit)?.toIntOrNull() }

    fun parseScenes(text: String, productionId: Long): List<SceneEntity>? {
        val items = extractJsonArray(text) ?: return null
        if (items.isEmpty()) return null
        return items.mapIndexed { i, o ->
            SceneEntity(
                productionId = productionId,
                orderIndex = i,
                title = o.str("title").ifBlank { "Scene ${i + 1}" },
                durationSec = (o.int("durationSec") ?: o.int("duration") ?: 30).coerceIn(1, 3600),
                visuals = o.str("visuals"),
                narration = o.str("narration"),
                onScreenText = o.str("onScreenText"),
                audio = o.str("audio"),
                footage = o.str("footage"),
                notes = o.str("notes"),
            )
        }
    }

    data class IdeaDraft(val title: String, val hook: String, val why: String)

    fun parseIdeas(text: String): List<IdeaDraft> {
        val items = extractJsonArray(text)
        if (items != null) {
            return items.mapNotNull { o ->
                val title = o.str("title")
                if (title.isBlank()) null else IdeaDraft(title, o.str("hook"), o.str("why"))
            }
        }
        // Fall back to one idea per bullet line.
        return text.lines().map { it.trim().trimStart('-', '*', '•', ' ').replace(Regex("^\\d+[.)]\\s*"), "") }
            .filter { it.length in 8..140 }
            .take(10)
            .map { IdeaDraft(it.removeSurrounding("**"), "", "") }
    }

    @Suppress("unused")
    private fun JsonArray.strings() = map { it.jsonPrimitive.content }
}
