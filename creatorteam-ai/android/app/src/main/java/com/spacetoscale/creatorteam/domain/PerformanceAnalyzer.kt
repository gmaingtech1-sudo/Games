package com.spacetoscale.creatorteam.domain

import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import java.util.Locale
import kotlin.math.roundToInt

enum class Rating(val label: String) { GOOD("Strong"), OK("Average"), POOR("Needs work"), UNKNOWN("No data") }

data class MetricInsight(val name: String, val value: String, val rating: Rating, val benchmark: String)
data class Recommendation(val priority: Int, val title: String, val detail: String)
data class VideoReport(
    val score: Int?,
    val insights: List<MetricInsight>,
    val recommendations: List<Recommendation>,
    val comparison: List<String>,
)

data class ChannelReport(
    val videoCount: Int,
    val totalViews: Long,
    val medianViews: Long,
    val averageCtr: Double?,
    val averagePercentViewed: Double?,
    val averageEngagement: Double?,
    val subsPerThousand: Double?,
    val best: VideoMetricEntity?,
    val worst: VideoMetricEntity?,
    val trendPercent: Double?,
    val recommendations: List<Recommendation>,
)

/**
 * Turns raw video numbers into ratings and practical advice. Everything here
 * runs on the phone; the benchmarks are general YouTube rules of thumb and the
 * comparison is against the channel's own median.
 */
object PerformanceAnalyzer {

    fun engagementRate(m: VideoMetricEntity): Double? {
        if (m.views <= 0 || (m.likes == null && m.comments == null)) return null
        return ((m.likes ?: 0) + (m.comments ?: 0)) * 100.0 / m.views
    }

    fun commentsPerThousand(m: VideoMetricEntity): Double? =
        if (m.views > 0 && m.comments != null) m.comments * 1000.0 / m.views else null

    fun subsPerThousand(m: VideoMetricEntity): Double? =
        if (m.views > 0 && m.subscribersGained != null) m.subscribersGained * 1000.0 / m.views else null

    /** Average view duration in seconds, from whichever numbers are available. */
    fun averageViewSeconds(m: VideoMetricEntity): Int? = m.avgViewDurationSec
        ?: if (m.watchTimeHours != null && m.views > 0) (m.watchTimeHours * 3600 / m.views).roundToInt() else null
        ?: if (m.avgPercentViewed != null && m.durationSec != null) (m.avgPercentViewed / 100 * m.durationSec).roundToInt() else null

    fun percentViewed(m: VideoMetricEntity): Double? = m.avgPercentViewed
        ?: averageViewSeconds(m)?.let { avd -> m.durationSec?.takeIf { it > 0 }?.let { avd * 100.0 / it } }

    private fun retentionBands(durationSec: Int?): Pair<Double, Double> = when {
        durationSec == null -> 45.0 to 30.0
        durationSec <= 60 -> 80.0 to 60.0
        durationSec <= 300 -> 55.0 to 40.0
        durationSec <= 1200 -> 40.0 to 25.0
        else -> 30.0 to 18.0
    }

    fun analyse(m: VideoMetricEntity, channel: List<VideoMetricEntity>): VideoReport {
        val insights = mutableListOf<MetricInsight>()
        val recs = mutableListOf<Recommendation>()

        val ctr = m.ctrPercent
        val ctrRating = when {
            ctr == null -> Rating.UNKNOWN
            ctr >= 6 -> Rating.GOOD
            ctr >= 3 -> Rating.OK
            else -> Rating.POOR
        }
        insights += MetricInsight("Thumbnail click-through rate", ctr?.let { pct(it) } ?: "—", ctrRating, "Most channels sit between 2% and 10%; 6%+ is strong")

        val pv = percentViewed(m)
        val (goodRet, okRet) = retentionBands(m.durationSec)
        val retRating = when {
            pv == null -> Rating.UNKNOWN
            pv >= goodRet -> Rating.GOOD
            pv >= okRet -> Rating.OK
            else -> Rating.POOR
        }
        insights += MetricInsight(
            "Average percentage viewed",
            pv?.let { pct(it) } ?: "—",
            retRating,
            "For a video this long, ${goodRet.toInt()}%+ is strong and under ${okRet.toInt()}% needs work",
        )

        val avd = averageViewSeconds(m)
        insights += MetricInsight("Average view duration", avd?.let { duration(it) } ?: "—", Rating.UNKNOWN.takeIf { avd == null } ?: retRating,
            m.durationSec?.let { "Video length ${duration(it)}" } ?: "Add the video length to compare")

        val eng = engagementRate(m)
        val engRating = when {
            eng == null -> Rating.UNKNOWN
            eng >= 4 -> Rating.GOOD
            eng >= 2 -> Rating.OK
            else -> Rating.POOR
        }
        insights += MetricInsight("Engagement (likes + comments per view)", eng?.let { pct(it) } ?: "—", engRating, "2–4% is typical; above 4% is strong")

        val cpk = commentsPerThousand(m)
        val cpkRating = when {
            cpk == null -> Rating.UNKNOWN
            cpk >= 5 -> Rating.GOOD
            cpk >= 1 -> Rating.OK
            else -> Rating.POOR
        }
        insights += MetricInsight("Comments per 1,000 views", cpk?.let { num1(it) } ?: "—", cpkRating, "1–5 is typical; 5+ means people want to talk")

        val spk = subsPerThousand(m)
        val spkRating = when {
            spk == null -> Rating.UNKNOWN
            spk >= 5 -> Rating.GOOD
            spk >= 2 -> Rating.OK
            else -> Rating.POOR
        }
        insights += MetricInsight("Subscribers gained per 1,000 views", spk?.let { num1(it) } ?: "—", spkRating, "2–5 is typical; 5+ means the video converts viewers into fans")

        // Comparison with the rest of the channel.
        val others = channel.filter { it.id != m.id }
        val comparison = mutableListOf<String>()
        if (others.size >= 2) {
            val med = median(others.map { it.views.toDouble() })
            if (med != null && med > 0) {
                val ratio = m.views / med
                comparison += "${num1(ratio)}× your median views (${grouped(med.toLong())})"
            }
            median(others.mapNotNull { it.ctrPercent })?.let { comparison += "Channel median CTR ${pct(it)}" }
            median(others.mapNotNull { percentViewed(it) })?.let { comparison += "Channel median viewed ${pct(it)}" }
        }

        // Advice, most important first.
        if (ctrRating == Rating.POOR) {
            recs += Recommendation(1, "Make the packaging more clickable",
                "Under 3% of people who saw the thumbnail clicked. Test a bolder thumbnail with one clear subject, 1–4 words of large text and strong contrast, and a title that creates curiosity about the payoff. Try A/B testing thumbnails in YouTube Studio.")
        }
        if (retRating == Rating.POOR) {
            recs += Recommendation(1, "Hold attention in the first 30 seconds",
                "Viewers leave early. Open on the most striking visual or question, cut the intro and channel branding to under 5 seconds, state what they'll get, and add a change of shot, graphic or sound every 30–60 seconds. Check the retention curve for the exact drop points.")
        }
        if (ctrRating == Rating.GOOD && retRating == Rating.POOR) {
            recs += Recommendation(1, "Deliver what the title promises, sooner",
                "People click but don't stay, which usually means the opening doesn't match the thumbnail and title. Show the promised moment early, or tease it explicitly.")
        }
        if (ctrRating == Rating.GOOD && retRating == Rating.GOOD && (m.impressions ?: 0) in 1..9_999) {
            recs += Recommendation(2, "This video deserves more reach",
                "Viewers love it once they find it but YouTube showed it to few people. Promote it in a Short, a community post and end screens from your popular videos, and add it to a playlist.")
        }
        if (engRating == Rating.POOR || cpkRating == Rating.POOR) {
            recs += Recommendation(2, "Invite conversation",
                "Ask one specific, easy-to-answer question on screen and in a pinned comment (for example \"Which planet surprised you most?\"). Reply to early comments in the first hour.")
        }
        if (spkRating == Rating.POOR) {
            recs += Recommendation(2, "Give viewers a reason to subscribe",
                "Mention what's coming next in the series and why subscribing helps them, ideally right after a high point in the video rather than at the start. Use an end screen pointing to your best follow-up video.")
        }
        if (retRating == Rating.GOOD && spkRating != Rating.POOR && ctrRating != Rating.POOR && pv != null) {
            recs += Recommendation(3, "Make a follow-up",
                "This one works. A sequel, deeper dive or a Short cut from its best moment can ride the same interest. Reuse its thumbnail and title style.")
        }
        if (ctr == null || m.impressions == null) {
            recs += Recommendation(3, "Add impressions and CTR",
                "Copy Impressions and Impressions click-through rate from YouTube Studio (Analytics → Reach), or connect YouTube, to see whether the thumbnail is doing its job.")
        }
        if (pv == null) {
            recs += Recommendation(3, "Add retention numbers",
                "Add average view duration or average percentage viewed (YouTube Studio → Engagement) to see how well the video holds attention.")
        }

        val rated = listOf(ctrRating to 3, retRating to 3, engRating to 1, cpkRating to 1, spkRating to 2).filter { it.first != Rating.UNKNOWN }
        val score = if (rated.isEmpty()) null else {
            val total = rated.sumOf { it.second }
            (rated.sumOf { (r, w) -> w * when (r) { Rating.GOOD -> 100; Rating.OK -> 65; else -> 30 } } / total.toDouble()).roundToInt()
        }
        return VideoReport(score, insights, recs.sortedBy { it.priority }, comparison)
    }

    fun channel(metrics: List<VideoMetricEntity>): ChannelReport {
        val sorted = metrics.sortedBy { it.publishedAt ?: it.importedAt }
        val recs = mutableListOf<Recommendation>()
        val avgCtr = metrics.mapNotNull { it.ctrPercent }.averageOrNull()
        val avgPv = metrics.mapNotNull { percentViewed(it) }.averageOrNull()
        val avgEng = metrics.mapNotNull { engagementRate(it) }.averageOrNull()
        val spk = metrics.filter { it.subscribersGained != null }.let { list ->
            val views = list.sumOf { it.views }
            if (views > 0) list.sumOf { it.subscribersGained ?: 0 } * 1000.0 / views else null
        }
        val trend = if (sorted.size >= 6) {
            val recent = sorted.takeLast(3).map { it.views.toDouble() }.average()
            val before = sorted.dropLast(3).takeLast(3).map { it.views.toDouble() }.average()
            if (before > 0) (recent - before) * 100 / before else null
        } else null

        if (avgCtr != null && avgCtr < 4) recs += Recommendation(1, "Thumbnails and titles are the biggest lever",
            "Your average click-through rate is ${pct(avgCtr)}. Study the thumbnails of your best-CTR videos and make every new one follow what they do well.")
        if (avgPv != null && avgPv < 35) recs += Recommendation(1, "Tighten your intros",
            "On average viewers watch ${pct(avgPv)} of each video. Shorter cold opens and faster first minutes usually lift this the most.")
        if (trend != null && trend < -20) recs += Recommendation(1, "Recent videos are getting fewer views",
            "Your last three videos averaged ${num1(-trend)}% fewer views than the three before. Revisit the topics and packaging that worked earlier.")
        if (trend != null && trend > 20) recs += Recommendation(2, "Momentum is building",
            "Your last three videos averaged ${num1(trend)}% more views than the three before. Keep the same topic area and upload rhythm.")
        if (spk != null && spk < 2) recs += Recommendation(2, "Convert viewers into subscribers",
            "You gain ${num1(spk)} subscribers per 1,000 views. Build series and playlists so viewers know there's more to come.")
        if (metrics.size < 5) recs += Recommendation(3, "Add more videos",
            "With only ${metrics.size} ${if (metrics.size == 1) "video" else "videos"} recorded the comparisons are rough. Import your YouTube Studio export or connect YouTube for a fuller picture.")
        return ChannelReport(
            videoCount = metrics.size,
            totalViews = metrics.sumOf { it.views },
            medianViews = median(metrics.map { it.views.toDouble() })?.toLong() ?: 0,
            averageCtr = avgCtr,
            averagePercentViewed = avgPv,
            averageEngagement = avgEng,
            subsPerThousand = spk,
            best = metrics.maxByOrNull { it.views },
            worst = metrics.minByOrNull { it.views },
            trendPercent = trend,
            recommendations = recs.sortedBy { it.priority },
        )
    }

    /** A plain-text summary to give the AI team as context. */
    fun summaryForAi(m: VideoMetricEntity, report: VideoReport): String = buildString {
        appendLine("Video: ${m.title}")
        m.durationSec?.let { appendLine("Length: ${duration(it)}") }
        appendLine("Views: ${grouped(m.views)}")
        m.likes?.let { appendLine("Likes: ${grouped(it)}") }
        m.comments?.let { appendLine("Comments: ${grouped(it)}") }
        m.subscribersGained?.let { appendLine("Subscribers gained: ${grouped(it)}") }
        m.watchTimeHours?.let { appendLine("Watch time: ${num1(it)} hours") }
        m.impressions?.let { appendLine("Impressions: ${grouped(it)}") }
        for (i in report.insights) if (i.rating != Rating.UNKNOWN) appendLine("${i.name}: ${i.value} (${i.rating.label})")
        for (c in report.comparison) appendLine(c)
        if (m.notes.isNotBlank()) appendLine("Owner's notes: ${m.notes}")
    }.trim()

    fun channelSummaryForAi(metrics: List<VideoMetricEntity>): String {
        val r = channel(metrics)
        return buildString {
            appendLine("Videos recorded: ${r.videoCount}; total views ${grouped(r.totalViews)}; median views ${grouped(r.medianViews)}")
            r.averageCtr?.let { appendLine("Average CTR: ${pct(it)}") }
            r.averagePercentViewed?.let { appendLine("Average percentage viewed: ${pct(it)}") }
            r.averageEngagement?.let { appendLine("Average engagement: ${pct(it)}") }
            r.subsPerThousand?.let { appendLine("Subscribers per 1,000 views: ${num1(it)}") }
            r.trendPercent?.let { appendLine("Views trend (last 3 vs previous 3): ${num1(it)}%") }
            appendLine("Videos (newest first):")
            metrics.sortedByDescending { it.publishedAt ?: it.importedAt }.take(25).forEach { v ->
                append("- ${v.title}: ${grouped(v.views)} views")
                v.ctrPercent?.let { append(", CTR ${pct(it)}") }
                percentViewed(v)?.let { append(", viewed ${pct(it)}") }
                v.subscribersGained?.let { append(", +$it subs") }
                v.durationSec?.let { append(", ${duration(it)} long") }
                appendLine()
            }
        }.trim()
    }

    fun median(values: List<Double>): Double? {
        if (values.isEmpty()) return null
        val s = values.sorted()
        return if (s.size % 2 == 1) s[s.size / 2] else (s[s.size / 2 - 1] + s[s.size / 2]) / 2
    }

    private fun List<Double>.averageOrNull() = if (isEmpty()) null else average()
}

fun pct(v: Double) = String.format(Locale.UK, if (v < 10) "%.1f%%" else "%.0f%%", v)
fun num1(v: Double) = String.format(Locale.UK, "%.1f", v)
fun grouped(v: Long) = String.format(Locale.UK, "%,d", v)
fun duration(seconds: Int): String {
    val h = seconds / 3600
    val m = (seconds % 3600) / 60
    val s = seconds % 60
    return if (h > 0) String.format(Locale.UK, "%d:%02d:%02d", h, m, s) else String.format(Locale.UK, "%d:%02d", m, s)
}

/** 1.2K / 3.4M style numbers for dashboards. */
fun compact(v: Long): String = when {
    v >= 1_000_000_000 -> String.format(Locale.UK, "%.1fB", v / 1e9)
    v >= 1_000_000 -> String.format(Locale.UK, "%.1fM", v / 1e6)
    v >= 10_000 -> String.format(Locale.UK, "%.0fK", v / 1e3)
    v >= 1_000 -> String.format(Locale.UK, "%.1fK", v / 1e3)
    else -> v.toString()
}
