package com.spacetoscale.creatorteam.domain

import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter
import java.util.Locale

data class CsvImportResult(val metrics: List<VideoMetricEntity>, val skipped: Int, val problems: List<String>)

/**
 * Reads the "Table data.csv" that YouTube Studio exports (Analytics → Advanced
 * mode → Export current view → CSV), or the app's own simple template.
 */
object CsvImporter {

    const val TEMPLATE =
        "title,published,duration,views,likes,comments,subscribers,watch_hours,avg_view_duration,avg_percent_viewed,impressions,ctr\n" +
            "\"How Big Is The Universe?\",2026-11-02,14:05,12500,640,85,120,1830.5,5:12,36.9,180000,6.9\n"

    private val columns = mapOf(
        "id" to listOf("content", "video id", "video"),
        "title" to listOf("video title", "title"),
        "published" to listOf("video publish time", "publish time", "published", "date"),
        "duration" to listOf("duration", "length"),
        "views" to listOf("views"),
        "likes" to listOf("likes"),
        "comments" to listOf("comments added", "comments"),
        "subscribers" to listOf("subscribers gained", "subscribers"),
        "watch" to listOf("watch time (hours)", "watch_hours", "watch time"),
        "avd" to listOf("average view duration", "avg_view_duration", "avg view duration"),
        "apv" to listOf("average percentage viewed (%)", "average percentage viewed", "avg_percent_viewed", "avg percent viewed"),
        "impressions" to listOf("impressions"),
        "ctr" to listOf("impressions click-through rate (%)", "impressions click-through rate", "ctr", "click-through rate"),
    )

    fun parse(text: String): CsvImportResult {
        val rows = parseCsv(text.removePrefix("﻿"))
        if (rows.size < 2) return CsvImportResult(emptyList(), 0, listOf("The file has no data rows."))
        val header = rows.first().map { it.trim().lowercase(Locale.UK) }
        val index = mutableMapOf<String, Int>()
        for ((key, names) in columns) {
            // Exact match first, then "starts with" (so "views" doesn't match "unique viewers").
            val i = names.firstNotNullOfOrNull { n -> header.indexOf(n).takeIf { it >= 0 } }
                ?: names.firstNotNullOfOrNull { n -> header.indexOfFirst { it.startsWith(n) }.takeIf { it >= 0 } }
            if (i != null && i !in index.values) index[key] = i
        }
        if ("views" !in index || ("title" !in index && "id" !in index)) {
            return CsvImportResult(emptyList(), rows.size - 1, listOf("Couldn't find the Views and Video title columns. Export from YouTube Studio's Advanced mode, or use the template."))
        }
        val out = mutableListOf<VideoMetricEntity>()
        val problems = mutableListOf<String>()
        var skipped = 0
        for ((n, row) in rows.drop(1).withIndex()) {
            fun cell(key: String) = index[key]?.let { row.getOrNull(it)?.trim() }?.takeIf { it.isNotEmpty() }
            val id = cell("id")
            val title = cell("title") ?: id
            if (title == null || title.equals("total", true) || id.equals("total", true)) { skipped++; continue }
            val views = number(cell("views"))?.toLong()
            if (views == null) {
                skipped++
                problems += "Row ${n + 2}: no view count"
                continue
            }
            out += VideoMetricEntity(
                youtubeId = id?.takeIf { it.matches(Regex("[\\w-]{6,20}")) },
                title = title,
                publishedAt = date(cell("published")),
                durationSec = cell("duration")?.let { seconds(it) },
                views = views,
                likes = number(cell("likes"))?.toLong(),
                comments = number(cell("comments"))?.toLong(),
                subscribersGained = number(cell("subscribers"))?.toLong(),
                watchTimeHours = number(cell("watch")),
                avgViewDurationSec = cell("avd")?.let { seconds(it) },
                avgPercentViewed = number(cell("apv")),
                impressions = number(cell("impressions"))?.toLong(),
                ctrPercent = number(cell("ctr")),
                source = MetricSource.CSV,
            )
        }
        return CsvImportResult(out, skipped, problems.take(10))
    }

    fun number(s: String?): Double? = s?.replace(",", "")?.replace("%", "")?.trim()?.toDoubleOrNull()

    /** "754", "12:34", "1:02:03" → seconds. */
    fun seconds(s: String): Int? {
        s.toDoubleOrNull()?.let { return it.toInt() }
        val parts = s.split(":").map { it.trim().toIntOrNull() ?: return null }
        return parts.fold(0) { acc, p -> acc * 60 + p }
    }

    private val dateFormats = listOf(
        DateTimeFormatter.ISO_LOCAL_DATE,
        DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.ENGLISH),
        DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH),
        DateTimeFormatter.ofPattern("dd/MM/yyyy", Locale.UK),
    )

    fun date(s: String?): Long? {
        if (s == null) return null
        val clean = s.trim().take(10).let { if (it.length == 10 && it[4] == '-') it else s.trim() }
        for (f in dateFormats) {
            runCatching { return LocalDate.parse(clean, f).atStartOfDay().toInstant(ZoneOffset.UTC).toEpochMilli() }
        }
        return null
    }

    /** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, newlines in quotes). */
    fun parseCsv(text: String): List<List<String>> {
        val rows = mutableListOf<List<String>>()
        var row = mutableListOf<String>()
        val field = StringBuilder()
        var inQuotes = false
        var i = 0
        while (i < text.length) {
            val c = text[i]
            if (inQuotes) {
                if (c == '"') {
                    if (i + 1 < text.length && text[i + 1] == '"') { field.append('"'); i++ } else inQuotes = false
                } else field.append(c)
            } else when (c) {
                '"' -> inQuotes = true
                ',' -> { row.add(field.toString()); field.clear() }
                '\r' -> {}
                '\n' -> { row.add(field.toString()); field.clear(); rows.add(row); row = mutableListOf() }
                else -> field.append(c)
            }
            i++
        }
        if (field.isNotEmpty() || row.isNotEmpty()) { row.add(field.toString()); rows.add(row) }
        return rows.filter { r -> r.any { it.isNotBlank() } }
    }
}
