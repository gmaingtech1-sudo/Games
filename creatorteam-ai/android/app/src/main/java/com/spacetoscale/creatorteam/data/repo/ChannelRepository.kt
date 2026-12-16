package com.spacetoscale.creatorteam.data.repo

import com.spacetoscale.creatorteam.data.db.AppDatabase
import com.spacetoscale.creatorteam.data.db.CacheEntity
import com.spacetoscale.creatorteam.data.db.ChannelSnapshotEntity
import com.spacetoscale.creatorteam.data.db.VideoMetricEntity
import com.spacetoscale.creatorteam.data.remote.BackendClient
import com.spacetoscale.creatorteam.data.remote.ChannelDto
import com.spacetoscale.creatorteam.data.remote.ConnectResponse
import com.spacetoscale.creatorteam.data.remote.DailyResponse
import com.spacetoscale.creatorteam.data.remote.RetentionResponse
import com.spacetoscale.creatorteam.data.remote.UpdateVideoRequest
import com.spacetoscale.creatorteam.data.remote.VideoAnalyticsResponse
import com.spacetoscale.creatorteam.data.remote.VideosResponse
import com.spacetoscale.creatorteam.domain.CsvImporter
import com.spacetoscale.creatorteam.domain.MetricSource
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.KSerializer
import java.time.LocalDate
import java.time.Instant

/** A cached value and when it was fetched. */
data class Cached<T>(val value: T, val fetchedAt: Long)

/**
 * YouTube data through the backend, cached on the phone so the dashboard
 * still shows the last known numbers offline.
 */
class ChannelRepository(private val db: AppDatabase, private val api: BackendClient) {
    private val json get() = api.json

    private fun <T> observeCache(key: String, s: KSerializer<T>): Flow<Cached<T>?> = db.cache().observe(key).map { e ->
        e?.let { runCatching { Cached(json.decodeFromString(s, it.json), it.fetchedAt) }.getOrNull() }
    }

    private suspend fun <T> put(key: String, s: KSerializer<T>, value: T) {
        db.cache().put(CacheEntity(key, json.encodeToString(s, value)))
    }

    fun observeChannel() = observeCache("yt_channel", ChannelDto.serializer())
    fun observeVideos() = observeCache("yt_videos", VideosResponse.serializer())
    fun observeDaily(days: Int) = observeCache("yt_daily_$days", DailyResponse.serializer())
    fun observeTop(days: Int) = observeCache("yt_top_$days", VideoAnalyticsResponse.serializer())
    fun observeSnapshots() = db.metrics().observeSnapshots()

    suspend fun connect(write: Boolean): ConnectResponse = api.youtubeConnect(write)
    suspend fun disconnect() {
        api.youtubeDisconnect()
        db.cache().clear()
    }

    suspend fun refreshChannel(): ChannelDto {
        val ch = api.channel()
        put("yt_channel", ChannelDto.serializer(), ch)
        db.metrics().upsertSnapshot(ChannelSnapshotEntity(LocalDate.now().toEpochDay(), ch.subscriberCount, ch.viewCount, ch.videoCount))
        return ch
    }

    suspend fun refreshVideos(): VideosResponse {
        val v = api.videos(50)
        put("yt_videos", VideosResponse.serializer(), v)
        return v
    }

    fun range(days: Int): Pair<String, String> {
        // YouTube Analytics data lags by a couple of days, so end the range two days ago.
        val end = LocalDate.now().minusDays(2)
        return end.minusDays(days.toLong() - 1).toString() to end.toString()
    }

    suspend fun refreshDaily(days: Int): DailyResponse {
        val (s, e) = range(days)
        val d = api.dailyAnalytics(s, e)
        put("yt_daily_$days", DailyResponse.serializer(), d)
        return d
    }

    suspend fun refreshTop(days: Int): VideoAnalyticsResponse {
        val (s, e) = range(days)
        val d = api.videoAnalytics(s, e, 25)
        put("yt_top_$days", VideoAnalyticsResponse.serializer(), d)
        return d
    }

    suspend fun retention(videoId: String): RetentionResponse = api.retention(videoId)

    suspend fun updateVideo(videoId: String, title: String?, description: String?, tags: List<String>?) =
        api.updateVideo(videoId, UpdateVideoRequest(title, description, tags))

    /** Uploads a finished thumbnail and refreshes the cached video list so the new image shows. */
    suspend fun setThumbnail(videoId: String, bytes: ByteArray, mime: String): String? {
        val res = api.setThumbnail(videoId, bytes, mime)
        runCatching { refreshVideos() }
        return res.thumbnailUrl
    }

    /** Copies lifetime numbers for recent uploads into the performance analyser. */
    suspend fun importIntoAnalyser(): Int {
        val channel = runCatching { refreshChannel() }.getOrNull()
        val start = channel?.publishedAt?.take(10) ?: "2006-01-01"
        val end = LocalDate.now().toString()
        val analytics = api.videoAnalytics(start, end, 50)
        val details = runCatching { refreshVideos().videos.associateBy { it.id } }.getOrDefault(emptyMap())
        var count = 0
        for (v in analytics.videos) {
            val d = details[v.id]
            val m = VideoMetricEntity(
                youtubeId = v.id,
                title = v.title,
                publishedAt = (v.publishedAt ?: d?.publishedAt)?.let { runCatching { Instant.parse(it).toEpochMilli() }.getOrNull() },
                durationSec = v.durationSec ?: d?.durationSec,
                views = (v.views ?: d?.views?.toDouble() ?: 0.0).toLong(),
                likes = v.likes?.toLong() ?: d?.likes,
                comments = v.comments?.toLong() ?: d?.comments,
                subscribersGained = v.subscribersGained?.toLong(),
                watchTimeHours = v.watchMinutes?.div(60.0),
                avgViewDurationSec = v.averageViewDurationSec?.toInt(),
                avgPercentViewed = v.averageViewPercentage,
                impressions = v.impressions?.toLong(),
                ctrPercent = v.ctr,
                source = MetricSource.YOUTUBE,
            )
            val existing = db.metrics().byYoutubeId(v.id)
            if (existing != null) db.metrics().update(m.copy(id = existing.id, notes = existing.notes)) else db.metrics().insert(m)
            count++
        }
        return count
    }

    // ---- Performance analyser records ------------------------------------

    fun observeMetrics() = db.metrics().observeAll()
    fun observeMetric(id: Long) = db.metrics().observe(id)
    suspend fun allMetrics() = db.metrics().all()
    suspend fun saveMetric(m: VideoMetricEntity): Long = if (m.id == 0L) db.metrics().insert(m) else { db.metrics().update(m); m.id }
    suspend fun deleteMetric(m: VideoMetricEntity) = db.metrics().delete(m)

    suspend fun importCsv(text: String): Pair<Int, List<String>> {
        val result = CsvImporter.parse(text)
        for (m in result.metrics) {
            val existing = m.youtubeId?.let { db.metrics().byYoutubeId(it) }
            if (existing != null) db.metrics().update(m.copy(id = existing.id, notes = existing.notes)) else db.metrics().insert(m)
        }
        val notes = buildList {
            addAll(result.problems)
            if (result.skipped > 0) add("${result.skipped} ${if (result.skipped == 1) "row" else "rows"} skipped (totals or rows without views).")
        }
        return result.metrics.size to notes
    }
}
